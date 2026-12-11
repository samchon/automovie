import { AutoMovieEngineScheduleCut } from "@automovie/engine";
import type { IAutoMovieConstraintError, IAutoMovieIntent, IAutoMovieMotionError, IAutoMovieResult } from "@automovie/interface";
import type { AutoMovieMotionHumanPerformance } from "@automovie/motions";

import type { IPlaygroundComposition } from "../structures/IPlaygroundComposition";
import { PlaygroundConstraintRefusal } from "./PlaygroundConstraintRefusal";

/**
 * The objects of a composition that wait on its actions' instants
 * (`IPlaygroundComposition.Seconds`): a vehicle departing once its occupants
 * are in, a door closing after them.
 *
 * Such an object holds at its start, and its joint keys at those instants are
 * not yet met, until the actions it waits on are placed. Every read of it
 * before an instant sees it stationary, so a composition with those instants
 * left unplaced places the waited-on actions as they will play; their instants
 * are read from that composition (`placed`) and the composition is built again
 * with them. The order is explicit: an object waiting on an action's instant
 * resolves after that action is placed, and an action that itself waits, by its
 * `sync` or its `until`, on such an object's cue tracks (`<subject>:trajectory`,
 * `<subject>:gaits`) is left out of the first composition (`held`); one the
 * object waits on, or one placed before it in its performer's chain, is a cycle
 * and is refused (`check`).
 */
export namespace playgroundObjectInstants {
  /**
   * The subjects of the objects that wait on an action's instant.
   *
   * @param composition The composition.
   * @returns Their subjects; empty when none waits.
   */
  export function waiting(composition: IPlaygroundComposition): Set<string> {
    return new Set(
      (composition.objects ?? [])
        .filter(
          (object: IPlaygroundComposition.IObject): boolean =>
            instants(object).length !== 0,
        )
        .map(
          (object: IPlaygroundComposition.IObject): string => object.subject,
        ),
    );
  }

  interface IWaitingCheck {
    blocked: ReadonlySet<string>;
    errors: readonly IAutoMovieConstraintError[];
  }

  /**
   * Refuse a composition whose waiting object waits on an action that is placed
   * only after that object: the action, or one before it in its performer's
   * chain, syncs to or is cut on the object's own cue tracks.
   *
   * @param composition The composition.
   * @param waits The waiting objects' subjects (`waiting`).
   * @returns Each unplaced or cyclic dependency and the objects it blocks.
   */
  export function check(
    composition: IPlaygroundComposition,
    waits: ReadonlySet<string>,
  ): IWaitingCheck {
    const errors: IAutoMovieConstraintError[] = [];
    const blocked: Set<string> = new Set();
    for (const object of composition.objects ?? []) {
      if (!waits.has(object.subject)) continue;
      for (const instant of instants(object)) {
        const found: IFound | undefined = anchored(composition, instant.of);
        if (found === undefined) {
          blocked.add(object.subject);
          errors.push(PlaygroundConstraintRefusal.finding(
            object.subject, "object.cue", instant,
            `The object ${object.subject} waits on ${instant.of}.${instant.event}, and the composition places no action anchored ${instant.of}`,
            "Choose an anchor already placed by a performer.",
            "temporal",
          ));
          continue;
        }
        const before: IPlaygroundComposition.IAction[] =
          found.performer.actions.slice(0, found.index + 1);
        const cycle: IPlaygroundComposition.IAction | undefined = before
          .flatMap(flatten)
          .find((action: IPlaygroundComposition.IAction): boolean =>
            waitsOn(action, waits).some(
              (subject: string): boolean => subject === object.subject,
            ),
          );
        if (cycle !== undefined) {
          blocked.add(object.subject);
          errors.push(PlaygroundConstraintRefusal.finding(
            object.subject, "object.cue", instant,
            `The object ${object.subject} waits on ${instant.of}.${instant.event}, which is placed after ${found.performer.subject}'s ${cycle.anchor ?? cycle.name}, and that waits on ${object.subject}'s own cue tracks`,
            "Break the cycle by starting the object at an independent cue.",
            "temporal",
          ));
        }
      }
    }
    return { blocked, errors };
  }

