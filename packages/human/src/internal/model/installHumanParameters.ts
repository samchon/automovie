import type {
  IAutoMovieCompilerContentKey,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieHumanBodyAnatomy,
  IAutoMovieHumanInput,
  IAutoMovieHumanSurveyPrior,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMovieResult,
} from "@automovie/interface";

import { admitHumanParameters } from "../parameter-resolution/admitHumanParameters";
import { humanParameterRig } from "./humanParameterRig";
import { humanResult } from "./humanResult";
import { humanSkinMeasurements } from "./humanSkinMeasurements";

type IParameters = Parameters<typeof humanParameterRig>[0];
type IResult<T> = IAutoMovieResult<T, IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>, null>;

interface IBody {
  readonly anatomy: IAutoMovieHumanBodyAnatomy;
  readonly prior: IAutoMovieHumanSurveyPrior | undefined;
}

interface IQueries {
  admit(context: IAutoMovieCompilerQueryContext, member: IAutoMovieCompilerQueryContext.IMember<IAutoMovieHumanInput>): IResult<IParameters>;
  generate(context: IAutoMovieCompilerQueryContext, parameters: IParameters): ReturnType<typeof humanParameterRig>;
}

export function installHumanParameters(
  registry: IAutoMovieCompilerRegistry,
  body: (
    context: IAutoMovieCompilerQueryContext, key: IAutoMovieCompilerContentKey<IBody>,
  ) => IResult<IAutoMovieModelProducts.IAnthropometry>,
): IQueries {
  const generate = registry.register<
    IParameters, Required<Pick<IAutoMovieModelProducts.ISkinPreparation, "skeleton" | "bind">>,
    IAutoMovieModelReader.Finding, "content"
  >({
    name: "human.parameterRig", keying: "content",
    execute: (_context, key) => humanParameterRig(key.input),
  });
  return {
    generate: (context, parameters) => generate(context, { type: "content", input: parameters }),
    admit(context, member) {
      const parameters = member.child("parameters")!;
      const extremities = parameters.child("extremities")?.value;
      const anatomy = body(context, { type: "content", input: {
        anatomy: parameters.child("body")!.child("anatomy")!.value,
        prior: member.field("prior")?.value,
      } });
      const admitted = humanResult("human.skinPreparation", admitHumanParameters({
        body: { anatomy: anatomy.success ? humanSkinMeasurements(anatomy.value) : {} },
        head: parameters.child("head")!.value,
        ...(extremities ? { extremities } : {}),
      }));
      if (!anatomy.success || !admitted.success) return {
        success: false, value: null,
        errors: [...(anatomy.success ? [] : anatomy.errors), ...(admitted.success ? [] : admitted.errors)],
      };
      return { success: true, value: admitted.value.parameters };
    },
  };
}
