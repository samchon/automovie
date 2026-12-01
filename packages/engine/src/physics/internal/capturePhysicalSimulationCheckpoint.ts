import type {
  IAutoMovieContactReceipt,
  IAutoMovieEntry,
} from "@automovie/interface";

import type { IAutoMovieEnginePhysicalSimulationCheckpointCapture } from "../IAutoMovieEnginePhysicalSimulationCheckpointCapture";

/*
 * Keep, after one completed fixed step, everything a later edit resumes from
 * (`restorePhysicalSimulationCheckpoint` reads it back): the native world's
 * snapshot, the controller's contact and target state and the balance
 * controller's recovery state, each under the step in the cache.
 *
 * The contact ledger itself is not copied: the controller record keeps its
 * length and, for each episode still open, its metadata and the count of its
 * samples so far, so samples the episode gains later never reach a resumed run.
 * Plans, handoffs and recovery state are cloned, so later steps cannot change
 * them; the lists are copied into new arrays.
 * Parameter input: The run's cache, written; its world and binding after the step;
 * the open contact episodes by pair key and the softened tracking's end
 * seconds by body/bone key, both read; and the completed step.
 */
export function capturePhysicalSimulationCheckpoint(
  input: IAutoMovieEnginePhysicalSimulationCheckpointCapture,
): void {
  const { cache, world, bound, active, softened, step } = input;
  put(cache.checkpoints, step, world.takeSnapshot());
  put(cache.controllerCheckpoints, step, {
    contactCount: cache.contacts.length,
    episodes: active.map(
      ({
        value,
      }: IAutoMovieEntry<string, IAutoMovieContactReceipt>): {
        receipt: Omit<IAutoMovieContactReceipt, "samples">;
        sampleCount: number;
      } => {
        const { samples, ...receipt }: IAutoMovieContactReceipt = value;
        return {
          receipt: structuredClone(receipt),
          sampleCount: samples!.length,
        };
      },
    ),
    active: active.map(
      ({
        key,
        value,
      }: IAutoMovieEntry<string, IAutoMovieContactReceipt>): [
        string,
        string,
      ] => [key, value.id],
    ),
    softened: softened.map(
      ({ key, value }: IAutoMovieEntry<string, number>): [string, number] => [
        key,
        value,
      ],
    ),
    released: bound.ids.filter(
      (_: string, body: number): boolean => bound.released[body] === true,
    ),
    contactReleased: [...bound.contactReleased],
    balanceTargets: structuredClone(byBody(bound.ids, bound.planned)),
    supportTargets: structuredClone(byBody(bound.ids, bound.supportPlanned)),
    contactTargets: structuredClone(byBody(bound.ids, bound.contactTargets)),
    handoffs: structuredClone(byBody(bound.ids, bound.handoffs)),
    ownershipCount: cache.ownership.length,
    settled: structuredClone(byBody(bound.ids, bound.settled)),
    still: bound.ids.flatMap((id: string, body: number): [string, number][] =>
      bound.still[body]! > 0 ? [[id, bound.still[body]!]] : [],
    ),
  });
  put(cache.balanceCheckpoints, step, structuredClone(cache.recovery));
}

/*
 * The values that are present, as the checkpoint's record by body id.
 */
function byBody<Value>(
  ids: readonly string[],
  values: readonly (Value | undefined)[],
): Record<string, Value> {
  return Object.fromEntries(
    ids.flatMap((id: string, body: number): [string, Value][] => {
      const value: Value | undefined = values[body];
      return value === undefined ? [] : [[id, value]];
    }),
  );
}

/*
 * Write one step's record, in place of an earlier one of that step.
 */
function put<Value>(
  list: IAutoMovieEntry<number, Value>[],
  step: number,
  value: Value,
): void {
  const at: number = list.findIndex((entry) => entry.key === step);
  list.splice(at < 0 ? list.length : at, 1, { key: step, value });
}
