import {
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { HUMAN_SKIN_JOINS } from "../HUMAN_SKIN_JOINS";
import { HUMAN_LIMB_DIRECTIONS } from "./HUMAN_LIMB_DIRECTIONS";
import { HUMAN_PELVIC_FLOOR } from "./HUMAN_PELVIC_FLOOR";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { meetHumanRing } from "./meetHumanRing";

/** Radius with which `HUMAN_SKIN_ASSEMBLY` joins the trunk and the leg, as a share of the thigh's mean radius. */
const JOIN: number = HUMAN_SKIN_JOINS.hip.share;

/** DERIVED: two skins farther apart than the join have no part in each other's seam. Own: a tenth more than two such ways. */
const BURIED: number = 2.2 * JOIN;

/**
 * Lead the lower end of the trunk from the seat into one thigh.
 *
 * At the seat both thighs are the two halves of the trunk. Below it the skin of the hip is that of the thighs, and the
 * trunk is only the floor of the pelvis between them. Where it projects in front of both thighs, it follows their
 * descent before it closes over the crotch. Beside the middle it goes into the thigh, towards the femur, until it lies deeper
 * than the two are joined. An end that stays nearer to the skin shows through the join as a step round the hip.
 *
 * @param clear Way from the middle of the body to the thigh at its tape.
 * @returns The map of the left half and the half-width inside which only depth can change. At the seat and above, the map keeps the point.
 */
export function sinkHumanFloor(
  { reach, girdle, frame, at, placeOf }: Pick<IHumanLimbTube, "reach" | "girdle" | "frame" | "at"> &
    Partial<Pick<IHumanLimbTube, "placeOf">>, clear: number,
): {
  (point: AutoMovieVector3Tuple): AutoMovieVector3Tuple;
  readonly width: number;
} {
  const [seat, hip, middle]: [number, number, number] = [
    frame(reach.root).origin[1],
    frame(0).origin[1],
    frame(0.5).origin[1],
  ];
  // The floor reaches into the thigh as far as the two are joined, or it would hang between them as a blade.
  const join: number = JOIN * girdle;
  const floor: number = clear + join;
  // A place below the seat is on the exposed thigh only when the
  // limb descends from its root. Its buried end can still take in the
  // sides of the trunk but cannot carry the floor between the legs.
  const exposed = middle < hip;
  let level: number | undefined;
  let left: number = 0;
  let ahead: number = 0;
  let front: number = 0;
  let descent: number = 0;
  let follow: number = 0;
  let ring: (readonly [number, number])[] = [];
  const carry = (z: number): number => z > front ? z - follow * (z - front) : z;
  const sink = (point: AutoMovieVector3Tuple): AutoMovieVector3Tuple => {
    const [x, height, z]: AutoMovieVector3Tuple = point;
    if (height >= seat || (!exposed && x <= floor)) return point;
    if (height !== level) {
      level = height;
      const drop: number = seat - height;
      descent = AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, HUMAN_PELVIC_FLOOR.buried * girdle, drop);
      // ESTIMATE: the middle starts down as soon as it leaves the seat.
      // Take half its share in the first third of a join, then the rest
      // as the thigh comes under it. One long easing leaves a ledge on
      // a deep hip. Taking it all at once makes a short hip turn too soon.
      const depth = drop / join;
      const start = drop < HUMAN_PELVIC_FLOOR.second * girdle
        ? AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, HUMAN_PELVIC_FLOOR.first * girdle, drop)
        : 1 + AutoMovieGeometryUnitStepOperations.smoothstepBetween(HUMAN_PELVIC_FLOOR.second * girdle, HUMAN_PELVIC_FLOOR.supported * girdle, drop);
      follow = Math.min(1, 0.6 + 0.12 * depth) * (start / 2);
      // frame(1) is on the quadratic bend, not the knee joint. The
      // first half of the thigh is linear. Its inverse agrees with
      // the height used to place both sets of saddle sections.
      const straight = middle !== hip ? (height - hip) / (2 * (middle - hip)) : reach.root;
      const place: number = straight > 0.5 && reach.upright && placeOf
        ? placeOf(point) ?? straight : straight;
      const section = at(place, 90);
      left = section[0];
      front = exposed ? section[2] : Infinity;
      // The foremost column moves round the thigh on the way to the fold.
      ring = HUMAN_LIMB_DIRECTIONS.map((turn) => {
        const [aside, , fore]: AutoMovieVector3Tuple = at(place, turn);
        front = Math.max(front, fore);
        return [aside, fore];
      });
      ahead = ring[0]![1];
    }
    const share: number = descent * AutoMovieGeometryUnitStepOperations.smoothstepBetween(floor, 2 * floor, x);
    if (share === 0) return z > front ? [x, height, carry(z)] : point;
    const [across, along]: [number, number] = [x - left, z - ahead];
    const way: number = AutoMovieGeometryMath.hypot(across, along);
    const [skinX, , skinZ]: AutoMovieVector3Tuple = meetHumanRing(
      ring,
      [left, height, ahead],
      AutoMovieGeometryMath.atan2(along, -across) * 180 / Math.PI,
    );
    // Beside the middle the thigh is rounder than the trunk, whose skin lies outside it there. So a share of the whole way is
    // taken, and not a share of the depth, or the skin would jump into the thigh right under the seat.
    const deep: number = Math.max(
      0,
      AutoMovieGeometryMath.hypot(skinX - left, skinZ - ahead) -
        BURIED * girdle,
    );
    if (way <= deep) return point;
    const kept: number = 1 - share * (1 - deep / way);
    return [left + across * kept, height, carry(ahead + along * kept)];
  };
  return Object.assign(sink, { width: floor });
}
