import type {
  IAutoMovieCompilerContentKey,
  IAutoMovieCompilerModel,
  IAutoMovieCompilerOwner,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieHumanBodyAnatomy,
  IAutoMovieHumanConstructionInput,
  IAutoMovieHumanInput,
  IAutoMovieHumanSharedSkeleton,
  IAutoMovieHumanSurveyPrior,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMovieResult,
} from "@automovie/interface";

import { admitHumanParameters } from "../parameter-resolution/admitHumanParameters";
import { humanFinding } from "./humanFinding";
import { humanJawRegistration } from "./humanJawRegistration";
import { humanResult } from "./humanResult";
import { humanSkinIdentity } from "./humanSkinIdentity";
import { humanSkinMeasurements } from "./humanSkinMeasurements";
import { readHumanScope } from "./readHumanScope";

/** Resolve the neutral form before transferring it to a preparation child. */
export function prepareModelSkin(
  context: IAutoMovieCompilerQueryContext,
  source: IAutoMovieCompilerModel.IProduct[0],
  body: (
    context: IAutoMovieCompilerQueryContext,
    key: IAutoMovieCompilerContentKey<{
      readonly anatomy: IAutoMovieHumanBodyAnatomy;
      readonly prior: IAutoMovieHumanSurveyPrior | undefined;
    }>,
  ) => IAutoMovieResult<IAutoMovieModelProducts.IAnthropometry, IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>, null>,
  skeleton: (
    context: IAutoMovieCompilerQueryContext,
    key: IAutoMovieCompilerContentKey<readonly IAutoMovieHumanInput.IObservation[]>,
  ) => IAutoMovieResult<IAutoMovieHumanSharedSkeleton, IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>, null>,
): IAutoMovieResult<IAutoMovieModelProducts.ISkinPreparation, IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>, null> {
  const producer: string = "human.skinPreparation";
  const scope: readonly IAutoMovieCompilerOwner[] = typeof source !== "string" && "target" in source
    ? source.scope ?? [] : [];
  const skin: IAutoMovieCompilerQueryContext.IMember<IAutoMovieHumanConstructionInput> | undefined =
    typeof source !== "string" && "id" in source ? context.member("skin", source.id, scope) : undefined;
  const subject: IAutoMovieCompilerQueryContext.IProjection<IAutoMovieHumanConstructionInput["human"]> | undefined =
    skin?.child("human");
  const id: string | undefined = subject?.child("id")?.value;
  if (!skin || !subject || !id) return {
    success: false, value: null,
    errors: [humanFinding(producer, "reference", [], "a registered skin", "Unknown skin declaration.")],
  };
  const local: readonly IAutoMovieCompilerOwner[] = [...scope, { type: "skin", id: skin.id }];
  const human: IAutoMovieCompilerQueryContext.IMember<IAutoMovieHumanInput> | undefined = readHumanScope(
    local, subject.child("type")?.value === "reference" ? subject.child("scope")?.value : local,
    (owners: readonly IAutoMovieCompilerOwner[]) => context.member("human", id, owners),
  );
  if (!human) return {
    success: false, value: null,
    errors: [humanFinding(producer, "reference", ["human"], "a registered Human", "Unknown wearer.", id)],
  };
  const parameters: IAutoMovieCompilerQueryContext.IProjection<IAutoMovieHumanInput.IParameters> =
    human.child("parameters")!;
  const extremities: IAutoMovieHumanInput.IParameters["extremities"] = parameters.child("extremities")?.value;
  const anatomy: ReturnType<typeof body> = body(context, { type: "content", input: {
    anatomy: parameters.child("body")!.child("anatomy")!.value,
    prior: human.field("prior")?.value,
  } });
  const resolved: ReturnType<typeof admitHumanParameters> = admitHumanParameters({
    body: { anatomy: anatomy.success ? humanSkinMeasurements(anatomy.value) : {} },
    head: parameters.child("head")!.value,
    ...(extremities ? { extremities } : {}),
  });
  const rig: ReturnType<typeof skeleton> = skeleton(context, {
    type: "content", input: human.field("observations")?.value ?? [],
  });
  const errors: IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[] = [];
  if (!anatomy.success) errors.push(...anatomy.errors);
  if (!resolved.success) {
    const failure: ReturnType<typeof humanResult<never>> = humanResult<never>(producer, resolved);
    if (!failure.success) errors.push(...failure.errors);
  }
  if (!rig.success) errors.push(...rig.errors);
  const construction: IAutoMovieModelProducts.ISkinPreparation["construction"] = {
    chord: skin.field("chord")!.value,
    piecesChord: skin.field("piecesChord")!.value,
    detail: skin.field("detail")!.value,
    construction: skin.field("construction")?.value ?? "conic",
    ...(skin.field("grid")?.value ? { grid: skin.field("grid")!.value } : {}),
    ...(skin.field("chords")?.value ? { chords: skin.field("chords")!.value } : {}),
    ...(skin.field("eyeGrid")?.value ? { eyeGrid: skin.field("eyeGrid")!.value } : {}),
    ...(skin.field("mouth")?.value ? { mouth: skin.field("mouth")!.value } : {}),
  };
  for (const name of ["chord", "piecesChord"] as const)
    if (!(construction[name] > 0 && Number.isFinite(construction[name])))
      errors.push(humanFinding(producer, "range", [name], "a positive finite chord", "Invalid construction tolerance."));
  if (!rig.success || !resolved.success || errors.length)
    return { success: false, value: null, errors };
  const jaw: IAutoMovieCompilerQueryContext.IData<IAutoMovieHumanInput["jaw"]> = human.field("jaw")?.value;
  const input: Omit<IAutoMovieModelProducts.ISkinPreparation, "identity"> = {
    construction, parameters: resolved.value.parameters, skeleton: rig.value,
    ...(jaw ? { jaw: humanJawRegistration(jaw) } : {}),
  };
  return { success: true, value: { ...input, identity: humanSkinIdentity(context, input) } };
}
