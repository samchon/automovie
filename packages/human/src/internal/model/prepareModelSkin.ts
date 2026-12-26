import type {
  IAutoMovieCompilerContentKey,
  IAutoMovieCompilerModel,
  IAutoMovieCompilerOwner,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieHumanConstructionInput,
  IAutoMovieHumanInput,
  IAutoMovieHumanSharedSkeleton,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMovieResult,
} from "@automovie/interface";

import { HUMAN_SKIN_ACCURACY } from "../skin-rig/HUMAN_SKIN_ACCURACY";
import { humanFinding } from "./humanFinding";
import type { installHumanParameters } from "./installHumanParameters";
import { prepareHumanSurface } from "./prepareHumanSurface";
import { readHumanScope } from "./readHumanScope";

/** Resolve the neutral form before transferring it to a preparation child. */
export function prepareModelSkin(
  context: IAutoMovieCompilerQueryContext,
  source: IAutoMovieCompilerModel.IProduct[0],
  calibration: ReturnType<typeof installHumanParameters>,
  skeleton: (
    context: IAutoMovieCompilerQueryContext,
    key: IAutoMovieCompilerContentKey<readonly IAutoMovieHumanInput.IObservation[]>,
  ) => IAutoMovieResult<IAutoMovieHumanSharedSkeleton, IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>, null>,
  readAppearance?: (
    parameters: IAutoMovieCompilerQueryContext.IProjection<IAutoMovieHumanInput["parameters"]>,
  ) => void,
  path: readonly string[] = [],
): IAutoMovieResult<IAutoMovieModelProducts.ISkinPreparation, IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>, null> {
  const producer: string = "human.skinPreparation";
  const scope: readonly IAutoMovieCompilerOwner[] = typeof source !== "string" && "target" in source
    ? (source.scope ?? [])
    : [];
  const skin: IAutoMovieCompilerQueryContext.IMember<IAutoMovieHumanConstructionInput> | undefined =
    typeof source !== "string" && "id" in source
      ? context.member("skin", source.id, scope)
      : undefined;
  const subject: IAutoMovieCompilerQueryContext.IProjection<IAutoMovieHumanConstructionInput["human"]> | undefined =
    skin?.child("human");
  const id: string | undefined = subject?.child("id")?.value;
  if (!skin || !subject || !id) return {
    success: false, value: null,
    errors: [humanFinding(producer, "reference", [], "a registered skin", "Unknown skin declaration.")],
  };
  const local: readonly IAutoMovieCompilerOwner[] = [
    ...scope,
    { type: "skin", id: skin.id },
  ];
  const human: IAutoMovieCompilerQueryContext.IMember<IAutoMovieHumanInput> | undefined = readHumanScope(
    local,
    subject.child("type")?.value === "reference"
      ? subject.child("scope")?.value
      : local,
    (owners: readonly IAutoMovieCompilerOwner[]) =>
      context.member("human", id, owners),
  );
  if (!human) return {
    success: false, value: null,
    errors: [humanFinding(producer, "reference", ["human"], "a registered Human", "Unknown wearer.", id)],
  };
  const construction: IAutoMovieModelProducts.ISkinPreparation["construction"] = {
    accuracy: skin.field("accuracy")?.value ?? HUMAN_SKIN_ACCURACY,
    detail: skin.field("detail")!.value,
  };
  return prepareHumanSurface(
    context,
    human,
    construction,
    calibration,
    skeleton,
    readAppearance,
    [...path, "human"],
  );
}
