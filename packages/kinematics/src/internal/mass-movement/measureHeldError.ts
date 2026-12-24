import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";

import type { HeldCones } from "./HeldCones";
import type { IHeldForces } from "./IHeldForces";
import type { IHeldModel } from "./IHeldModel";
import type { IWrenchCone } from "./IWrenchCone";
import { findWrenchPlane } from "./findWrenchPlane";
import { readHeldForces } from "./readHeldForces";
import { writeWrench } from "./writeWrench";

/** Parts of a piece at which it is read. */
const READ: readonly number[] = [1 / 4, 1 / 2, 3 / 4];

/**
 * Measure how far an answer misses what the contacts can give between its control numbers.
 *
 * Only two kinds of pieces can miss it. Where contacts move against each other, what they
 * can give changes between the control numbers. Where nothing gives a moment about a point
 * or a line, that moment is asked at the ends alone. All others are proven by their control
 * numbers.
 *
 * @returns The greatest miss, metres, or infinity where it could not be told.
 */
export function measureHeldError(model: IHeldModel, cones: HeldCones, values: readonly number[]): number {
  const { groups, size: { length } } = model;
  let most: number = 0;
  for (const [number, { pieces, force: unit }] of groups.entries()) for (const [index, piece] of pieces.entries()) {
    if (!piece.bears) continue;
    const h: number = piece.end - piece.begin;
    if (!piece.moving && !cones(number, index, null, 0, false).ends.length) continue;
    const read: (at: number) => IHeldForces = readHeldForces(model, number, index, values);
    for (const part of READ) {
      const cone: IWrenchCone = cones(number, index, null, part * h, false);
      const { open: { force, moment } }: IHeldForces = read(part * h);
      const wrench: readonly number[] = writeWrench(V.scale(force, 1 / unit), V.scale(moment, 1 / (unit * length)));
      const missed: readonly number[] = cone.ends.map((direction) => Math.abs(direction.reduce((sum, one, row) => sum + one * (wrench[row]! - cone.rest[row]!), 0)));
      most = Math.max(most, ...missed.map((one) => one * length), (findWrenchPlane(cone, wrench)?.away ?? Infinity) * length);
    }
  }
  return most;
}
