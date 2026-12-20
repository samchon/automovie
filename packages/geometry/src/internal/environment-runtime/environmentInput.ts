import type {
  AutoMovieEnvironmentFindingKind, IAutoMovieCompilerFinding, IAutoMovieCompilerModel, IAutoMovieCompilerOwner,
  IAutoMovieCompilerQueryContext, IAutoMovieCompilerRequest, IAutoMovieCompilerSelection,
  IAutoMovieEnvironmentModelSource, IAutoMovieResult,
} from "@automovie/interface";

import { deriveSeed } from "../counter-random/deriveSeed";
import { familyFinding } from "../family/familyFinding";
import { ENVIRONMENT_MODEL } from "../model-runtime/ENVIRONMENT_MODEL";
import { environmentPose } from "./environmentPose";
import type { IEnvironmentInput } from "./IEnvironmentInput";

export function environmentInput(
  request: IAutoMovieCompilerRequest, selection: IAutoMovieCompilerSelection<"environment">,
): IAutoMovieResult<IEnvironmentInput, IAutoMovieCompilerFinding<AutoMovieEnvironmentFindingKind | "stale">, IEnvironmentInput | null> {
  type Reference = IAutoMovieCompilerQueryContext.IData<IAutoMovieEnvironmentModelSource>;
  type Binding = IAutoMovieCompilerModel & {
    [ENVIRONMENT_MODEL]: (selection: IAutoMovieCompilerModel.ISource, seed?: number) => ReturnType<IAutoMovieCompilerModel["compile"]>;
  };
  const scope: readonly IAutoMovieCompilerOwner[] = selection.scope ?? [];
  const root = request.run<IEnvironmentInput["source"], "reference">({ selection }, (context) => {
    const node = context.member("environment", selection.id, scope);
    if (!node) return { success: false, value: null, errors: [familyFinding("environment.source", "reference",
      [], selection.id, "Missing environment.", "Select an environment in this scope.")] };
    return { success: true, value: { type: "environment", id: node.id, entries: node.field("entries")!.value,
      lightSets: node.field("lightSets")?.value, seed: node.field("seed")?.value, frame: node.field("frame")?.value } };
  });
  if (!root.success) return root;
  const source = root.value;
  const models: Map<string, IEnvironmentInput.IModel> = new Map();
  // Draws are occurrence-specific. Unseeded entries may share a resolved
  // model, but each opening and actuator still owns its pose below.
  const shared = source.seed === undefined && source.entries.length > 1
    ? new Map<string, IEnvironmentInput.IModel>() : undefined;
  const unavailable: string[] = [];
  const requested = new Set<string>();
  const errors: IAutoMovieCompilerFinding<AutoMovieEnvironmentFindingKind | "stale">[] = [];
  for (const entry of source.entries) {
    const before = errors.length;
    const body = entry.content;
    const referenceKey = (ref: Reference): string => JSON.stringify([entry.id, ref.type === "reference" ? ref.target : ref.type,
      ref.id, ref.type === "reference" ? ref.scope ?? null : "inline"]);
    const refs: Reference[] = [];
    switch (body.type) {
      case "light":
      case "mass":
      case "passage": break;
      case "object": refs.push(body.model); break;
      case "building":
        for (const level of body.levels) for (const opening of level.openings ?? [])
          if (opening.fill.type === "model") refs.push(opening.fill.model);
        break;
      case "terrain":
        for (const row of body.plantings ?? []) for (const species of row.species) refs.push(species.model);
        break;
      case "furnishing":
        for (const piece of body.pieces ?? []) refs.push(piece.model);
        for (const row of body.rows ?? []) for (const piece of row.pieces) refs.push(piece.model);
        break;
      case "lift":
        refs.push(body.car.model, body.doors.model);
        if (body.call) refs.push(body.call.model);
        break;
      case "ride": for (const car of body.cars) refs.push(car.model); break;
    }
    const owners = [...scope, { type: "environment", id: source.id }, { type: entry.type, id: entry.id }];
    for (const ref of refs) {
      const target = ref.type === "reference" ? ref.target : ref.type;
      const key: string = referenceKey(ref);
      if (requested.has(key)) continue;
      requested.add(key);
      const address = request.run<readonly IAutoMovieCompilerOwner[], "reference">({ selection }, (context) => {
        const chain = ref.type === "reference" && ref.scope ? ref.scope : owners;
        for (let n: number = chain.length; n >= 0; --n) {
          const path = chain.slice(0, n);
          if (context.member(target, ref.id, path)) return { success: true, value: path };
          if (ref.type !== "reference" || ref.scope) break;
        }
        return { success: false, value: null, errors: [familyFinding("environment.model", "reference",
          ["entries", entry.id, "content"], ref.id, "Missing placed model.", "Select a model in lexical scope.")] };
      });
      if (!address.success) {
        errors.push(...address.errors);
        continue;
      }
      const seed: number | undefined = source.seed === undefined ? undefined :
        Number.parseInt(deriveSeed(String(source.seed), source.id, entry.id, ref.id).slice(0, 13), 16);
      const model = request.model;
      if (!bound(model)) throw new Error("Missing installed model service");
      const identity = shared ? JSON.stringify([target, ref.id, address.value, body.type === "terrain"]) : "";
      let base = shared?.get(identity);
      if (!base) {
        const publication = model[ENVIRONMENT_MODEL]({ target, id: ref.id, scope: address.value }, seed);
        if (!publication.success) {
          for (const e of publication.errors) errors.push({ ...e, kind: "dependency", causes: [e] });
          continue;
        }
        const scene = model.product(publication.value, { type: "scene" });
        const fixed = model.product(publication.value, { type: "fixedParts" });
        const joints = body.type === "terrain" ? { success: true as const, value: [] }
          : model.product(publication.value, { type: "joints" });
        const solids = model.product(publication.value, { type: "solids" });
        if (!scene.success || !fixed.success || !joints.success || !solids.success) {
          for (const result of [scene, fixed, joints, solids])
            if (!result.success) for (const e of result.errors) errors.push({ ...e, kind: "dependency", causes: [e] });
          continue;
        }
        base = { publication: publication.value, scene: scene.value, fixed: fixed.value,
          joints: joints.value, solids: solids.value };
        shared?.set(identity, base);
      }
      if (body.type !== "building" && body.type !== "lift") {
        models.set(key, base);
        continue;
      }
      const poses = new Map<string, IEnvironmentInput.IModel>();
      const drives = new Map<string, Record<string, readonly number[]>>();
      if (body.type === "building") {
        for (const level of body.levels) for (const opening of level.openings ?? []) {
          const fill = opening.fill;
          if (fill.type !== "model" || referenceKey(fill.model) !== key || !fill.values) continue;
          drives.set(level.id + "/" + opening.id, Object.fromEntries(Object.entries(fill.values).map(([k,v]) => [k, [v]])));
        }
      } else if (body.type === "lift") {
        for (const [part, actuator] of [["cab", body.car], ["doors", body.doors]] as const) {
          if (referenceKey(actuator.model) !== key || !actuator.joints?.length) continue;
          const values: Record<string, readonly number[]> = {};
          for (const joint of base.joints) {
            if (!actuator.joints.includes(joint.id)) continue;
            const range = joint.axes[0]?.range;
            if (range) values[joint.id] = [Math.abs(range[0]) > Math.abs(range[1]) ? range[0] : range[1]];
          }
          drives.set(part, values);
        }
      }
      if (drives.size) {
        const reader = model.prepare(base.publication, { tables: ["pose"], sites: [] });
        if (!reader.success) {
          for (const e of reader.errors) errors.push({ ...e, kind: "dependency", causes: [e] });
        } else for (const [name, state] of drives) {
          const result = reader.value.read({ type: "pose", state });
          if (!result.success) {
            for (const e of result.errors) errors.push({ ...e, kind: "dependency", causes: [e] });
          } else poses.set(name, environmentPose(base, result.value));
        }
      }
      models.set(key, poses.size ? { ...base, poses } : base);
    }
    if (before !== errors.length) unavailable.push(entry.id);
  }
  return errors.length ? { success: false, value: { source, scope, models, unavailable }, errors }
    : { success: true, value: { source, scope, models } };

  function bound(model: IAutoMovieCompilerModel): model is Binding {
    return ENVIRONMENT_MODEL in model;
  }
}
