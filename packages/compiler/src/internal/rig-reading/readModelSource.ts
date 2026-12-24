import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRequest,
  IAutoMovieResult,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import type { IDeclarationKey } from "./IDeclarationKey";
import type { IModelSource } from "./IModelSource";
import type { IRigFinding } from "./IRigFinding";
import { relativeFinding } from "./relativeFinding";

/**
 * Read the products of a model that a rig is made of.
 *
 * Each is asked by itself, so an edit that leaves all of them equal, such as another
 * colour, reaches no rig. All failures are returned, one that several products share
 * once.
 */
export function readModelSource(
  context: IAutoMovieCompilerQueryContext,
  request: IAutoMovieCompilerRequest,
  key: IDeclarationKey<"model" | "supplied-model">,
): IAutoMovieStagingResult<IModelSource> {
  const { model } = request;
  const errors: Map<string, IRigFinding> = new Map();
  const joints = take(model.product(key, { type: "joints" }));
  // The first product fails wherever the model itself is refused, and so would all others.
  if (joints === null) return { success: false, value: null, errors: [...errors.values()] };
  const solids = take(model.product(key, { type: "solids" }));
  const affordances = take(model.product(key, { type: "affordances" }));
  const contacts = take(model.product(key, { type: "contacts" }));
  const entity = model.product(key, { type: "entity" });
  const restLinks = model.product(key, { type: "restLinks" });
  const masses = take(model.product(key, { type: "masses" }));
  const moments = take(model.product(key, { type: "moments" }));
  const unweighed = take(model.product(key, { type: "unweighed" }));
  const fixedParts = take(model.product(key, { type: "fixedParts" }));
  const features = take(model.product(key, { type: "features" }));
  const lines = take(model.product(key, { type: "lines" }));
  const beams = take(model.product(key, { type: "beams" }));
  const yields = take(model.product(key, { type: "yields" }));
  const drag = model.product(key, { type: "drag" });
  const outcome = model.product(key, { type: "outcome" });
  const restitution = model.product(key, { type: "restitution" });
  const substances = take(model.product(key, { type: "substances" }));
  const frictions = take(model.product(key, { type: "frictions" }));
  const statedRig = model.product(key, { type: "statedRig" });
  const gear = rolls() ? model.product(key, { type: "runningGear" }) : null;
  // `null` is an answer of these, so only their errors are taken here.
  take(entity);
  take(restLinks);
  take(drag);
  take(outcome);
  take(restitution);
  take(statedRig);
  if (gear !== null) take(gear);
  if (
    solids === null || affordances === null || contacts === null || masses === null || moments === null || unweighed === null ||
    fixedParts === null || features === null || lines === null || beams === null || yields === null || substances === null || frictions === null ||
    errors.size > 0
  )
    return { success: false, value: null, errors: [...errors.values()] };
  return {
    success: true,
    value: {
      id: key.id, joints, solids, affordances, contacts, masses, moments, unweighed, fixedParts, features, lines, beams, yields,
      substances, frictions,
      entity: entity.value, restLinks: restLinks.value, drag: drag.value, outcome: outcome.value,
      restitution: restitution.value, statedRig: statedRig.value, gear: gear === null ? null : gear.value,
    },
  };

  function take<Value>(result: IAutoMovieResult<Value, IAutoMovieCompilerFinding, null>): Value | null {
    if (result.success) return result.value;
    for (const error of result.errors) {
      const finding: IRigFinding = relativeFinding(error);
      errors.set(JSON.stringify([finding.kind, finding.segments, finding.value, finding.reason]), finding);
    }
    return null;
  }

  /** Whether the chosen variant declares wheels, belts or a hull. */
  function rolls(): boolean {
    if (key.target === "supplied-model")
      return context.member("supplied-model", key.id, key.scope)?.field("runningGear") !== undefined;
    const gear = context.member("model", key.id, key.scope)?.field("runningGear")?.value;
    if (gear === undefined) return false;
    if (gear.when === undefined) return true;
    const choices = take(model.product(key, { type: "provenance" }));
    return choices?.models[gear.when.axis] === gear.when.option;
  }
}
