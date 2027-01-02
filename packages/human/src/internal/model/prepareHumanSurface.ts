import type {
  IAutoMovieCompilerContentKey,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieHumanInput,
  IAutoMovieHumanSharedSkeleton,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMovieResult,
} from "@automovie/interface";

import { admitFigureBranches } from "../figure-rig/admitFigureBranches";
import { admitSkinConstruction } from "./admitSkinConstruction";
import { humanBindPaths } from "./humanBindPaths";
import { humanHumanoid } from "./humanHumanoid";
import { humanResult } from "./humanResult";
import { humanRigObservations } from "./humanRigObservations";
import { humanSkinIdentity } from "./humanSkinIdentity";
import type { installHumanParameters } from "./installHumanParameters";

/** Resolve a Human against the same bind and shape for inspection and dressing. */
export function prepareHumanSurface(
  context: IAutoMovieCompilerQueryContext,
  human: IAutoMovieCompilerQueryContext.IMember<IAutoMovieHumanInput>,
  construction: IAutoMovieModelProducts.ISkinPreparation["construction"],
  calibration: ReturnType<typeof installHumanParameters>,
  skeleton: (
    context: IAutoMovieCompilerQueryContext,
    key: IAutoMovieCompilerContentKey<readonly IAutoMovieHumanInput.IObservation[]>,
  ) => IAutoMovieResult<IAutoMovieHumanSharedSkeleton, IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>, null>,
  readAppearance?: (
    parameters: IAutoMovieCompilerQueryContext.IProjection<IAutoMovieHumanInput["parameters"]>,
  ) => void,
  path: readonly string[] = [],
  needIdentity: boolean = true,
): IAutoMovieResult<IAutoMovieModelProducts.ISkinPreparation, IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>, null> {
  const producer: string = "human.skinPreparation";
  const resolved = calibration.admit(context, human);
  if (!resolved.success && !human.child("parameters")) return resolved;
  const rest = calibration.stations(context, human, "T");
  const original = calibration.stations(context, human, "bind");
  const warnings = [
    ...resolved.warnings ?? [],
    ...rest.warnings ?? [],
    ...original.warnings ?? [],
  ];
  if (!rest.success || !original.success) return {
    success: false, value: null,
    ...(warnings.length && { warnings }),
    errors: [...(!resolved.success ? resolved.errors : []), ...(!rest.success ? rest.errors : []),
      ...(!original.success ? original.errors : [])],
  };
  const rig = human.child("bones") || human.child("observations")?.child(0)
    ? skeleton(context, {
        input: humanRigObservations(rest.value, "T"),
      })
    : undefined;
  const native: IAutoMovieHumanInput.IObservation[] = humanRigObservations(
    original.value,
    "bind",
  );
  const bind: ReturnType<typeof humanBindPaths> | undefined = native.length
    ? humanBindPaths(native)
    : undefined;
  const errors: IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[] = [];
  if (rig?.warnings) warnings.push(...rig.warnings);
  if (bind && !bind.success) {
    const failure: ReturnType<typeof humanResult<never>> = humanResult<never>(
      producer,
      bind,
    );
    if (!failure.success) errors.push(...failure.errors);
  }
  if (!resolved.success) errors.push(...resolved.errors);
  if (rig && !rig.success) errors.push(...rig.errors);
  errors.push(...admitSkinConstruction(construction));
  if ((rig && !rig.success) || !resolved.success || errors.length)
    return { success: false, value: null, errors, ...(warnings.length && { warnings }) };
  let parameters = resolved.value;
  let registration: Pick<IAutoMovieModelProducts.ISkinPreparation, "skeleton" | "bind">;
  if (rig)
    registration =
      { skeleton: rig.value, ...(bind?.success ? { bind: bind.value } : {}) };
  else {
    const generated = calibration.generate(context, resolved.value);
    if (generated.warnings) warnings.push(...generated.warnings);
    if (!generated.success)
      return { ...generated, ...(warnings.length && { warnings }) };
    // Keep the detached construction on the same resolved calipers as its
    // generated stations. A measured rig still requires its own observations.
    parameters =
      { ...parameters, body: { ...parameters.body, anatomy: generated.value.measures } };
    registration =
      { skeleton: generated.value.skeleton, bind: generated.value.bind };
  }
  readAppearance?.(human.child("parameters")!);
  const branches = human.field("branches")?.value;
  const parts = branches?.length
    ? admitFigureBranches(
        branches,
        new Set(
          humanHumanoid(registration.skeleton).bones.map(({ bone }) => bone),
        ),
        producer,
        path,
      )
    : undefined;
  if (parts?.warnings) warnings.push(...parts.warnings);
  const input: Omit<IAutoMovieModelProducts.ISkinPreparation, "identity"> = {
    construction,
    parameters,
    ...registration,
    ...(parts?.value.length && { branches: parts.value }),
  };
  return {
    success: true,
    value: { ...input, identity: needIdentity ? humanSkinIdentity(context, input) : "" },
    ...(warnings.length ? { warnings } : {}),
  };
}
