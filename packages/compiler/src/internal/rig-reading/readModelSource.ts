import type {
  IAutoMovieCompilerFinding,
  IAutoMovieCompilerRequest,
  IAutoMovieResult,
  IAutoMovieStagingResult,
} from "@automovie/interface";
import type { AutoMovieKinematicsRigMaking } from "@automovie/kinematics";

import type { IDeclarationKey } from "./IDeclarationKey";
import { queryFindings } from "./queryFindings";
import { rigAnswer } from "./rigAnswer";

/**
 * Read the products of a model that a rig is made of.
 *
 * Each is asked by itself, so an edit that leaves all of them equal, such as another
 * colour, reaches no rig. A product with errors is used as far as it is given. One without
 * a value counts as empty, and the mass of a part as unknown. All findings are
 * returned beside the rest, one that several products share once. There is no value only where the
 * model itself has none.
 */
export function readModelSource(
  request: IAutoMovieCompilerRequest,
  key: IDeclarationKey<"model" | "supplied-model">,
): IAutoMovieStagingResult<
  AutoMovieKinematicsRigMaking.ISource,
  AutoMovieKinematicsRigMaking.ISource | null
> {
  const { model } = request;
  const asked: IAutoMovieResult<unknown, IAutoMovieCompilerFinding, unknown>[] = [];
  const joints = ask(model.product(key, { type: "joints" })).value;
  // Where the model itself has no value no product has one, so the first tells.
  if (joints === null)
    return { success: false, value: null, ...queryFindings(asked) };
  const fixedParts = take(model.product(key, { type: "fixedParts" }), []);
  const solids = take(model.product(key, { type: "solids" }), {});
  const affordances = take(model.product(key, { type: "affordances" }), []);
  const contacts = take(model.product(key, { type: "contacts" }), []);
  const entity = take(model.product(key, { type: "entity" }), null);
  const masses = take(model.product(key, { type: "masses" }), {});
  const moments = take(model.product(key, { type: "moments" }), {});
  const unweighed = ask(model.product(key, { type: "unweighed" })).value ?? [
    ...fixedParts,
    ...joints.flatMap((joint) => joint.parts),
  ];
  const fills = take(model.product(key, { type: "fills" }), []);
  const features = take(model.product(key, { type: "features" }), []);
  const lines = take(model.product(key, { type: "lines" }), []);
  const beams = take(model.product(key, { type: "beams" }), {});
  const yields = take(model.product(key, { type: "yields" }), {});
  const drag = take(model.product(key, { type: "drag" }), null);
  const outcome = take(model.product(key, { type: "outcome" }), null);
  const restitution = take(model.product(key, { type: "restitution" }), null);
  const substances = take(model.product(key, { type: "substances" }), {});
  const frictions = take(model.product(key, { type: "frictions" }), {});
  const statedRig = take(model.product(key, { type: "statedRig" }), null);
  const source: AutoMovieKinematicsRigMaking.ISource = {
    id: key.id,
    joints,
    solids,
    affordances,
    contacts,
    masses,
    moments,
    unweighed,
    fills,
    fixedParts,
    features,
    lines,
    beams,
    yields,
    substances,
    frictions,
    entity,
    drag,
    outcome,
    restitution,
    statedRig,
  };
  const { errors, warnings } = queryFindings(asked);
  return rigAnswer(source, errors, warnings);

  function ask<Value>(
    result: IAutoMovieResult<Value, IAutoMovieCompilerFinding, Value | null>,
  ): IAutoMovieResult<Value, IAutoMovieCompilerFinding, Value | null> {
    asked.push(result);
    return result;
  }

  function take<Value>(
    result: IAutoMovieResult<Value, IAutoMovieCompilerFinding, Value | null>,
    empty: NoInfer<Value>,
  ): Value {
    return ask(result).value ?? empty;
  }
}
