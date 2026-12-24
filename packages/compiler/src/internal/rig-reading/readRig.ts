import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRequest,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IDeclarationKey } from "./IDeclarationKey";
import type { IMadeRig } from "./IMadeRig";
import type { IRigFinding } from "./IRigFinding";
import { admitMade } from "./admitMade";
import { dressingRig } from "./dressingRig";
import { environmentRig } from "./environmentRig";
import { isKeyOf } from "./isKeyOf";
import { modelRig } from "./modelRig";
import { readDeclaredRig } from "./readDeclaredRig";
import { readModelSource } from "./readModelSource";
import { relativeFinding } from "./relativeFinding";
import { rigFinding } from "./rigFinding";

/** Make the rig of one declaration and admit it. */
export function readRig(
  context: IAutoMovieCompilerQueryContext,
  key: IDeclarationKey,
): IAutoMovieStagingResult<IMadeRig> {
  if (context.member(key.target, key.id, key.scope) === undefined)
    return refuse(rigFinding({
      kind: "reference",
      segments: [],
      value: key.id,
      expected: `A declaration of the type ${key.target}`,
      reason: `No ${key.target} "${key.id}" is declared here.`,
      fix: "Name a declaration of this module, or declare this one.",
      feasible: { kind: "alternatives", values: context.index(key.target, key.scope).map((member) => member.id) },
    }));
  const made: IAutoMovieStagingResult<IMadeRig> = make();
  if (!made.success) return made;
  const admitted = admitMade(made.value);
  const warnings: readonly IRigFinding[] = [...(made.warnings ?? []), ...(admitted.warnings ?? [])];
  return admitted.success
    ? { success: true, value: made.value, warnings }
    : { success: false, value: null, errors: admitted.errors, warnings };

  function make(): IAutoMovieStagingResult<IMadeRig> {
    if (isKeyOf(key, "rig")) return { success: true, value: readDeclaredRig(context.member("rig", key.id, key.scope)!) };
    if (!isKeyOf(key, "model") && !isKeyOf(key, "supplied-model") && !isKeyOf(key, "environment") &&
        !isKeyOf(key, "human") && !isKeyOf(key, "skin") && !isKeyOf(key, "dressing"))
      return refuse(rigFinding({
        kind: "unsupported",
        segments: [],
        value: key.target,
        expected: "A model, a supplied model, a figure, its skin, a dressing, an environment or a rig",
        reason: key.target === "garment"
          ? `The garment "${key.id}" is cut and sewn for a wearer, so it has no shape by itself.`
          : `The ${key.target} "${key.id}" gives no rig.`,
        fix: key.target === "garment"
          ? "Name the dressing that wears it."
          : "Name a declaration that has a rig, or state the rig itself.",
      }));
    const { request } = context;
    if (request === undefined)
      return refuse(rigFinding({
        kind: "unsupported",
        segments: [],
        value: key.target,
        expected: "A request of a session",
        reason: `A ${key.target} is read through the queries of its own family, and this request has none.`,
        fix: "Ask within a session.",
      }));
    if (isKeyOf(key, "human") || isKeyOf(key, "skin")) return readFigure(request, key);
    if (isKeyOf(key, "environment")) return readEnvironment(request, key);
    if (isKeyOf(key, "dressing")) {
      const layers = request.model.product(key, { type: "layers" });
      return layers.success
        ? dressingRig(key.id, layers.value)
        : { success: false, value: null, errors: layers.errors.map(relativeFinding) };
    }
    const source = readModelSource(context, request, key);
    return source.success ? modelRig(source.value) : source;
  }
}

/** Hand on the rig that the package of the figure makes. A skin has the rig of its wearer. */
function readFigure(
  request: IAutoMovieCompilerRequest,
  key: IDeclarationKey<"human"> | IDeclarationKey<"skin">,
): IAutoMovieStagingResult<IMadeRig> {
  const rig = request.model.product(key, { type: "rig" });
  return rig.success
    ? { success: true, value: { ...rig.value, id: key.id }, warnings: (rig.warnings ?? []).map(relativeFinding) }
    : { success: false, value: null, errors: rig.errors.map(relativeFinding) };
}

function readEnvironment(
  request: IAutoMovieCompilerRequest,
  key: IDeclarationKey<"environment">,
): IAutoMovieStagingResult<IMadeRig> {
  const world = request.environment.collisionWorld(key);
  if (!world.success) return { success: false, value: null, errors: world.errors.map(relativeFinding) };
  const anchors = request.environment.anchors(key);
  if (!anchors.success) return { success: false, value: null, errors: anchors.errors.map(relativeFinding) };
  return { success: true, value: environmentRig(key.id, world.value, anchors.value) };
}

function refuse(finding: IRigFinding): IAutoMovieStagingResult<IMadeRig> {
  return { success: false, value: null, errors: [finding] };
}
