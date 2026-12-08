import type {
  IAutoMovieAffordance,
  IAutoMovieFlameCue,
  IAutoMovieViolationAppendSink,
} from "@automovie/interface";

import type { FlameEmitterModel } from "./FlameEmitterModel";

/**
 * Check a cue's node and emitter: a staged node, and with the registry a
 * registered model carrying the emitter as a fixed affordance.
 */
export function appendFlamePlace(
  cue: IAutoMovieFlameCue,
  path: string,
  staged: ReadonlyMap<string, string>,
  models: ReadonlyMap<string, FlameEmitterModel> | undefined,
  collector: IAutoMovieViolationAppendSink,
): void {
  const modelId: string | undefined = staged.get(cue.node);
  if (modelId === undefined) {
    collector.push(
      "type",
      `${path}.node`,
      "must name a staged prop node",
      cue.node,
    );
    return;
  }
  if (models === undefined) return;
  const model: FlameEmitterModel | undefined = models.get(modelId);
  const emitter: IAutoMovieAffordance | undefined = model?.affordances?.find(
    (entry: IAutoMovieAffordance): boolean => entry.id === cue.emitter,
  );
  if (model === undefined)
    collector.push(
      "type",
      `${path}.node`,
      "must name a prop with a registered model",
      cue.node,
    );
  else if (emitter === undefined || emitter.rides !== undefined)
    collector.push(
      "type",
      `${path}.emitter`,
      "must name a fixed affordance of the prop model",
      cue.emitter,
    );
}
