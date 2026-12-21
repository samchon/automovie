import type {
  IAutoMovieCompilerContentKey,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieHumanBodyAnatomy,
  IAutoMovieHumanInput,
  IAutoMovieHumanParameters,
  IAutoMovieHumanSurveyPrior,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMovieResult,
} from "@automovie/interface";

import { admitHumanParameters } from "../parameter-resolution/admitHumanParameters";
import { humanBoneObservations } from "./humanBoneObservations";
import { humanFinding } from "./humanFinding";
import { humanParameterRig } from "./humanParameterRig";
import { humanResult } from "./humanResult";
import { humanSkinMeasurements } from "./humanSkinMeasurements";
import { projectHumanParameterRigInput } from "./projectHumanParameterRigInput";

type IParameters = Omit<IAutoMovieHumanParameters, "pose">;
type IResult<T> = IAutoMovieResult<T, IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>, null>;

interface IBody {
  readonly anatomy: IAutoMovieHumanBodyAnatomy;
  readonly prior: IAutoMovieHumanSurveyPrior | undefined;
}

interface IQueries {
  stations(context: IAutoMovieCompilerQueryContext, member: IAutoMovieCompilerQueryContext.IMember<IAutoMovieHumanInput>, posture: "T" | "bind"): ReturnType<typeof humanBoneObservations>;
  admit(context: IAutoMovieCompilerQueryContext, member: IAutoMovieCompilerQueryContext.IMember<IAutoMovieHumanInput>): IResult<IParameters>;
  generate(context: IAutoMovieCompilerQueryContext, parameters: IParameters): ReturnType<typeof humanParameterRig>;
}

export function installHumanParameters(
  registry: IAutoMovieCompilerRegistry,
  body: (
    context: IAutoMovieCompilerQueryContext, key: IAutoMovieCompilerContentKey<IBody>,
  ) => IResult<IAutoMovieModelProducts.IAnthropometry>,
): IQueries {
  const stations = registry.register<
    { rows: readonly IAutoMovieHumanInput.IBone[]; posture: "T" | "bind" },
    readonly IAutoMovieHumanInput.IObservation[], IAutoMovieModelReader.Finding, "content"
  >({
    name: "human.boneObservations", keying: "content",
    execute: (_context, key) => humanBoneObservations(key.input.rows, key.input.posture),
  });
  const generate = registry.register<
    humanParameterRig.IInput, Extract<ReturnType<typeof humanParameterRig>, { success: true }>["value"],
    IAutoMovieModelReader.Finding, "content"
  >({
    name: "human.parameterRig", keying: "content",
    execute: (context, key) => {
      const result = humanParameterRig(key.input);
      // Pre-populate independently backdated child memos so consumers of
      // skeleton or observations backdate when their slice is unchanged.
      if (result.success && context.specify !== undefined) {
        context.specify("human.parameterRigSkeleton", key.input, {
          success: true,
          value: result.value.skeleton,
        });
        context.specify("human.parameterRigObservations", key.input, {
          success: true,
          value: result.value.observations,
        });
      }
      return result;
    },
  });
  registry.register<
    humanParameterRig.IInput, Extract<ReturnType<typeof humanParameterRig>, { success: true }>["value"]["skeleton"],
    IAutoMovieModelReader.Finding, "content"
  >({
    name: "human.parameterRigSkeleton", keying: "content",
    execute: (context, key) => {
      const rig = generate(context, key);
      return rig.success ? { success: true, value: rig.value.skeleton } : rig;
    },
  });
  registry.register<
    humanParameterRig.IInput, Extract<ReturnType<typeof humanParameterRig>, { success: true }>["value"]["observations"],
    IAutoMovieModelReader.Finding, "content"
  >({
    name: "human.parameterRigObservations", keying: "content",
    execute: (context, key) => {
      const rig = generate(context, key);
      return rig.success ? { success: true, value: rig.value.observations } : rig;
    },
  });
  return {
    stations(context, member, posture) {
      const bones = member.child("bones");
      const rows = bones?.child(posture)?.value;
      if (bones && (posture === "T" || rows !== undefined) && !Array.isArray(rows))
        return { success: false, value: null, errors: [humanFinding("human.skeleton", "range",
          ["bones", posture], "an array of directed stations", "Missing or malformed posture.")] };
      const observed = member.field("observations")?.value;
      if (!rows) return { success: true, value: observed?.filter((item) => item.posture === posture) ?? [] };
      if (observed?.some((item) => item.posture === posture))
        return { success: false, value: null, errors: [humanFinding("human.skeleton", "duplicate",
          ["bones", posture], "one registration per posture", "Both absolute and relative landmarks were supplied.")] };
      return stations(context, { type: "content", input: { posture, rows } });
    },
    generate(context, parameters) {
      // Omit unread ear surface details and unused head arc/depth fields from
      // the parameter-rig key so unrelated edits never invalidate calibration.
      return generate(context, {
        type: "content",
        input: projectHumanParameterRigInput(parameters),
      });
    },
    admit(context, member) {
      const parameters = member.child("parameters");
      if (!parameters?.child("body") || !parameters.child("head"))
        return { success: false, value: null, errors: [humanFinding("human.skinPreparation", "unsupported",
          ["parameters"], "body and head parameters", "This product needs surface measurements.")] };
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
