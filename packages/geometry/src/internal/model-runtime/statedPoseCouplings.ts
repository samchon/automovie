import type { IAutoMovieModelProducts } from "@automovie/interface";

import type { IStatedPoseCoupling } from "./IStatedPoseCoupling";
import { collectStatedFollowers } from "./collectStatedFollowers";

/**
 * Read additional single-axis pose couplings from `statedRig.couplings` that
 * `modelCouplings` leaves in the stated rig: channel-driven `#follows` tables,
 * repeating travel tables, one-way ratchet tables, and monotone two-term push
 * inequalities (`pushedBy`).
 */
export function statedPoseCouplings(
  joints: readonly Pick<IAutoMovieModelProducts.IJoint, "id" | "axes">[],
  statedRig: IAutoMovieModelProducts.IStatedRig | null | undefined,
  existing: ReadonlySet<string>,
): readonly IStatedPoseCoupling[] {
  const result: IStatedPoseCoupling[] = [];
  if (statedRig?.couplings?.length)
    collectStatedFollowers(joints, statedRig, new Set(existing), (law) => result.push(law));
  return result;
}
