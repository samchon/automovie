import type {
  IAutoMovieContactReceipt,
  IAutoMoviePhysicalHandoff,
} from "@automovie/interface";

import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import type { IAutoMovieEnginePhysicalSimulationCheckpointCapture } from "../../physics/IAutoMovieEnginePhysicalSimulationCheckpointCapture";
import { physicalContactKey } from "../physical-contact-targets/physicalContactKey";

/**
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
 * the open contact episodes, read; and the completed step.
 */
export function capturePhysicalSimulationCheckpoint(
  input: IAutoMovieEnginePhysicalSimulationCheckpointCapture,
): void {
  const { cache, world, bound, active, step } = input;
  cache.checkpoints[step] = world.takeSnapshot();
  cache.controllerCheckpoints[step] = {
    contactCount: cache.contacts.length,
    episodes: active.map(
      (
        value: IAutoMovieContactReceipt,
      ): {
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
      (receipt: IAutoMovieContactReceipt): [string, string] => [
        physicalContactKey(receipt),
        receipt.id,
      ],
    ),
    softened: bound.segments.flatMap(
      (
        segments: readonly AutoMovieEngineXpbdBody[],
        body: number,
      ): [string, number][] =>
        segments.flatMap(
          (
            { softened }: AutoMovieEngineXpbdBody,
            segment: number,
          ): [string, number][] =>
            softened === undefined
              ? []
              : [
                  [
                    `${bound.ids[body]!}/${bound.bones[body]![segment]!}`,
                    softened,
                  ],
                ],
        ),
    ),
    released: bound.ids.filter(
      (_: string, body: number): boolean => bound.released[body] === true,
    ),
    contactReleased: bound.contactReleaseOrder.map(
      (body): string => typeof body === "number" ? bound.ids[body]! : body,
    ),
    balanceTargets: structuredClone(byName(bound.ids, bound.planned.map((entry) => entry?.plan))),
    supportTargets: structuredClone(byName(bound.ids, bound.supportPlanned.map((entry) => entry?.plan))),
    contactTargets: structuredClone(byName(bound.ids, bound.contactTargets.map((entry) => entry?.plan))),
    handoffs: structuredClone(
      byName(
        bound.ids,
        bound.handoffs.map(
          (
            transitions,
            body,
          ): Record<string, IAutoMoviePhysicalHandoff> | undefined =>
            transitions && byName(bound.bones[body]!, transitions),
        ),
      ),
    ),
    spanPlayback: bound.ids.flatMap(
      (body, at): [body: string, started: boolean, handed: boolean][] => {
        const held = bound.spans?.[at];
        return held === undefined || held.input !== cache.recovery[body]?.span
          ? []
          : [[body, held.started === true, held.handed === true]];
      },
    ),
    ownershipCount: cache.ownership.length,
    settled: structuredClone(byName(bound.ids, bound.settled)),
    still: bound.ids.flatMap((id: string, body: number): [string, number][] =>
      bound.still[body]! > 0 ? [[id, bound.still[body]!]] : [],
    ),
  };
  cache.balanceCheckpoints[step] = structuredClone(cache.recovery);
}

/**
 * The values that are present, as the checkpoint's record by body id or bone.
 */
function byName<Value>(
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
