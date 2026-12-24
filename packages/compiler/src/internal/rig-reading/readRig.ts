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
import { errorsOf } from "./errorsOf";
import { garmentRig } from "./garmentRig";
import { isKeyOf } from "./isKeyOf";
import { modelRig } from "./modelRig";
import { queryErrors } from "./queryErrors";
import { readDeclaredRig } from "./readDeclaredRig";
import { readModelSource } from "./readModelSource";
import { relativeFinding } from "./relativeFinding";
import { rigAnswer } from "./rigAnswer";
import { rigFinding } from "./rigFinding";

/**
 * Make the rig of one declaration and admit it.
 *
 * A rig with a fault is handed on with all its findings. There is none only where the
 * declaration gives no body.
 */
export function readRig(
  context: IAutoMovieCompilerQueryContext,
  key: IDeclarationKey,
): IAutoMovieStagingResult<IMadeRig, IMadeRig | null> {
  if (context.member(key.target, key.id, key.scope) === undefined)
    return refuse(rigFinding({
      kind: "reference",
      segments: [],
      value: key.id,
      expected: `A declaration of the type ${key.target}`,
      reason: `No ${key.target} "${key.id}" is declared here.`,
      fix: "Name a declaration of this module, or declare this one.",
      feasible: { kind: "alternatives", values: context.index(key.target, key.scope).map((
        member,
      ) => member.id) },
    }));
  const made: IAutoMovieStagingResult<IMadeRig, IMadeRig | null> = make();
  if (made.value === null) return made;
  const admitted = admitMade(made.value);
  return rigAnswer(
    made.value,
    [...errorsOf(made), ...errorsOf(admitted)],
    [...(made.warnings ?? []), ...(admitted.warnings ?? [])],
  );

  function make(): IAutoMovieStagingResult<IMadeRig, IMadeRig | null> {
    if (isKeyOf(key, "rig"))
      return { success: true, value: readDeclaredRig(context.member("rig", key.id, key.scope)!) };
    if (!isKeyOf(key, "model") && !isKeyOf(key, "supplied-model") && !isKeyOf(key, "environment") &&
        !isKeyOf(key, "human") && !isKeyOf(key, "skin") && !isKeyOf(key, "dressing") && !isKeyOf(key, "garment"))
      return refuse(rigFinding({
        kind: "unsupported",
        segments: [],
        value: key.target,
        expected: "A model, a supplied model, a figure, its skin, a dressing, a garment, an environment or a rig",
        reason: `The ${key.target} "${key.id}" gives no rig.`,
        fix: "Name a declaration that has a rig, or state the rig itself.",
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
    if (isKeyOf(key, "human") || isKeyOf(key, "skin"))
      return readFigure(request, key);
    if (isKeyOf(key, "environment")) return readEnvironment(request, key);
    if (isKeyOf(key, "dressing")) {
      const layers = request.model.product(key, { type: "layers" });
      const errors: readonly IRigFinding[] = queryErrors([layers]);
      if (layers.value === null) return { success: false, value: null, errors };
      const rig = dressingRig(key.id, layers.value);
      return rigAnswer(
        rig.value,
        [...errors, ...errorsOf(rig)],
        rig.warnings ?? [],
      );
    }
    if (isKeyOf(key, "garment")) {
      const cut = request.model.product(key, { type: "cut" });
      const errors: readonly IRigFinding[] = queryErrors([cut]);
      if (cut.value === null) return { success: false, value: null, errors };
      const rig = garmentRig(key.id, cut.value);
      return rigAnswer<IMadeRig | null>(rig.value, [...errors, ...errorsOf(rig)], rig.warnings ?? []) as IAutoMovieStagingResult<IMadeRig, IMadeRig | null>;
    }
    const source = readModelSource(request, key);
    if (source.value === null)
      return { success: false, value: null, errors: errorsOf(source) };
    const rig = modelRig(source.value);
    return rigAnswer(
      rig.value,
      [...errorsOf(source), ...errorsOf(rig)],
      rig.warnings ?? [],
    );
  }
}

/** Hand on the rig that the package of the figure makes. A skin has the rig of its wearer. */
function readFigure(
  request: IAutoMovieCompilerRequest,
  key: IDeclarationKey<"human"> | IDeclarationKey<"skin">,
): IAutoMovieStagingResult<IMadeRig, IMadeRig | null> {
  const rig = request.model.product(key, { type: "rig" });
  const errors: readonly IRigFinding[] = queryErrors([rig]);
  const warnings: readonly IRigFinding[] = (rig.warnings ?? []).map(
    relativeFinding,
  );
  if (rig.value === null)
    return { success: false, value: null, errors, warnings };
  return rigAnswer({ ...rig.value, id: key.id }, errors, warnings);
}

/** Make the rig of an environment. What cannot be read of it is not met. */
function readEnvironment(
  request: IAutoMovieCompilerRequest,
  key: IDeclarationKey<"environment">,
): IAutoMovieStagingResult<IMadeRig, IMadeRig> {
  const world = request.environment.collisionWorld(key);
  const anchors = request.environment.anchors(key);
  return rigAnswer(
    environmentRig(
      key.id,
      world.value ?? { key: "", anchored: [], movable: [] },
      anchors.value ?? [],
    ),
    queryErrors([world, anchors]),
    [],
  );
}

function refuse(finding: IRigFinding): IAutoMovieStagingResult<IMadeRig> {
  return { success: false, value: null, errors: [finding] };
}
