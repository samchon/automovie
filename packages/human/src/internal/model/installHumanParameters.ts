import type {
  IAutoMovieCompilerContentKey,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieHumanBodyAnatomy,
  IAutoMovieHumanError,
  IAutoMovieHumanInput,
  IAutoMovieHumanParameters,
  IAutoMovieHumanParts,
  IAutoMovieHumanSurveyPrior,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieHumanPartFactories } from "../../model";
import { admitHumanParameters } from "../parameter-resolution/admitHumanParameters";
import { humanMeasuredLimbs } from "../parameter-resolution/humanMeasuredLimbs";
import { humanParameterError } from "../parameter-resolution/humanParameterError";
import { noteHumanMassOfFat } from "../parameter-resolution/noteHumanMassOfFat";
import { resolveHumanDesign } from "../parameter-resolution/resolveHumanDesign";
import { humanEarFactory } from "../profile-loft/face/humanEarFactory";
import { humanFeatureFactory } from "../profile-loft/face/humanFeatureFactory";
import { humanSectionFactory } from "../profile-loft/limb/humanSectionFactory";
import type { IHumanRigPlacement } from "./IHumanRigPlacement";
import { completeHumanMeasures } from "./completeHumanMeasures";
import { humanBoneObservations } from "./humanBoneObservations";
import { humanFinding } from "./humanFinding";
import { humanMeasureLaws } from "./humanMeasureLaws";
import { humanParameterRig } from "./humanParameterRig";
import { humanResult } from "./humanResult";
import { humanSkinMeasurements } from "./humanSkinMeasurements";
import { placeHumanRig } from "./placeHumanRig";
import { predictHumanMeasures } from "./predictHumanMeasures";
import { settleHumanMeasures } from "./settleHumanMeasures";
import { withHumanWarnings } from "./withHumanWarnings";

export function installHumanParameters(
  registry: IAutoMovieCompilerRegistry | undefined,
  body: (
    context: IAutoMovieCompilerQueryContext, key: IAutoMovieCompilerContentKey<IBody>,
  ) => IResult<IAutoMovieModelProducts.IAnthropometry>,
  factories?: IAutoMovieHumanPartFactories,
): IQueries {
  // A separate measurement or joint request may use the store. A surface
  // starts at the stated measurements, even for a repeated person.
  function read<Input, Value>(
    name: string,
    evaluate: (input: Input) => IResult<Value>,
  ): (context: IAutoMovieCompilerQueryContext, key: IAutoMovieCompilerContentKey<Input>) => IResult<Value> {
    return registry
      ? registry.register<Input, Value, IAutoMovieModelReader.Finding>({
          name, execute: (_context, key) => evaluate(key.input),
        })
      : (context, key) => context.service(name, evaluate, key.input);
  }
  const stations = read<
    { rows: readonly IAutoMovieHumanInput.IBone[]; posture: "T" | "bind" },
    readonly IAutoMovieHumanInput.IObservation[]
  >("human.boneObservations", ({ rows, posture }) => humanBoneObservations(rows, posture));
  const place = read<placeHumanRig.IInput, IHumanRigPlacement>("human.rigPlacement", placeHumanRig);
  const generate = read<IHumanRigPlacement, Extract<ReturnType<typeof humanParameterRig>, { success: true }>["value"]>(
    "human.parameterRig", humanParameterRig,
  );
  const admittedParameters = read<IAdmitInput, IParameters>(
    "human.admittedParameters",
    ({ body: bodyInput, anatomy, head, extremities, design, fixed }) => {
      // The age, the posture and the ranges of the joints stay as they were stated.
      const known: IParameters["body"] = {
        ...bodyInput,
        anatomy: humanSkinMeasurements(withoutEstimatedLimbs(anatomy, extremities)),
      };
      const observations: IAutoMovieHumanError[] = [];
      const stated: IParameters = {
        body: known,
        ...completeHumanMeasures({ body: known, head, extremities }, observations),
        ...(design && { design }),
      };
      const sexless: readonly IAutoMovieHumanError[] = known.anatomy.sex !== undefined ? [] : [
        humanParameterError("measurement", "$.body.anatomy.sex", "female or male",
          "The person's sex is not stated. Every absent measure is that of a woman.")];
      // A measure that cannot be read is mended here. A contradiction among
      // readable measures is settled by the smallest change instead.
      const read = admitHumanParameters(stated, false, undefined, factories);
      const unread: readonly IAutoMovieHumanError[] =
        read.success || read.errors.every(({ kind }) => kind === "constraint") ? [] : read.errors;
      const settledInput: IParameters =
        read.value !== null && (read.success || unread.length) ? read.value.parameters : stated;
      const { measures, findings } = settleHumanMeasures(
        settledInput,
        humanMeasureLaws(), predictHumanMeasures,
      );
      const admitted =
        findings.length === 0 && measures === settledInput && read.value !== null && (read.success || unread.length === 0)
          ? read
          : admitHumanParameters(measures, false, undefined, factories);
      if (admitted.value === null)
        return humanResult("human.skinPreparation", {
          success: false, value: null, errors: admitted.success ? [] : admitted.errors, warnings: observations,
        });
      const issues: IAutoMovieHumanError[] = [];
      const neutral = admitted.value.parameters;
      const parameters: IAutoMovieHumanParameters = neutral.design ? resolveHumanDesign(neutral, issues, fixed, factories).parameters : neutral;
      return humanResult("human.skinPreparation", {
        success: true, value: parameters,
        warnings: [...sexless, ...unread, ...findings, ...noteHumanMassOfFat(neutral), ...(admitted.success ? [] : admitted.errors), ...issues, ...observations]
          .map((error): IAutoMovieHumanError => ({ ...error, severity: "warning" })),
      });
    },
  );
  return {
    stations(context, member, posture) {
      const bones = member.child("bones");
      const rows = bones?.child(posture)?.value;
      if (
        bones && (posture === "T" || rows !== undefined) && !Array.isArray(rows)
      )
        return { success: false, value: null, errors: [humanFinding("human.skeleton", "range",
          ["bones", posture], "an array of directed stations", "Missing or malformed posture.")] };
      const observed = member.field("observations")?.value;
      if (!rows)
        return { success: true, value: observed?.filter((item) => item.posture === posture) ?? [] };
      if (observed?.some((item) => item.posture === posture))
        return { success: false, value: null, errors: [humanFinding("human.skeleton", "duplicate",
          ["bones", posture], "one registration per posture", "Both absolute and relative landmarks were supplied.")] };
      return stations(context, { input: { posture, rows } });
    },
    generate(context, parameters) {
      // A profile selection affects the skin only. Give placement the
      // same inputs as the neutral shape when every dimension agrees.
      const placed: ReturnType<typeof placeHumanRig> = place(context, {
        input: parameters.design
          ? { body: parameters.body, head: parameters.head,
              ...(parameters.extremities && { extremities: parameters.extremities }) }
          : parameters,
      });
      return placed.success
        ? generate(context, { input: placed.value }) : placed;
    },
    admit(context, member) {
      const parameters = member.child("parameters");
      const inputBody = parameters?.child("body");
      if (!parameters || !inputBody)
        return { success: false, value: null, errors: [humanFinding("human.skinPreparation", "unsupported",
          ["parameters"], "body parameters", "This product needs surface measurements.")] };
      const anatomy = body(context, { input: {
        anatomy: inputBody.child("anatomy")!.value,
        prior: member.field("prior")?.value,
      } });
      if (!anatomy.success) return anatomy;
      const design = parameters.child("design")?.value;
      // A shared answer depends on the presence and revision of the named
      // builders. Installing a builder nobody selected changes no read.
      const ears = design?.parts?.ears;
      const sections = design?.parts?.sections?.map(({ factory }) =>
        humanSectionFactory(factory, factories)?.revision ?? null);
      const features: IAdmitInput["features"] = design?.parts?.features?.map((
        { region, factory }: IAutoMovieHumanParts.IFeature,
      ): string | null =>
        humanFeatureFactory(region, factory, factories)?.revision ?? null);
      const installed = ears && (["left", "right"] as const).flatMap((side) => {
        const selection = ears[side];
        if (!selection) return [];
        const entry = humanEarFactory(selection.factory, factories);
        return [entry ? [entry.revision, entry.outline] as const : null];
      });
      const result = admittedParameters(context, { input: {
        ...(design && { design, fixed: Boolean(member.child("bones") || member.child("observations")?.child(0)) }),
        ...(installed?.length && { installed }),
        ...(sections?.length && { sections }),
        ...(features?.length && { features }),
        body: inputBody.value,
        anatomy: anatomy.value,
        head: parameters.child("head")?.value,
        extremities: parameters.child("extremities")?.value,
      } });
      if (!result.success) return result;
      return withHumanWarnings<
        IParameters,
        IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>,
        null
      >(anatomy.warnings, result);
    },
  };
}
type IParameters = IAutoMovieHumanParameters;

