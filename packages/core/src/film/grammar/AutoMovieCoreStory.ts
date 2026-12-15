import {
  IAutoMovieConstraintViolation,
  IAutoMovieScriptNode,
  IAutoMovieShotStoryTime,
  IAutoMovieStorySyncPoint,
  type IAutoMovieEvaluateStorySync,
  type IAutoMovieStoryInterval,
  type IAutoMovieStorySyncOutcome,
} from "@automovie/interface";

import type { IStorySyncEntry } from "../../internal/story-sync/IStorySyncEntry";
import { lastScriptNode } from "../../internal/story-sync/lastScriptNode";
import { pinned } from "../../internal/story-sync/pinned";

/** Read story time, beats and script ancestry. */
export namespace AutoMovieCoreStory {
  /**
   * Assemble a node's baked world frame from one already sampled object-channel
   * map.
   *
   * Translation and rotation must both have started; otherwise null leaves
   * placement authority with the caller. Admitted complete channel values are a
   * premise. Components are copied into new records, except the borrowed
   * read-only unit scale when no scale track writes. This helper does not
   * choose authority or sample time.
   */

  /**
   * Map shot-local seconds to the pinned story clock.
   *
   * The default rate is `1`. A nonfinite input or overflow remains nonfinite.
   *
   * @param pin The shot's story-clock origin and optional playback rate.
   * @param localSeconds Shot-local time in seconds.
   * @returns Story-clock time in seconds.
   */
  export function autoMovieStoryTime(
    pin: IAutoMovieShotStoryTime,
    localSeconds: number,
  ): number {
    return pin.originSeconds + localSeconds * (pin.rate ?? 1);
  }

  /**
   * Map both shot-local bounds to the pinned story clock.
   *
   * A positive rate preserves bound order. The caller validates the bounds and pin.
   *
   * @param pin The shot's story-clock origin and optional playback rate.
   * @param window Shot-local seconds to map onto the story clock.
   * @returns The resulting story-clock interval.
   */
  export function autoMovieStoryInterval(
    pin: IAutoMovieShotStoryTime,
    window: IAutoMovieStoryInterval.IWindow,
  ): IAutoMovieStoryInterval.IResult {
    return {
      from: autoMovieStoryTime(pin, window.from),
      to: autoMovieStoryTime(pin, window.to),
    };
  }

  /**
   * Measure event simultaneity on the pinned story clock.
   *
   * The tolerance includes equality. Missing events or pins and an empty event list fail. Points follow declaration order. A latest-time tie selects the later declaration.
   */
  export function evaluateAutoMovieStorySync(
    props: IAutoMovieEvaluateStorySync.IProps,
  ): IAutoMovieStorySyncOutcome {
    const entries: IStorySyncEntry[] = props.events.map(
      (entry: { shot: string; event: string }): IStorySyncEntry => {
        const realized: number | null = props.realized(entry.shot, entry.event);
        const localSeconds: number | null = realized === null ? null : realized;
        const pin: IAutoMovieShotStoryTime | null = props.pin(entry.shot);
        const storySeconds: number | null =
          localSeconds === null || pin === null
            ? null
            : pinned(pin, localSeconds);
        return {
          point: {
            shot: entry.shot,
            event: entry.event,
            localSeconds,
            storySeconds,
          },
          reason:
            storySeconds !== null
              ? null
              : localSeconds === null
                ? "that shot has no compiled realization for it"
                : pin === null
                  ? "that shot is not pinned to the production story clock"
                  : "its pinned story time overflows binary64",
        };
      },
    );
    const points: IAutoMovieStorySyncPoint[] = entries.map(
      (entry: IStorySyncEntry): IAutoMovieStorySyncPoint => entry.point,
    );
    const unresolved: IStorySyncEntry | undefined = entries.find(
      (entry: IStorySyncEntry): boolean => entry.reason !== null,
    );
    if (unresolved !== undefined)
      return {
        points,
        spreadSeconds: null,
        toleranceSeconds: props.toleranceSeconds,
        passed: false,
        summary: `event "${unresolved.point.event}" of shot "${unresolved.point.shot}" has no story time: ${unresolved.reason}.`,
      };
    const first: IAutoMovieStorySyncPoint | undefined = points[0];
    if (first === undefined)
      return {
        points,
        spreadSeconds: null,
        toleranceSeconds: props.toleranceSeconds,
        passed: false,
        summary:
          "no event was addressed, so there is no moment to compare on the story clock.",
      };
    // Every point has a story time here: an unresolved one returned above.
    let earliest: IAutoMovieStorySyncPoint = first;
    let latest: IAutoMovieStorySyncPoint = first;
    for (const point of points) {
      if (point.storySeconds! < earliest.storySeconds!) earliest = point;
      if (point.storySeconds! >= latest.storySeconds!) latest = point;
    }
    const spreadSeconds: number = latest.storySeconds! - earliest.storySeconds!;
    const passed: boolean = spreadSeconds <= props.toleranceSeconds;
    return {
      points,
      spreadSeconds,
      toleranceSeconds: props.toleranceSeconds,
      passed,
      summary: `event "${earliest.event}" of shot "${earliest.shot}" at story ${earliest.storySeconds}s and event "${latest.event}" of shot "${latest.shot}" at story ${latest.storySeconds}s are ${spreadSeconds}s apart, ${
        passed ? "within" : "beyond"
      } the ${props.toleranceSeconds}s tolerance.`,
    };
  }

