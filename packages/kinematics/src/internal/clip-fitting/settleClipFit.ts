import type { IAutoMovieClip, IAutoMovieTolerance } from "@automovie/interface";

import type { AutoMovieKinematicsClipFitting } from "../../services/AutoMovieKinematicsClipFitting";
import { ASSUMED_TOLERANCE } from "../staged-answers/ASSUMED_TOLERANCE";
import type { StagedFinding } from "../staged-answers/StagedFinding";
import { settleTolerance } from "../staged-answers/settleTolerance";
import { CLIP_FITTING } from "./CLIP_FITTING";
import type { ClipFindingReport } from "./ClipFindingReport";
import type { IClipOrigins } from "./IClipOrigins";
import { clipFinding } from "./clipFinding";
import { indexClipTracks } from "./indexClipTracks";
import type { nameRigCoordinate } from "./nameRigCoordinate";
import { settleClipLinks } from "./settleClipLinks";
import { settleClipMap } from "./settleClipMap";
import { settleClipTracks } from "./settleClipTracks";

/**
 * Bring a request into one that can be computed, before anything is computed.
 *
 * What cannot be read is left out or put in order, and everything else is fitted as if
 * the rest had never been stated. Whatever is changed is told.
 *
 * @returns The request, whose names all exist, and the numbers that its entries had.
 */
export function settleClipFit(
  props: AutoMovieKinematicsClipFitting.IProps,
  findings: StagedFinding[],
  coordinateName: ReturnType<typeof nameRigCoordinate>,
): { readonly props: AutoMovieKinematicsClipFitting.IProps; readonly origins: IClipOrigins; readonly lookup: ReturnType<typeof indexClipTracks> } {
  const tell: ClipFindingReport = (finding, severity = "error") => {
    findings.push(clipFinding(severity, finding));
  };
  const clip: IAutoMovieClip = settleClipTracks(props.clip, tell);
  const links: readonly AutoMovieKinematicsClipFitting.ILink[] = settleClipLinks(
    props.links,
    tell,
  );
  let tolerance: IAutoMovieTolerance = settleTolerance(
    props.tolerance,
    CLIP_FITTING,
    findings,
  );
  if (tolerance.time <= 0) {
    tell({
      kind: "range",
      segments: ["tolerance", "time"],
      value: tolerance.time,
      expected: "A tolerance above 0",
      reason: `Two readings lie no nearer than the tolerance of time, and ${tolerance.time} s has no end. ${ASSUMED_TOLERANCE.time} s is taken.`,
      fix: "State a tolerance above 0.",
    });
    tolerance = { ...tolerance, time: ASSUMED_TOLERANCE.time };
  }
  const lookup = indexClipTracks(clip);
  const { map, origins } = settleClipMap(
    props.map,
    links,
    clip,
    props.rig,
    props.body,
    tolerance,
    tell,
    coordinateName,
    lookup,
  );
  return { props: { ...props, clip, links, tolerance, map }, origins, lookup };
}
