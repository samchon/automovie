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
  readAppearance?: (parameters: IAutoMovieCompilerQueryContext.IProjection<IAutoMovieHumanInput["parameters"]>) => void,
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
  const chord = skin.field("chord")?.value;
  const grid: IAutoMovieHumanConstructionInput["grid"] = skin.field("grid")?.value;
  const chords: IAutoMovieHumanConstructionInput["chords"] = skin.field("chords")?.value;
  const eyeGrid: IAutoMovieHumanConstructionInput["eyeGrid"] = skin.field("eyeGrid")?.value;
  const mouth: IAutoMovieHumanConstructionInput["mouth"] = skin.field("mouth")?.value;
  const construction: IAutoMovieModelProducts.ISkinPreparation["construction"] = {
    ...(chord === undefined ? {} : { chord }),
    piecesChord: skin.field("piecesChord")!.value,
    detail: skin.field("detail")!.value,
    construction: skin.field("construction")?.value ?? "conic",
    ...(grid ? { grid } : {}),
    ...(chords ? { chords } : {}),
    ...(eyeGrid ? { eyeGrid } : {}),
    ...(mouth ? { mouth } : {}),
  };
  return prepareHumanSurface(context, human, construction, calibration, skeleton, readAppearance);
}
