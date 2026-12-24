import type { ILevelGroup } from "./ILevelGroup";
import type { IMassLevel } from "./IMassLevel";
import type { IMassReserves } from "./IMassReserves";
import type { IRegionReserve } from "./IRegionReserve";
import { measureRegionReserve } from "./measureRegionReserve";
import { readPolynomial } from "./readPolynomial";

/**
 * Measure how far the load stays from the borders of its contacts.
 *
 * The press point goes straight between the ends of a piece and its region is convex, so
 * the least distance of a piece is at one of its ends. Where contacts change it is that
 * from the border of those that stay.
 *
 * @param level Its regions have to be those of whole contacts.
 * @param near Distance at which the load is at a border, metres.
 */
export function measureMassReserves(
  { phases }: Pick<ILevelGroup, "phases">,
  { pieces, presses, bounds }: Pick<IMassLevel, "pieces" | "presses" | "bounds">,
  near: number,
): IMassReserves {
  const reserves: Float64Array = new Float64Array(phases.length).fill(Infinity);
  const held: Set<number> = new Set();
  for (const [index, { phase, length, drift }] of pieces.entries()) for (
    const side of
    [0, 1] as const
  ) {
    const press = presses[index]?.[side];
    const bound = bounds[index]?.[side];
    if (!press || !bound) continue;
    const at: number = side * length;
    const place = {
      x: press[0] + readPolynomial(drift.x, at),
      z: press[1] + readPolynomial(drift.z, at),
    };
    const { reserve, side: border }: IRegionReserve = measureRegionReserve(
      bound.region,
      place,
      0,
    );
    reserves[phase] = Math.min(reserves[phase]!, reserve);
    if (reserve > near) continue;
    const { x, z, most } = bound.region.sides[border]!;
    for (const corner of bound.region.corners)
      if (most - x * corner.x - z * corner.z <= near)
        for (
        const one of
        corner.bearers
      )
        held.add(bound.contacts[one]!.relation);
  }
  return { reserves, held: Int32Array.from(held) };
}