  /** Keep the playable chain prefix before the first unavailable object cue. */
  export function prefix(
    composition: IPlaygroundComposition,
    waits: ReadonlySet<string>,
  ): IPlaygroundComposition {
    return {
      ...composition,
      performers: composition.performers.map((performer) => {
        const first = performer.actions.findIndex((action) =>
          flatten(action).some((part) => waitsOn(part, waits).length > 0),
        );
        return first < 0 ? performer : { ...performer, actions: performer.actions.slice(0, first) };
      }),
    };
  }

  /**
   * The composition the waited-on actions are placed in: every action that
   * syncs to or is cut on a waiting object's cue tracks stated without that
   * timing, those tracks not being published while the object holds. A chain
   * that places a waited-on action ends with the last action anything placed
   * there needs: the actions the objects wait on and every action a kept action
   * syncs to or is cut on, each with the chain before it. An action is placed
   * from the actions before it in its chain and the instants it is timed to, so
   * the actions after are left unplanned; a chain that places none of them is
   * kept whole.
   *
   * @param composition The composition.
   * @param waits The waiting objects' subjects (`waiting`).
   * @returns The composition with that timing and the chains' unread ends left
   *   out.
   */
  export function held(
    composition: IPlaygroundComposition,
    waits: ReadonlySet<string>,
  ): IPlaygroundComposition {
    function strip(
      action: IPlaygroundComposition.IAction,
    ): IPlaygroundComposition.IAction {
      const tracks: string[] = waitsOn(action, waits);
      const { until, sync, over, ...rest } = action;
      return {
        ...rest,
        ...(until === undefined || tracks.length !== 0 ? {} : { until }),
        ...(sync === undefined || tracks.length !== 0 ? {} : { sync }),
        ...(over === undefined ? {} : { over: over.map(strip) }),
      };
    }
    // The last action each chain keeps, by performer: grown from the
    // waited-on actions over the anchors the kept actions are timed to,
    // until no kept action names an anchor past its chain's end.
    const last: Map<IPlaygroundComposition.IPerformer, number> = new Map();
    function need(anchor: string): boolean {
      const found: IFound | undefined = anchored(composition, anchor);
      if (
        found === undefined ||
        (last.get(found.performer) ?? -1) >= found.index
      )
        return false;
      last.set(found.performer, found.index);
      return true;
    }
    for (const object of composition.objects ?? [])
      if (waits.has(object.subject))
        for (const instant of instants(object)) need(instant.of);
    for (let grown: boolean = true; grown; ) {
      grown = false;
      for (const performer of composition.performers)
        for (const action of kept(performer).flatMap(flatten))
          for (const anchor of timedTo(action)) grown = need(anchor) || grown;
    }
    function kept(
      performer: IPlaygroundComposition.IPerformer,
    ): IPlaygroundComposition.IAction[] {
      const index: number | undefined = last.get(performer);
      return index === undefined
        ? performer.actions
        : performer.actions.slice(0, index + 1);
    }
    return {
      ...composition,
      performers: composition.performers.map(
        (
          performer: IPlaygroundComposition.IPerformer,
        ): IPlaygroundComposition.IPerformer => ({
          ...performer,
          actions: kept(performer).map(strip),
        }),
      ),
    };
  }

