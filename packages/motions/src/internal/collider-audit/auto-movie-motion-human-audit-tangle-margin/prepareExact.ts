import type {
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMovieMotionHumanColliders,
} from "@automovie/interface";

import { prepareHumanPartContacts } from "../../arm-trajectory/clearance/prepareHumanPartContacts";
import type { IOwnResult } from "./IOwnResult";

/**
 * Prepare how deep segments `i` and `j` pass into each other exactly.
 *
 * The depth counts beyond its reference, with how far it can grow before it
 * exceeds a recorded depth. Probes at the corners and along the bones read a
 * face passing between another's corners short: a chest face through a
 * forearm read 1.0 mm by corners and 8.3 mm exactly. The exact depth is the
 * engine's least signed distance over the segments' shapes
 * (`AutoMovieEnginePhysics.shapePairContact`). Its reference is the deeper of
 * the two reference postures' exact depths, read once per pair and body
 * (`reference`). A pair deeper than `AutoMovieEngineFilmTolerance.SELF` there
 * is one volume by its build and is left to its bone-axis probes. The depth
 * grows no faster than the segments travel, so its excess stays at or below
 * `K` while they travel less than the signed distance plus the reference plus
 * `K`.
 *
 * @param m The body's model.
 * @param i One segment.
 * @param j The other.
 * @returns The reader at the two segments' placements of `excess`, metres,
 *   the exact depth less its reference, negative when shallower; `base`,
 *   metres, its travel margin; `-Infinity` and `Infinity` for a pair left to
 *   its probes.
 */
export function prepareExact(
  m: IAutoMovieMotionHumanAuditTangleModel.IModel,
  i: number,
  j: number,
  prepare: ReturnType<typeof prepareHumanPartContacts> =
    prepareHumanPartContacts(m),
): (
  a: IAutoMovieMotionHumanColliders.IPlaced,
  b: IAutoMovieMotionHumanColliders.IPlaced,
) => IOwnResult {
  const { read, reference } = prepare(i, j);
  if (reference === Infinity)
    return (): IOwnResult => ({ excess: -Infinity, base: Infinity });
  return (
    a: IAutoMovieMotionHumanColliders.IPlaced,
    b: IAutoMovieMotionHumanColliders.IPlaced,
  ): IOwnResult => {
    const distance: number = read(a.pose, b.pose)?.distance ?? Infinity;
    return { excess: -distance - reference, base: distance + reference };
  };
}
