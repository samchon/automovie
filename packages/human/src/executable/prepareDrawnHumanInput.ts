import type { AutoMovieCompiler } from "@automovie/compiler";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieHumanInput,
  IAutoMovieHumanParameters,
} from "@automovie/interface";

import { standDrawnHuman } from "../internal/rest-pose/drawn/standDrawnHuman";

/**
 * Give a person the joints of the package's drawn body, so a motion is solved on
 * the skeleton that the drawn skin stands on.
 *
 * The compiler weighs no person of observed joints by itself. Each part takes the
 * mass that the same part has on the body generated from the same measurements.
 * ESTIMATE: nobody weighed the parts of the drawing.
 *
 * @param compiler The session that weighs the generated body.
 * @param human A person of measurements and a mass, without joints of its own.
 * @returns The same person on the drawn joints.
 */
export function prepareDrawnHumanInput(
  compiler: AutoMovieCompiler,
  human: IAutoMovieHumanInput & { readonly parameters: IAutoMovieHumanParameters },
): IAutoMovieHumanInput {
  const stand: ReturnType<typeof standDrawnHuman> = standDrawnHuman(human.parameters, "human.drawn");
  if (!stand.success) throw new Error(JSON.stringify(stand.errors), { cause: stand.errors });
  const weighed = compiler.model.product(human, { type: "humanSegments" });
  if (!weighed.success) throw new Error(JSON.stringify(weighed.errors), { cause: weighed.errors });
  return {
    ...human,
    observations: stand.value.observations,
    segmentMasses: weighed.value.segments.map(({ bone, mass }): IAutoMovieHumanInput.ISegmentMass =>
      ({ bone: bone as AutoMovieHumanoidBone, massKg: mass, source: "Generated body of the same measurements" })),
  };
}
