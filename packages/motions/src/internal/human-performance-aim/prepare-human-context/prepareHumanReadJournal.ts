import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanPerformerReader,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { same } from "../../arm-trajectory/clearance/human-arm-seed/same";
import type { IPlacedHumanPerformerReader } from "../../human-performance-reading/IPlacedHumanPerformerReader";
import { preparePlacedHumanBoneDemand } from "../../human-performance-reading/preparePlacedHumanBoneDemand";
import { isHumanMotionAbort } from "../../human-refusal-diagnostics/isHumanMotionAbort";
import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";
import { HUMAN_READ_JOURNAL_LIMIT } from "./HUMAN_READ_JOURNAL_LIMIT";
import type { IHumanReadJournal } from "./IHumanReadJournal";

/**
 * Journal the live reads of one placed preparation for its settlement: each
 * read of another performer's bones, root and posture and each prop frame,
 * with the value it gave.
 *
 * Settlement prepares an action again because the film it read may have
 * changed since its placement. When every live input of the preparation went
 * through the journal, the same reads made again on the settled film, each
 * giving the value it gave bit for bit (`same`) and no finding, show the
 * preparation would see the inputs it saw, so its outcome stands: the deep
 * verification of a memoized query (Salsa, `salsa-rs/salsa`, Apache-2.0 or
 * MIT). Any other live read, a read that refused, more reads than
 * `HUMAN_READ_JOURNAL_LIMIT` and a check that refuses or reports leave the
 * action to be prepared again. The performer's body and dominance are its own
 * data, not reads of the film.
 *
 * The check releases the journal after its first run, so a placed action
 * keeps the read values only until its settlement.
 * Parameter self: The performance, whose findings a check leaves as it found
 * them.
 * Parameter performer: The reader of a performer, reporting to a notice.
 * Parameter prop: The reader of a prop.
 * Returns: The journal.
 */