  /**
   * Stamp feedback with the screenplay node that claims the beat.
   *
   * An unclaimed beat returns a shallow copy of the list. A claimed beat copies each violation and replaces its previous node stamp.
   *
   * @param violations Feedback produced while working the beat.
   * @param tree The script's refinement tree, or nothing when it has none.
   * @param beatId Flat script beat id the feedback belongs to.
   * @returns A new list of the same length and order.
   */
  export function locateOnBeat(
    violations: readonly IAutoMovieConstraintViolation[],
    tree: readonly IAutoMovieScriptNode[] | null | undefined,
    beatId: string,
  ): IAutoMovieConstraintViolation[] {
    const node: string | null = beatNodeOf(tree, beatId);
    if (node === null) return [...violations];
    return violations.map(
      (
        violation: IAutoMovieConstraintViolation,
      ): IAutoMovieConstraintViolation => ({ ...violation, node }),
    );
  }

  /**
   * Find the first screenplay node claiming a flat beat.
   *
   * Returns `null` for an absent tree or unclaimed beat. Committed trees enforce unique claims.
   */
  export function beatNodeOf(
    tree: readonly IAutoMovieScriptNode[] | null | undefined,
    beatId: string,
  ): string | null {
    if (tree === null || tree === undefined) return null;
    for (const node of tree)
      if (node.kind === "beat" && node.payload.beat === beatId) return node.id;
    return null;
  }

  /**
   * Read the screenplay ancestor chain, nearest first.
   *
   * An unknown node, missing parent, or cycle throws. If IDs repeat, the last declaration wins.
   *
   * @param tree Every node of the screenplay tree.
   * @param nodeId The node whose ancestors are wanted.
   * @returns Ancestor ids from the parent up to the root.
   */
  export function scriptAncestors(
    tree: readonly IAutoMovieScriptNode[],
    nodeId: string,
  ): string[] {
    const start: IAutoMovieScriptNode | undefined = lastScriptNode(
      tree,
      nodeId,
    );
    if (start === undefined)
      throw new Error(
        `scriptAncestors node "${nodeId}" is not in the screenplay tree`,
      );

    const chain: string[] = [];
    const visited: string[] = [nodeId];
    let parent: string | null = start.parent;
    while (parent !== null) {
      if (visited.includes(parent))
        throw new Error(
          `scriptAncestors parent chain of "${nodeId}" is cyclic at "${parent}"`,
        );
      const node: IAutoMovieScriptNode | undefined = lastScriptNode(
        tree,
        parent,
      );
      if (node === undefined)
        throw new Error(
          `scriptAncestors parent "${parent}" is not in the screenplay tree`,
        );
      visited.push(parent);
      chain.push(parent);
      parent = node.parent;
    }
    return chain;
  }
}
