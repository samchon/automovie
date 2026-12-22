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

import type { GaitDraw } from "./GaitDraw";
import type { IGaitBody } from "./IGaitBody";
import type { IGaitFootprint } from "./IGaitFootprint";
import type { IGaitLeg } from "./IGaitLeg";
import type { IGaitManner } from "./IGaitManner";
import type { IGaitStance } from "./IGaitStance";
import { LONGEST_STEP } from "./LONGEST_STEP";
import { WHOLE } from "./WHOLE";
import { layDrift } from "./layDrift";
import { placeLevel } from "./placeLevel";
import { resolveTurnLimit } from "./resolveTurnLimit";
import { scatterShares } from "./scatterShares";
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
 * The advances of a leg may scatter and still make up the whole leg. A body that
 * wanders bows out beside the leg and faces along its own path where the leg
 * states no facing. The body rests at the end of each leg, on its own width and
 * its own standing turn of the feet.
 *
 * @param props.step The gait's step, metres.
 * @param props.shortest Whether a leg takes the fewest advances within `step`
 *   instead of the whole number nearest it.
 * @param props.width The distance between both feet's lines in stride, metres.
 * @param props.turn The share of a hip's turn one step takes.
 * @param props.lead The first foot from rest. The foot that stands farther
 *   back when absent, the right one when they stand level.
 * @param props.arrival The heading at the end; the last leg's when absent.
 * @param props.style The turn of the feet in stride, the scatter and the drift.
 * @param props.draw What the steps scatter by; even steps when absent.
 * @param props.wander A value drawn evenly from [0, 1) for an index; the body keeps to its legs when absent.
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
  style?: Pick<IGaitManner, "toeOut" | "scatter" | "drift">;
  draw?: GaitDraw;
  wander?: (index: number) => number;
}): IGaitFootprint[] {
  const { entry, body, legs, step, shortest, width, turn, lead, arrival, style: { toeOut, scatter, drift } = {}, draw, wander } = props;
  const prints: IGaitFootprint[] = [];
  let wandered: number = 0;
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
    out: number = body.toeOut,
  ): void {
    const sign: number = side === "left" ? 1 : -1;
    const { position }: IAutoMovieRigidTransform = placeLevel(at, heading, { x: sign * spread / 2, y: 0, z: 0 });
    const rotation: IAutoMovieQuaternion = Q.prepareAxisAngle(UP)(heading + sign * out);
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
    const drawn: number = prints.length;
    // The way after each step, as a share of the leg.
    const gone: number[] = [0];
    const shares: readonly number[] | undefined = scatter && draw && scatterShares(count, scatter.length,
      (k: number): number => draw(drawn + k, "length"),
      Math.max(1, closing ? count * spread / Math.abs(local.x) : count * body.hipHeight * LONGEST_STEP / distance));
    for (let k: number = 0; k < count; ++k) gone.push(gone[k]! + (shares?.[k] ?? 1) / count);
    const beside: readonly number[] | undefined = drift && wander && layDrift({ count, strides: drift.strides,
      across: drift.across * body.hipHeight, draw: (): number => wander(wandered++) });
    const left: IAutoMovieVector3 = V.fromHeading(along + 90);
    const stations: readonly IAutoMovieVector3[] = gone.map((share: number, k: number): IAutoMovieVector3 => {
      if (k === count) return leg.to;
      const straight: IAutoMovieVector3 = V.addScaled(start, path, shares ? share : k / count);
      const level: IAutoMovieVector3 = leg.slope ? straight : { ...straight, y: leg.to.y };
      if (!beside) return level;
      const room: number = Math.max(0, leg.room?.(level) ?? Infinity);
      return V.addScaled(level, left, Math3.clamp(beside[k]!, -room, room));
    });
    function at(k: number): IAutoMovieVector3 {
      return stations[k]!;
    }
    function heads(k: number): number {
      return leg.facing || !beside || k === count ? facing(at(k)) : V.heading(V.subtract(at(k + 1), at(k - 1)));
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
        put(side, at(k), heads(k), body.spacing, step, rise(k), k === count ? body.toeOut : toeOut);
      home.left = true;
      home.right = true;
      advance = step;
    } else {
      let side: AutoMovieHumanSide = moved ? OTHER[moved]
        : level(angle) ? lead ?? rear(along) : angle > 0 ? "left" : "right";
      advance = distance / count;
      for (let k: number = 1; k <= count; ++k) {
        // The last foot stands where it rests, and the other one joins it.
        put(side, at(k), heads(k), k === count ? body.spacing : stride(drawn + k), advance, rise(k),
          k === count ? body.toeOut : toeOut);
        home[side] = k === count;
        side = OTHER[side];
        home[side] = false;
      }
    }
    station = leg.to;
  }
  // A step is as wide as the mean of both feet's own widths, so each deviates by
  // the root of two times the step's. No foot lands beyond the body's line.
  function stride(k: number): number {
    return scatter && draw ? Math.max(0, width + Math.SQRT2 * scatter.width * body.hipHeight * draw(k, "width")) : width;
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
