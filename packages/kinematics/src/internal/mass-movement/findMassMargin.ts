import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieResolvedContact,
  IAutoMovieStagingResult,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IBearingReader } from "./IBearingReader";
import type { IMassMargin } from "./IMassMargin";
import { proveMassLoads } from "./proveMassLoads";

/**
 * Greatest part of the weight by which the load is moved. With twice as much a contact needs
 * a friction of 0.87, since the twelve places around a load lie at `2 sqrt(3)` times it.
 */
const MOST: number = 1 / 8;

/** Part of the weight below which a margin gives away more reserve than it saves questions. */
const LEAST: number = 1 / 256;

/**
 * Find how far around the resting weight contacts give every load.
 *
 * The weight is laid through the middle of all corners, and the size around it is halved
 * until the contacts give all of it. Contacts that give no load in some direction, such as
 * a single point, have no margin.
 *
 * A stated share of the load is a share of its length, which is not linear in the load. So
 * loads with it are not convex, and nothing is found.
 */
export function findMassMargin(
  bearing: IBearingReader,
  contacts: readonly IAutoMovieResolvedContact[],
  force: Vector,
): IMassMargin | null {
  const corners: readonly Vector[] = contacts.flatMap(
    (contact) => contact.corners,
  );
  const at: Vector = V.mean(corners);
  const weight: number = V.length(force);
  const length: number = Math.max(
    ...corners.map((corner) => V.distance(corner, at)),
  );
  if (
    weight === 0 ||
    length === 0 ||
    contacts.some(({ share }) => share !== null)
  )
    return null;
  for (let part: number = MOST; part >= LEAST; part /= 2) {
    const [push, turn]: readonly [number, number] = [
      part * weight,
      part * weight * length,
    ];
    const reserve: IAutoMovieStagingResult<number> = proveMassLoads(
      bearing,
      [{ force, moment: { x: 0, y: 0, z: 0 } }],
      at,
      push,
      turn,
      0,
    );
    if (reserve.success && reserve.value >= 0)
      return { at, force, push, turn, reserve: reserve.value };
  }
  return null;
}
