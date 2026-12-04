import type { IAutoMovieMotionHumanAuditTangleModel, IAutoMovieMotionHumanColliders } from "@automovie/interface";

import type { Target as AutoMovieMotionHumanAuditTangleModelTarget } from "../../body-kinematics/auto-movie-motion-human-audit-tangle-model/Target";
import type { IOwnResult } from "./IOwnResult";
import { prepareBeyond as autoMovieMotionHumanAuditTangleModelPrepareBeyond } from "../../body-kinematics/auto-movie-motion-human-audit-tangle-model/prepareBeyond";
import { reference as autoMovieMotionHumanAuditTangleModelReference } from "../../body-kinematics/auto-movie-motion-human-audit-tangle-model/reference";

/**
 * How deep segment `i`'s probes lie in segment `j` of the same body beyond
 * their reference depths, and how far that can grow before it exceeds a depth
 * already recorded.
 * Parameter m: The body's model.
 * Parameter i: The segment whose probes are read.
 * Parameter j: The segment they are read in.
 * Returns: The reader, at segment `i`'s placement and segment `j`'s depths at
 * the same pose (`AutoMovieMotionHumanAuditTangleModel.prepareBeyond`), of
 * `excess`, the model's excess of the pair, metres, zero when no probe lies
 * deeper than its reference; `base`, metres, such that while the two segments
 * travel less than `base + K` the excess stays at or below any `K` of zero or
 * more.
 */
export function prepareOwn(
  m: IAutoMovieMotionHumanAuditTangleModel.IModel,
  i: number,
  j: number,
): (
  placed: IAutoMovieMotionHumanColliders.IPlaced,
  target: AutoMovieMotionHumanAuditTangleModelTarget,
) => IOwnResult {
  const count: number = m.parts[i]!.probes.length;
  const beyond: (
    placed: IAutoMovieMotionHumanColliders.IPlaced,
    target: AutoMovieMotionHumanAuditTangleModelTarget,
    room?: Float64Array,
  ) => Float64Array = autoMovieMotionHumanAuditTangleModelPrepareBeyond(
    m,
    i,
    j,
  );
  const reference: Float64Array =
    autoMovieMotionHumanAuditTangleModelReference(m, i, j);
  return (
    placed: IAutoMovieMotionHumanColliders.IPlaced,
    target: AutoMovieMotionHumanAuditTangleModelTarget,
  ): IOwnResult => {
    const room: Float64Array = new Float64Array(count);
    const over: Float64Array = beyond(placed, target, room);
    let excess: number = 0;
    let grows: number = -Infinity;
    for (let k: number = 0; k < over.length; k++) {
      excess = Math.max(excess, over[k]!);

      // How far above its reference the probe can be read now: its excess,
      // and never above its room less the reference.
      grows = Math.max(grows, Math.min(over[k]!, room[k]! - reference[k]!));
    }
    return { excess, base: -grows };
  };
}
