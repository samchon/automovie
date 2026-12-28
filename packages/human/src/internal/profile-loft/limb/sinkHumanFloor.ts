import {
  AutoMovieGeometryMath,
  AutoMovieGeometryUnitStepOperations as U,
} from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanLimbTube } from "./IHumanLimbTube";
import { meetHumanRing } from "./meetHumanRing";

/** Directions round the thigh, in degrees, that stand for its outline at one level. The leg is drawn in the same ones. */
const ROUND: readonly number[] = Array.from(
  { length: 42 },
  (_, i) => 360 * i / 42,
);

/** Radius with which `HUMAN_SKIN_ASSEMBLY` joins the trunk and the leg, as a share of the thigh's mean radius. */
const JOIN: number = 0.1836;

/** DERIVED: two skins farther apart than the join have no part in each other's seam. Own: a tenth more than two such ways. */
const BURIED: number = 2.2 * JOIN;

/**
 * The trunk has gone that deep this far below the seat, as a share of the thigh's mean radius. ESTIMATE for adults and minors of
 * both sexes: 45 mm on an average woman, whose seat lies 63 mm over the crotch.
 */
const RUN: number = 0.48;

/**
 * Lead the lower end of the trunk from the seat into one thigh.
 *
 * At the seat both thighs are the two halves of the trunk. Below it the skin of the hip is that of the thighs, and the
 * trunk is only the floor of the pelvis between them. That floor keeps its line at the middle, where it closes from the
 * front over the crotch to the back. Beside the middle it goes into the thigh, towards the femur, until it lies deeper
 * than the two are joined. An end that stays nearer to the skin shows through the join as a step round the hip.
 *
 * @param clear Way from the middle of the body to the thigh at its tape.
 * @returns The place of a point of the trunk's left half. At the seat and above it is the point itself.
 */
export function sinkHumanFloor(
  { reach, girdle, frame, at }: Pick<IHumanLimbTube, "reach" | "girdle" | "frame" | "at">, clear: number,
): (point: AutoMovieVector3Tuple) => AutoMovieVector3Tuple {
  const [seat, hip, knee]: [number, number, number] = [
    frame(reach.root).origin[1],
    frame(0).origin[1],
    frame(1).origin[1],
  ];
  // The floor reaches into the thigh as far as the two are joined, or it would hang between them as a blade.
  const floor: number = clear + JOIN * girdle;
  let level: number | undefined;
  let left: number = 0;
  let ahead: number = 0;
  let ring: (readonly [number, number])[] = [];
  return (point) => {
    const [x, height, z]: AutoMovieVector3Tuple = point;
    const share: number = U.smoothstepBetween(0, RUN * girdle, seat - height) *
      U.smoothstepBetween(floor, 2 * floor, x);
    if (share === 0) return point;
    if (height !== level) {
      level = height;
      const place: number = (height - hip) / (knee - hip);
      left = at(place, 90)[0];
      ahead = at(place, 0)[2];
      ring = ROUND.map((turn) => {
        const [aside, , fore]: AutoMovieVector3Tuple = at(place, turn);
        return [aside, fore];
      });
    }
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
    return [left + across * kept, height, ahead + along * kept];
  };
}