export function prepareHumanReadJournal(
  self: Pick<IHumanPerformanceState, "diagnostics">,
  performer: (
    subject: string,
    notice?: (finding: IAutoMovieMotionError) => void,
  ) => IPlacedHumanPerformerReader,
  prop: (subject: string) => IAutoMovieMotionHumanPropReader,
): IHumanReadJournal {
  interface IDemand {
    requested: readonly AutoMovieHumanoidBone[] | undefined;
    bind: ReturnType<typeof preparePlacedHumanBoneDemand>;
  }
  /** The readers a check reads again through, one of each per subject. */
  interface ISource {
    performer: (subject: string) => IPlacedHumanPerformerReader;
    bones: (
      subject: string,
      demand: IDemand,
    ) => (t: number) => IAutoMovieResolvedBones;
    prop: (subject: string) => IAutoMovieMotionHumanPropReader;
  }
  /** One journaled read: how to make it again, and what it gave. */
  interface IRead {
    again: (source: ISource) => unknown;
    value: unknown;
  }
  let reads: IRead[] | undefined = [];
  // A subject has one rig throughout placement and settlement. Snapshot each
  // ordered request before the caller can reuse its array. Omission asks for
  // the whole rig, whereas an empty array asks for no bones.
  const demands: Map<string, Map<string | undefined, IDemand>> = new Map();
  let count: number = 0;
  function forgo(): void {
    reads = undefined;
    demands.clear();
  }
  function keep<Value>(
    again: (source: ISource) => unknown,
    read: () => Value,
  ): Value {
    let value: Value;
    try {
      value = read();
    } catch (error: unknown) {
      forgo();
      throw error;
    }
    if (reads !== undefined)
      if (reads.length < HUMAN_READ_JOURNAL_LIMIT) reads.push({ again, value });
      else forgo();
    return value;
  }
  function opaque(
    read: (...args: never[]) => unknown,
  ): (
    ...args: never[]
  ) => unknown {
    return (...args: never[]): unknown => {
      forgo();
      return read(...args);
    };
  }
  function seal(source: object): Record<PropertyKey, unknown> {
    const sealed: Record<PropertyKey, unknown> = {};
    for (const key of Reflect.ownKeys(source)) {
      const value: unknown = (source as Record<PropertyKey, unknown>)[key];
      sealed[key] = typeof value === "function"
        ? opaque(value as (...args: never[]) => unknown)
        : typeof key === "symbol" && typeof value === "object" && value !== null
          ? seal(value)
          : value;
    }
    return sealed;
  }
  return {
    performer: (
      subject: string,
      reader: IPlacedHumanPerformerReader,
    ): IAutoMovieMotionHumanPerformerReader => ({
      ...reader,
      prepareBones: (
        requested?: readonly AutoMovieHumanoidBone[],
      ): ((t: number) => IAutoMovieResolvedBones) => {
        if (reads === undefined) {
          // A changed display invalidates the sampled values alone. A retry
          // can still bind the original rig paths to its own display.
          const prior: IDemand | undefined = demands.get(subject)?.get(requested?.join(","));
          return prior === undefined
            ? reader.prepareBones(requested)
            : reader.prepareBones(prior.requested, prior.bind);
        }
        let byName: Map<string | undefined, IDemand> | undefined = demands.get(subject);
        if (byName === undefined) demands.set(subject, (byName = new Map()));
        const key: string | undefined = requested?.join(",");
        let demand: IDemand | undefined = byName.get(key);
        if (demand === undefined) {
          if (count === HUMAN_READ_JOURNAL_LIMIT) {
            forgo();
            return reader.prepareBones(requested);
          }
          const names: readonly AutoMovieHumanoidBone[] | undefined = requested?.slice();
          demand = { requested: names, bind: preparePlacedHumanBoneDemand(reader.body, names) };
          byName.set(key, demand);
          ++count;
        }
        const fixed: IDemand = demand;
        const bones: (t: number) => IAutoMovieResolvedBones =
          reader.prepareBones(fixed.requested, fixed.bind);
        return (t: number): IAutoMovieResolvedBones =>
          keep((source: ISource): unknown => source.bones(subject, fixed)(t), (): IAutoMovieResolvedBones => bones(t));
      },
      root: (t: number): IAutoMovieMotionHumanActionContext.IRoot =>
        keep((source: ISource): unknown => source.performer(subject).root(t), (): IAutoMovieMotionHumanActionContext.IRoot => reader.root(t)),
      ...(reader.posture === undefined
        ? {}
        : {
            posture: (t: number): IAutoMovieMotionHumanPosture =>
              keep((source: ISource): unknown => source.performer(subject).posture!(t), (): IAutoMovieMotionHumanPosture => reader.posture!(t)),
          }),
    }),
    prop: <Reader extends IAutoMovieMotionHumanPropReader>(
      subject: string,
      reader: Reader,
    ): Reader => ({
      ...(seal(reader) as unknown as Reader),
      frame: (t: number): IAutoMovieRigidTransform =>
        keep((source: ISource): unknown => source.prop(subject).frame(t), (): IAutoMovieRigidTransform => reader.frame(t)),
    }),
    forgo,
    recheck: (): (() => boolean) | undefined => {
      let journal: readonly IRead[] | undefined = reads;
      reads = undefined;
      if (journal === undefined) return undefined;
      return (): boolean => {
        const kept: readonly IRead[] | undefined = journal;
        journal = undefined;
        if (kept === undefined) return false;
        let heard: boolean = false;
        function notice(): void {
          heard = true;
        }
        const performers: Map<string, IPlacedHumanPerformerReader> = new Map();
        const bones: Map<IDemand, (t: number) => IAutoMovieResolvedBones> = new Map();
        const props: Map<string, IAutoMovieMotionHumanPropReader> = new Map();
        const source: ISource = {
          performer: (subject: string): IPlacedHumanPerformerReader => {
            let reader: IPlacedHumanPerformerReader | undefined = performers.get(subject);
            if (reader === undefined)
              performers.set(subject, (reader = performer(subject, notice)));
            return reader;
          },
          bones: (
            subject: string,
            demand: IDemand,
          ): ((t: number) => IAutoMovieResolvedBones) => {
            let read: ((t: number) => IAutoMovieResolvedBones) | undefined = bones.get(demand);
            if (read === undefined)
              bones.set(demand, (read = source.performer(subject).prepareBones(demand.requested, demand.bind)));
            return read;
          },
          prop: (subject: string): IAutoMovieMotionHumanPropReader => {
            let reader: IAutoMovieMotionHumanPropReader | undefined = props.get(subject);
            if (reader === undefined)
              props.set(subject, (reader = prop(subject)));
            return reader;
          },
        };
        const findings: IAutoMovieMotionError[] | undefined = self.diagnostics;
        const before: number = findings?.length ?? 0;
        try {
          for (const { again, value } of kept)
            if (!same(again(source), value)) return false;
          if (heard || (findings?.length ?? 0) !== before) return false;
          demands.clear();
          return true;
        } catch (error: unknown) {
          if (!isHumanMotionAbort(error)) throw error;
          return false;
        } finally {
          // A refusal the check met is the settlement's own to report, in
          // the order its preparation meets it.
          if (findings !== undefined && findings.length > before)
            findings.length = before;
        }
      };
    },
  };
}
