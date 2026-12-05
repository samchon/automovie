import type { IAutoMovieHumanHeadTapeSource } from "@automovie/interface";
import { humanHeadTapeSourcePath } from "./humanHeadTapeSourcePath";
import { humanHeadTapeStationCreate } from "../head-tape-station/humanHeadTapeStationCreate";


/**
 * Read the actual regular path and its analytic implicit tangent.
 *
 * @evidence contracts/common.md#principled-implementation The exact plane residual selects an original source station; total differentiation gives ds/dphi=-(Pphi.y-b*Pphi.x)/(Ps.y-b*Ps.x), then P'=Pphi+Ps*ds/dphi.
 * @evidence contracts/common.md#clear-and-simple-design Value-only station solving precedes one physical source2/frame read; a horizontal member needs phase geometry only.
 * @evidence contracts/common.md#prohibited-implementation-shortcuts No finite differences, missing derivative, sampled replacement field or out-of-domain cap extension supplies the tangent.
 * @evidence contracts/common.md#meaningful-documentation Requires a positive station-plane derivative and reports unresolved source roots explicitly; this is not a global intersection certificate.
 * @evidence contracts/performance.md#efficient-algorithms At most48 safeguarded secant/bisection queries and one native physical2 read; a horizontal path has constant work.
 * @evidence contracts/performance.md#reuse-equivalent-work The final value read supplies the original frame and point used with the same source's analytic tangent.
 * @evidence contracts/performance.md#bound-retention-and-release-resources Numerical scratch and all returned vectors belong to the call; no path cache survives.
 */
export function humanHeadTapeSourceAt(
  reader: IAutoMovieHumanHeadTapeSource.IReader,
  plane: IAutoMovieHumanHeadTapeSource.IPlane,
  phase: number,
): IAutoMovieHumanHeadTapeSource.IReading {
  return humanHeadTapeSourcePath(
    reader,
    plane,
    phase,
    humanHeadTapeStationCreate(reader, [
      plane.range.start,
      plane.range.end,
    ]),
  );
}
