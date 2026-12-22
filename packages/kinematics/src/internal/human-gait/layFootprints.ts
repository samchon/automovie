import {
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IGaitBody } from "./IGaitBody";
import type { IGaitFootprint } from "./IGaitFootprint";
import type { IGaitLeg } from "./IGaitLeg";
import type { IGaitStance } from "./IGaitStance";
import { LONGEST_STEP } from "./LONGEST_STEP";
import { WHOLE } from "./WHOLE";
import { placeLevel } from "./placeLevel";
import { resolveTurnLimit } from "./resolveTurnLimit";
import { soleHeading } from "./soleHeading";

// How far the foot on the outer side of a turn passes the inner one: a hip's
// internal rotation, 45 degrees (AAOS), as in the engine's joint ranges.
const OUTER_TURN: number = 45;

// A planted leg leans at most 20 degrees to its side, by the walk's contract.
const SIDE_LEAN: number = Math.sin(20 * Math.PI / 180);

const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

const OTHER: Readonly<Record<AutoMovieHumanSide, AutoMovieHumanSide>> = { left: "right", right: "left" };

/**
 * Lay the footprints of a route of straight legs, from both feet to both feet.
 *
 * A leg divides into equal advances. Where the body moves along its facing,
 * the feet pass each other. Where one advance would carry a foot across the
 * other's line, the foot on that side leads and the other closes.
 *
 * In a turn each foot passes the other by at most what a hip allows. The foot
 * on the inner side starts it. A corner takes only the steps in place that the
 * next leg's first step cannot carry; the arrival takes the whole turn.
 *
 * @param props.step The gait's step, metres.
 * @param props.shortest Whether a leg takes the fewest advances within `step`
 *   instead of the whole number nearest it.
 * @param props.width The distance between both feet's lines in stride, metres.
 * @param props.turn The share of a hip's turn one step takes.
 * @param props.lead The first foot from rest. The foot that stands farther
 *   back when absent, the right one when they stand level.
 * @param props.arrival The heading at the end; the last leg's when absent.
 */