/** The body without the survey's guess of an arm or a leg that was measured on a side. */
function withoutEstimatedLimbs(
  anatomy: IAutoMovieModelProducts.IAnthropometry,
  extremities: IAutoMovieHumanInput.IParameters["extremities"],
): IAutoMovieModelProducts.IAnthropometry {
  const measured = humanMeasuredLimbs(extremities);
  const reason: string = "The arms or the legs state it.";
  return {
    ...anatomy,
    ...Object.fromEntries((Object.keys(measured) as (keyof typeof measured)[])
      .filter((name) => anatomy[name].type === "estimated" && measured[name] !== undefined)
      .map((name) => [name, { type: "missing", reason }])),
  };
}

type IResult<T> = IAutoMovieResult<T, IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>, null>;

interface IBody {
  readonly anatomy: IAutoMovieHumanBodyAnatomy;
  readonly prior: IAutoMovieHumanSurveyPrior | undefined;
}

interface IAdmitInput {
  readonly features?: readonly (string | null)[];
  readonly sections?: readonly (string | null)[];
  readonly installed?: readonly (readonly [string, boolean] | null)[];
  readonly design?: IAutoMovieHumanParameters["design"];
  readonly fixed?: boolean;
  readonly body: IAutoMovieHumanInput.IParameters["body"];
  readonly anatomy: IAutoMovieModelProducts.IAnthropometry;
  readonly head: IAutoMovieHumanInput.IParameters["head"];
  readonly extremities: IAutoMovieHumanInput.IParameters["extremities"];
}

interface IQueries {
  stations(
    context: IAutoMovieCompilerQueryContext,
    member: IAutoMovieCompilerQueryContext.IMember<IAutoMovieHumanInput>,
    posture: "T" | "bind",
  ): ReturnType<typeof humanBoneObservations>;
  admit(
    context: IAutoMovieCompilerQueryContext,
    member: IAutoMovieCompilerQueryContext.IMember<IAutoMovieHumanInput>,
  ): IResult<IParameters>;
  generate(
    context: IAutoMovieCompilerQueryContext,
    parameters: IParameters,
  ): ReturnType<typeof humanParameterRig>;
}
