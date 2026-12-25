import type {
  IAutoMovieClip,
  IAutoMovieMotionImport,
} from "@automovie/interface";

import { clipLinks } from "./clipLinks";
import { recordClip } from "./recordClip";
import { takeClip } from "./takeClip";

/**
 * Give one take of a file in the form in which a fit reads it.
 *
 * Nothing of the file is converted, and nothing is asked of its tree. So one record
 * serves a body of any build, and two bodies of one file as well.
 */
export function prepareClip(
  selection: IAutoMovieMotionImport.ISelection,
): IAutoMovieMotionImport.IPrepared {
  const { source, take }: IAutoMovieMotionImport.ISelection = selection;
  const findings: IAutoMovieMotionImport.IFinding[] = [];
  const clip: IAutoMovieClip = takeClip(source.takes, take, findings);
  const links: readonly IAutoMovieMotionImport.ILink[] = clipLinks(
    source.nodes,
  );
  const receipt: IAutoMovieMotionImport.IReceipt = recordClip(
    selection,
    clip,
    links,
    findings,
  );
  return {
    clip,
    links,
    declared: structuredClone(source.declared),
    receipt,
    findings,
  };
}
