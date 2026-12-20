import { AutoMovieGeometrySolidTrim } from "@automovie/geometry";
import type { IAutoMovieHumanBodyLaw, IAutoMovieHumanEyelid } from "@automovie/interface";

import { humanEyelidColumns } from "../head/eyelid/humanEyelidColumns";
import { humanHeadEyeMargin } from "../head/head-eye-margin/humanHeadEyeMargin";
import { HUMAN_HEAD_PRIOR_PRIOR } from "../head/head-prior/HUMAN_HEAD_PRIOR_PRIOR";

// Use the calibrated margin directly. Each chord must receive its own
// tangent supports after splitting at the canthal and pupil landmarks.
export function humanCageLids(body: IAutoMovieHumanBodyLaw.IDefinition): IAutoMovieHumanEyelid.IColumns[] {
  const { plan, definition } = body.head.source;
  const head = body.prepared.head;
  if (body.lane.root === null || definition.base !== head.source ||
      definition.requestScope === "selected-tape-invariant" ||
      body.lane.sourceParts.get(head.face) !== head.source.closed().tape.part)
    throw new RangeError("Cage lids require the calibrated head mass");
  for (const [name, part] of body.head.source.sources)
    if (body.lane.sourceParts.get(name) !== part)
      throw new RangeError(`Body and head have different source parts for ${name}`);
  const pitch: number = AutoMovieGeometrySolidTrim.DENSITY;
  return head.eyes.map((eye) => {
    const aperture = humanHeadEyeMargin(plan, HUMAN_HEAD_PRIOR_PRIOR.face, eye, plan[eye.side],
      eye.side === "left" ? 1 : -1);
    // Split at the landmarks before filling the two trim intervals.
    // Rounding up to a whole pair keeps the rim count independent of phase.
    return humanEyelidColumns(aperture, eye, 2 * pitch, pitch);
  });
}
