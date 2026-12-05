import { AutoMovieEngineMotionStride } from "@automovie/engine";

import type { AutoMovieArchetypeQuadruped } from "../../animals/AutoMovieArchetypeQuadruped";

import { AutoMovieArchetypeQuadrupedGait } from "../../animals/AutoMovieArchetypeQuadrupedGait";

/** Evaluates head pitch in degrees, positive nose-down, around neutral. */
export function prepareNodQuadrupedMotionArchetype(
  species: AutoMovieArchetypeQuadruped.ISpecies,
  stride: AutoMovieArchetypeQuadrupedGait.IStride,
  duty: number,
): (phase: number) => number {
  const head: AutoMovieArchetypeQuadrupedGait.IGait["nod"] =
    AutoMovieArchetypeQuadrupedGait.of(species, stride.gait).nod;
  const half: number = head.range / 2;
  const reference: number =
    head.timing === "support" || head.timing === "bob"
      ? duty
      : AutoMovieArchetypeQuadrupedGait.phase(
          species,
          stride,
          stride.lead === "left" ? "leftFore" : "rightFore",
        );
  return AutoMovieEngineMotionStride.prepareHeadPitch(
    head.timing,
    half,
    reference,
  );
}
