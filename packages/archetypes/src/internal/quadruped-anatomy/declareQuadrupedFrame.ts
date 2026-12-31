import { MEASURE } from "../authored-measures/MEASURE";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import type { IDeclareQuadrupedBodyProps } from "./IDeclareQuadrupedBodyProps";
import type { IQuadrupedFrame } from "./IQuadrupedFrame";

/**
 * The trunk's span and the limbs' distance from the median plane.
 *
 * A species that measures them from the barrel's own surface leaves the
 * barrel's radii to the compiler, so both follow the girth it resolves.
 */
export function declareQuadrupedFrame({
  body,
  withers,
  section,
}: Pick<IDeclareQuadrupedBodyProps, "body" | "withers" | "section">): IQuadrupedFrame {
  const ofHeight = (share: IQuadrupedFrame["trunk"]) => MEASURE.times(share, withers);
  const { lengths, track } = body;
  const span = ofHeight(lengths.trunk);
  return {
    trunk: lengths.breast === true ? difference(span, section.along) : span,
    track:
      "flank" in track
        ? scaled(track.flank, section.across)
        : ofHeight(track.shoulders),
  };
}
