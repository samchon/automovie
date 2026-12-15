import { AutoMovieCoreMotionStride } from "@automovie/core";

import type { AutoMovieArchetypeQuadruped } from "../../animals/domestic/AutoMovieArchetypeQuadruped";
import type { AutoMovieArchetypeQuadrupedGait } from "../../animals/domestic/AutoMovieArchetypeQuadrupedGait";
import { phaseQuadrupedGaitArchetype } from "../quadruped-gait/phaseQuadrupedGaitArchetype";

/** Evaluates head pitch in degrees, positive nose-down, around neutral. */
export function prepareNodQuadrupedMotionArchetype(
  species: AutoMovieArchetypeQuadruped.ISpecies,
  stride: AutoMovieArchetypeQuadrupedGait.IStride,
  duty: number,
  gait: AutoMovieArchetypeQuadrupedGait.IGait,
): (phase: number) => number {
  const head: AutoMovieArchetypeQuadrupedGait.IGait["nod"] = gait.nod;
  const half: number = head.range / 2;
  const reference: number =
    head.timing === "support" || head.timing === "bob"
      ? duty
      : phaseQuadrupedGaitArchetype(
          species,
          stride,
          stride.lead === "left" ? "leftFore" : "rightFore",
          gait.phases,
        );
  return AutoMovieCoreMotionStride.prepareHeadPitch(
    head.timing,
    half,
    reference,
  );
}
