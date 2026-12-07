import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieMotionHumanAuditTangleModel, IAutoMovieMotionHumanColliders } from "@automovie/interface";

import type { Depths } from "./Depths";
import type { Clearance } from "./Clearance";
import type { EnteringPair as AutoMovieMotionHumanAuditTangleMarginEnteringPair } from "./EnteringPair";
import type { Target as AutoMovieMotionHumanAuditTangleModelTarget } from "../../body-kinematics/auto-movie-motion-human-audit-tangle-model/Target";
import type { IAcrossResult } from "./IAcrossResult";
import { prepareAcross as autoMovieMotionHumanAuditTangleMarginPrepareAcross } from "./prepareAcross";
import type { IEnteringFrame as IAutoMovieMotionHumanAuditTangleMarginEnteringFrame } from "./IEnteringFrame";
import type { IReading as IAutoMovieMotionHumanAuditTangleMarginReading } from "./IReading";
import { NANOMETRE as AUTO_MOVIE_MOTION_HUMAN_AUDIT_TANGLE_MARGIN_NANOMETRE } from "./NANOMETRE";

/** Prepare the reading of segment i of one body entering segment j of another between two frames. */
export function prepareEnteringPairWith(
  m: IAutoMovieMotionHumanAuditTangleModel.IModel,
  i: number,
  o: IAutoMovieMotionHumanAuditTangleModel.IModel,
  j: number,
  target: Depths,
  clearance: Clearance,
): AutoMovieMotionHumanAuditTangleMarginEnteringPair {
  const index: number = i * o.parts.length + j;
  const a: IAutoMovieMotionHumanAuditTangleModel.IPart = m.parts[i]!;
  const b: IAutoMovieMotionHumanAuditTangleModel.IPart = o.parts[j]!;
  const reach: number = a.radius + b.radius;
  const across: (
    mine: IAutoMovieMotionHumanColliders.IPlaced,
    target: AutoMovieMotionHumanAuditTangleModelTarget,
  ) => IAcrossResult = autoMovieMotionHumanAuditTangleMarginPrepareAcross(a.probes);
  return (from: IAutoMovieMotionHumanAuditTangleMarginEnteringFrame, to: IAutoMovieMotionHumanAuditTangleMarginEnteringFrame): IAutoMovieMotionHumanAuditTangleMarginReading => {
    const apart: number = AutoMovieEngineVector3.distance(
      from.centres[i]!,
      to.centres[j]!,
    );
    if (apart >= reach)
      return { index, base: apart - reach, apart: true, depth: 0 };
    const mine: IAutoMovieMotionHumanColliders.IPlaced = from.placed[i]!;
    const clear: number = clearance(mine, to.placed[j]!);
    if (clear > 0) return { index, base: clear, apart: true, depth: 0 };
    const { depth, base }: IAcrossResult = across(
      mine,
      target(to.placed[j]!),
    );
    return {
      index,
      base,
      apart: false,
      depth,
      ...(depth > AUTO_MOVIE_MOTION_HUMAN_AUDIT_TANGLE_MARGIN_NANOMETRE
        ? {
            pair: { a: mine.bone, b: to.placed[j]!.bone, depth, time: 0 },
          }
        : {}),
    };
  };
}
