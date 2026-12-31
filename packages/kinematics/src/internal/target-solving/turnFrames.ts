import type { IAutoMovieResolvedFrame } from "@automovie/interface";

import { framesBelow } from "../frame-owners/framesBelow";
import type { ITimed } from "../leg-solving/ITimed";
import { rootSections } from "../root-carrying/rootSections";

/** The same holder chains determine which poses to read and which turns they supply. */
export function turnFrames(
  timed: ITimed,
  statement: number,
  second: number,
  sections = rootSections(timed, true),
) {
  const [within, wanted] = timed.staging.statements[statement]!.frames as readonly [IAutoMovieResolvedFrame, IAutoMovieResolvedFrame];
  return {
    within,
    bearing: framesBelow(timed, within, second, sections),
    borne: framesBelow(timed, wanted, second, sections),
  };
}
