import type {
  IAutoMovieEnvironment,
  IAutoMovieEnvironmentEntry,
  IAutoMovieEnvironmentFinish,
} from "@automovie/interface";

import { detachModelData } from "../model-runtime/detachModelData";
import type { IEntryRecord } from "./IEntryRecord";
import type { IEnvironmentInput } from "./IEnvironmentInput";
import type { IEnvironmentState } from "./IEnvironmentState";
import { prepareLookBinding } from "./prepareLookBinding";
import type { readEnvironmentFinish } from "./readEnvironmentFinish";
import { recolorDrawing } from "./recolorDrawing";
import { visualFinishKey } from "./visualFinishKey";

/**
 * The record of an entry whose structure stands, with the present finish and looks of its models.
 *
 * It is the same record where neither changed. The answer is `undefined` where a row has no
 * counterpart in the new looks, and the entry is then laid out anew. `painted` receives
 * the drawings that were made for the answer.
 */
export function repaintEntryRecord(
  record: IEntryRecord,
  models: readonly IEnvironmentInput.IModel[],
  content: IAutoMovieEnvironmentEntry["content"],
  finish: ReturnType<typeof readEnvironmentFinish>,
  painted: Set<unknown>,
): IEntryRecord | undefined {
  type Model = IEnvironmentInput.IModel;
  type Drawing = IEnvironmentState["drawings"][number];
  type Placement = IAutoMovieEnvironment.IPlacement;
  const look = visualFinishKey(finish, record.finish);
  const recolored: boolean = look !== record.finish;
  const recast: boolean = models.length !== record.models.length ||
    models.some((model, i) => model.publication.key !== record.models[i]!.publication.key);
  if (!recolored && !recast) return record;
  const binding: prepareLookBinding.IBinding | null | undefined = recast
    ? prepareLookBinding(record.models, models) : undefined;
  if (binding === null) return undefined;
  const successors = new Map<Model, Model>();
  if (binding) for (const [i, model] of record.models.entries()) successors.set(model, binding.models[i]!);
  const draft: IEntryRecord.IPhase | undefined = paint(record.draft);
  const drawn: IEntryRecord.IPhase | undefined = draft && paint(record.content);
  if (!draft || !drawn) return undefined;
  for (const [i, row] of drawn.rows.drawings.entries())
    if (row !== record.content.rows.drawings[i]) painted.add(row);
  for (const [i, row] of draft.rows.drawings.entries())
    if (row !== record.draft.rows.drawings[i]) painted.add(row);
  return { key: record.key, finish: look, models: binding?.models ?? record.models, draft, content: drawn };

  function paint(phase: IEntryRecord.IPhase): IEntryRecord.IPhase | undefined {
    const { rows } = phase;
    let placements: Placement[] = rows.placements;
    let drawings: Drawing[] = rows.drawings;
    let props: IEnvironmentState["props"] = rows.props;
    let instances: IEnvironmentState["instances"] = rows.instances;
    let prototypes: IEntryRecord.IPhase["prototypes"] = phase.prototypes;
    let things: IEntryRecord.IPhase["things"] = phase.things;
    let actuators: IEntryRecord.IPhase["actuators"] = phase.actuators;
    if (binding) {
      const source: prepareLookBinding.ISource = {
        layout: { placements }, drawings, props, instances, instanceModels: [],
      };
      const bound: prepareLookBinding.ISource | null = binding.state(source);
      if (!bound) return undefined;
      placements = [...bound.layout.placements];
      ({ drawings, props, instances } = bound);
      prototypes = new Map((bound.instanceModels ?? []).map((row) => [row.key, row] as const));
      things = new Map();
      for (const [id, thing] of phase.things) {
        const model: Model | undefined = successors.get(thing.model);
        if (!model) return undefined;
        things.set(id, model === thing.model ? thing : { ...thing, model });
      }
      actuators = new Map();
      for (const [id, actuator] of phase.actuators) {
        const model: Model | undefined = successors.get(actuator.model);
        if (!model) return undefined;
        actuators.set(id, model === actuator.model ? actuator : { ...actuator, model });
      }
    }
    let terrain: IEnvironmentState["terrain"] = rows.terrain;
    if (recolored && finish) {
      const inherited: ReadonlySet<string> | undefined =
        content.type === "building" ? new Set(phase.finishes) : undefined;
      if (phase.built.length) {
        drawings = drawings.slice();
        for (const index of phase.built) drawings[index] = recolorDrawing(drawings[index]!, finish, inherited);
      }
      if (content.type === "terrain") terrain = terrain.map((row) =>
        ({ ...row, finish: detachModelData<IAutoMovieEnvironmentFinish>(finish) }));
    }
    return {
      ...phase, prototypes, things, actuators,
      rows: { ...rows, placements, drawings, props, instances, terrain },
    };
  }
}