  /**
   * Place each waiting object's instants on the held performance clock.
   *
   * Each key waits for the latest of its authored instants. Unplaced keys
   * keep their references so that the waiting motion stays at its entry.
   */
  export function placed(
    composition: IPlaygroundComposition,
    performance: AutoMovieMotionHumanPerformance,
    waiting: ReadonlySet<string>,
  ): IAutoMovieResult<IPlaygroundComposition, IAutoMovieMotionError> {
    const times = new Map<IPlaygroundComposition.IInstant, number>();
    const errors: IAutoMovieMotionError[] = [];
    const warnings: IAutoMovieMotionError[] = [];
    const objects: IPlaygroundComposition.IObject[] = composition.objects ?? [];
    const pending: ReadonlySet<IPlaygroundComposition.IInstant> = new Set(
      objects.filter((object) => waiting.has(object.subject)).flatMap(instants),
    );
    for (const instant of pending) {
      const found = performance.time(instant);
      if (found.success) times.set(instant, found.value);
      else errors.push(...found.errors);
      warnings.push(...(found.warnings ?? []));
    }
    const findings = warnings.length === 0 ? {} : { warnings };
    function second(at: IPlaygroundComposition.Seconds): IPlaygroundComposition.Seconds {
      if (typeof at === "number") return at;
      let latest: number = -Infinity;
      for (const instant of at) {
        const time: number | undefined = times.get(instant);
        if (time === undefined) return at;
        latest = Math.max(latest, time);
      }
      return latest;
    }
    const value: IPlaygroundComposition = {
      ...composition,
      objects: objects.map(
        (
          object: IPlaygroundComposition.IObject,
        ): IPlaygroundComposition.IObject =>
          !waiting.has(object.subject)
            ? object
            : {
                ...object,
                ...(object.trajectory === undefined
                  ? {}
                  : {
                      trajectory: {
                        ...object.trajectory,
                        ...(object.trajectory.at === undefined
                          ? {}
                          : { at: second(object.trajectory.at) }),
                      },
                    }),
                ...(object.joints === undefined
                  ? {}
                  : {
                      joints: Object.fromEntries(
                        Object.entries(object.joints).map(
                          ([id, keys]) => [
                            id,
                            keys.map(
                              (
                                key: IPlaygroundComposition.IJointKey,
                              ): IPlaygroundComposition.IJointKey => ({
                                ...key,
                                seconds: second(key.seconds),
                              }),
                            ),
                          ],
                        ),
                      ),
                    }),
              },
      ),
    };
    return errors.length === 0
      ? { success: true, value, ...findings }
      : { success: false, value, errors, ...findings };
  }

  /*
   * Every action instant an object's trajectory or joint keys wait on.
   */
  function instants(
    object: IPlaygroundComposition.IObject,
  ): IPlaygroundComposition.IInstant[] {
    const at: IPlaygroundComposition.Seconds | undefined = object.trajectory?.at;
    return [
      ...(at === undefined || typeof at === "number" ? [] : at),
      ...Object.values(object.joints ?? {}).flatMap(
        (
          keys: readonly IPlaygroundComposition.IJointKey[],
        ): IPlaygroundComposition.IInstant[] =>
          keys.flatMap(
            (
              key: IPlaygroundComposition.IJointKey,
            ): readonly IPlaygroundComposition.IInstant[] =>
              typeof key.seconds === "number" ? [] : key.seconds,
          ),
      ),
    ];
  }

  /*
   * The waiting objects whose cue tracks an action syncs to or is cut on.
   */
  function waitsOn(
    action: IPlaygroundComposition.IAction,
    waits: ReadonlySet<string>,
  ): string[] {
    const tracks: string[] = timedTo(action);
    return [...waits].filter((subject: string): boolean =>
      tracks.some((track: string): boolean => track.startsWith(`${subject}:`)),
    );
  }

  /*
   * The anchors and cue tracks an action syncs to or is cut on.
   */
  function timedTo(action: IPlaygroundComposition.IAction): string[] {
    const cut: IAutoMovieIntent.IUntil | undefined =
      action.until === undefined
        ? undefined
        : AutoMovieEngineScheduleCut.normalize(action.until);
    return [
      ...(typeof action.sync?.of === "string" ? [action.sync.of] : []),
      ...(cut?.type === "anchor-event" ? [cut.of] : []),
    ];
  }

  /*
   * An action and the actions performed over it, in order.
   */
  function flatten(
    action: IPlaygroundComposition.IAction,
  ): IPlaygroundComposition.IAction[] {
    return [action, ...(action.over ?? []).flatMap(flatten)];
  }

  /*
   * The performer and chain index of the action anchored so.
   */
  function anchored(
    composition: IPlaygroundComposition,
    anchor: string,
  ): IFound | undefined {
    for (const performer of composition.performers) {
      const index: number = performer.actions.findIndex(
        (action: IPlaygroundComposition.IAction): boolean =>
          flatten(action).some(
            (part: IPlaygroundComposition.IAction): boolean =>
              part.anchor === anchor,
          ),
      );
      if (index >= 0) return { performer, index };
    }
    return undefined;
  }

  /*
   * Where an anchored action stands.
   */
  interface IFound {
    /*
     * Its performer.
     */
    performer: IPlaygroundComposition.IPerformer;

    /*
     * Its index in the performer's chain.
     */
    index: number;
  }
}