export function layFootprints(props: {
  entry: IGaitStance;
  body: IGaitBody;
  legs: readonly IGaitLeg[];
  step: number;
  shortest: boolean;
  width: number;
  turn: number;
  lead?: AutoMovieHumanSide;
  arrival?: number;
}): IGaitFootprint[] {
  const { entry, body, legs, step, shortest, width, turn, lead, arrival } = props;
  const prints: IGaitFootprint[] = [];
  const headings: Record<AutoMovieHumanSide, number> = {
    left: soleHeading(entry.feet.left) - body.toeOut,
    right: soleHeading(entry.feet.right) + body.toeOut,
  };
  // Whether a foot stands at rest beside the present station.
  const home: Record<AutoMovieHumanSide, boolean> = { left: true, right: true };
  let station: IAutoMovieVector3 = V.mean([entry.feet.left.position, entry.feet.right.position]);
  let moved: AutoMovieHumanSide | undefined;
  let advance: number = step;

  // `rise` is the floor's slope as a vector: its level way, as long as the tangent of its angle.
  function put(
    side: AutoMovieHumanSide, at: IAutoMovieVector3, heading: number, spread: number, length: number, rise?: IAutoMovieVector3,
  ): void {
    const sign: number = side === "left" ? 1 : -1;
    const { position }: IAutoMovieRigidTransform = placeLevel(at, heading, { x: sign * spread / 2, y: 0, z: 0 });
    const rotation: IAutoMovieQuaternion = Q.prepareAxisAngle(UP)(heading + sign * body.toeOut);
    const place: IAutoMovieRigidTransform = !rise ? { position, rotation } : {
      position: { ...position, y: position.y + V.dot(V.subtract(position, at), rise) },
      rotation: Q.multiply(Q.prepareAxisAngle(V.normalize(V.cross(rise, UP)))(Math.atan(V.length(rise)) / Q.DEG2RAD), rotation),
    };
    prints.push({ side, place, length });
    headings[side] = heading;
    moved = side;
  }
  // The turn both feet still owe a heading, on average.
  function owed(goal: number): number {
    return (Math3.shortestDegrees(goal - headings.left) + Math3.shortestDegrees(goal - headings.right)) / 2;
  }
  function face(goal: number, whole: boolean): void {
    const angle: number = owed(goal);
    const inner: AutoMovieHumanSide = angle > 0 ? "left" : "right";
    const limit: number = turn * resolveTurnLimit(angle);
    for (;;) {
      if (whole && home.left && home.right && level(goal - headings.left) && level(goal - headings.right)) return;
      const side: AutoMovieHumanSide = moved ? OTHER[moved] : inner;
      const other: AutoMovieHumanSide = OTHER[side];
      const reach: number = side === inner ? limit : turn * OUTER_TURN;
      const rest: number = Math3.shortestDegrees(goal - headings[other]);
      if (!whole && Math.abs(rest) <= reach) return;
      const heading: number = headings[other] + Math3.clamp(rest, -reach, reach);
      // A foot that already stands there leaves the step to the other one.
      if (home[side] && level(heading - headings[side])) moved = side;
      else put(side, station, heading, body.spacing, home[side] ? step : advance);
      home[side] = true;
    }
  }
  function walk(leg: IGaitLeg): void {
    const start: IAutoMovieVector3 = station;
    const path: IAutoMovieVector3 = V.subtract(leg.to, start);
    const distance: number = Math.hypot(path.x, path.z);
    if (distance === 0) return;
    const along: number = V.heading(path);
    const facing: (at: IAutoMovieVector3) => number = leg.facing ?? ((): number => along);
    const faced: number = facing(start);
    const angle: number = owed(faced);
    face(faced, false);

    const local: IAutoMovieVector3 = Q.rotateVector(Q.prepareAxisAngle({ x: 0, y: 1, z: 0 })(-faced), path);
    const swept: number = Math.abs(Math3.shortestDegrees(facing(leg.to) - faced)) / (turn * resolveTurnLimit(0));
    const least: number = Math.max(1, Math.ceil(swept), shortest ? Math.ceil(distance / step * WHOLE)
      : Math.ceil(Math.abs(local.z) / (body.hipHeight * LONGEST_STEP) * WHOLE));
    const passing: number = shortest ? least : Math.max(least, Math.round(distance / step));
    const closing: boolean = Math.abs(local.x) / passing > body.spacing;
    // The leading foot opens the stance by the advance beyond its rest.
    const spread: number = 2 * body.hipHeight * SIDE_LEAN - body.spacing;
    const count: number = closing ? Math.max(least, Math.ceil(Math.abs(local.x) / spread * WHOLE)) : passing;
    function at(k: number): IAutoMovieVector3 {
      if (k === count) return leg.to;
      const along: IAutoMovieVector3 = V.addScaled(start, path, k / count);
      return leg.slope ? along : { ...along, y: leg.to.y };
    }
    const incline: IAutoMovieVector3 | undefined = leg.slope && path.y !== 0
      ? V.scale({ x: path.x, y: 0, z: path.z }, path.y / distance ** 2) : undefined;
    function rise(k: number): IAutoMovieVector3 | undefined {
      return k === count ? undefined : incline;
    }
    if (closing) {
      const first: AutoMovieHumanSide = local.x > 0 ? "left" : "right";
      const late: AutoMovieHumanSide | undefined = home.left ? home.right ? undefined : "right" : "left";
      if (late) put(late, start, faced, body.spacing, advance);
      for (let k: number = 1; k <= count; ++k) for (const side of [first, OTHER[first]] as const)
        put(side, at(k), facing(at(k)), body.spacing, step, rise(k));
      home.left = true;
      home.right = true;
      advance = step;
    } else {
      let side: AutoMovieHumanSide = moved ? OTHER[moved]
        : level(angle) ? lead ?? rear(along) : angle > 0 ? "left" : "right";
      advance = distance / count;
      for (let k: number = 1; k <= count; ++k) {
        // The last foot stands where it rests, and the other one joins it.
        put(side, at(k), facing(at(k)), k === count ? body.spacing : width, advance, rise(k));
        home[side] = k === count;
        side = OTHER[side];
        home[side] = false;
      }
    }
    station = leg.to;
  }
  function rear(along: number): AutoMovieHumanSide {
    const lag: number = V.dot(V.subtract(entry.feet.right.position, entry.feet.left.position), V.fromHeading(along));
    return lag > body.soleLength / 2 ? "left" : "right";
  }

  for (const leg of legs) walk(leg);
  face(arrival ?? headings[moved ?? "left"], true);
  return prints;
}

// Headings that differ only by the rounding of a turn read from a quaternion.
function level(degrees: number): boolean {
  return Math.abs(Math3.shortestDegrees(degrees)) <= 1e-9;
}
