import {
  IAutoMovieConstraintViolation,
  IAutoMovieScriptNode,
  IAutoMovieShotStoryTime,
  IAutoMovieStorySyncPoint,
} from "@automovie/interface";
import type {
  IAutoMovieEvaluateStorySync,
  IAutoMovieStoryInterval,
  IAutoMovieStorySyncOutcome,
} from "@automovie/interface";
import type { IStorySyncEntry } from "./internal/IStorySyncEntry";
import { pinned } from "./internal/pinned";

/** Read story time, beats and script ancestry. */
export namespace AutoMovieEngineStory {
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
   * Map one shot-local time in seconds onto the production story clock,
   * originSeconds + localSeconds * rate, with an omitted rate meaning 1.
   *
   * The map is affine, so a shot that stretches or compresses time still lands
   * on the same clock as one that does not. Nothing is validated here: a
   * non-finite input, or an overflow, yields a non-finite story time.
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
   * Map a shot-local window onto the story-clock interval it occupies, in
   * seconds.
   *
   * The edit places a shot in the presentation; this places a stretch of the
   * same shot in the story, either the whole shot ({ from: 0, to: duration })
   * or an event window inside it. Two windows may overlap here while their
   * shots sit far apart in the cut, which is a relationship a cut list cannot
   * express.
   *
   * Both ends go through {@link AutoMovieEngineStory.autoMovieStoryTime}, so the
   * interval keeps the window's order exactly when the pin's rate is positive.
   * Nothing is validated here: a non-finite bound or pin yields a non-finite
   * end, and an inverted window yields an inverted interval, for the caller to
   * refuse.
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
   * Measure one cross-shot simultaneity claim on the production story clock.
   *
   * Each addressed event is taken at its realized shot-local time, mapped
   * through its own shot's pin by
   * {@link AutoMovieEngineStory.autoMovieStoryTime}, and the widest gap between
   * any two resulting story times is compared against the tolerance, inclusive.
   * Nothing here consults the edit: two shots cut minutes apart pass when their
   * pins put the events together, and two adjacent shots fail when their pins
   * do not.
   *
   * The verdict is refusable. An unpinned shot or a missing realization leaves
   * an operand unresolved, and the claim then fails with a summary naming the
   * first such operand and why, because a claim nobody can measure is not a
   * claim that holds. An empty event list fails too. Otherwise the summary
   * names the earliest and latest events, where a tie for latest names the
   * later-listed event so a simultaneous claim quotes two distinct events.
   * Every point is reported in declared order either way.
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
   * Stamp beat-scoped feedback onto the screenplay graph: every violation
   * produced while working `beatId` gains `node`, the id of the beat node that
   * claims it, so `scriptAncestors` can cascade it up the refinement chain.
   *
   * When the tree is absent or no beat node claims `beatId`, the result is a
   * shallow copy of the input list with no stamp. Otherwise each violation is
   * copied with `node` set, replacing any `node` it already carried. The input
   * list and its violations are never mutated.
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
   * The id of the beat-kind node that claims one flat
   * {@link IAutoMovieScript.beats} entry, or null when there is no tree or no
   * node claims it.
   *
   * This is the join `validateScriptTree` enforces one-to-one on a committed
   * tree, and the lookup a beat-scoped consumer such as `locateOnBeat` uses to
   * place its feedback on the screenplay graph. On a tree that has not passed
   * that validation, the first claiming node in tree order is returned.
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
   * The refinement chain above one screenplay node, nearest first and excluding
   * the node itself: `["scene-1", "act-1", "intent"]` for a beat under that
   * scene.
   *
   * Feedback located on a leaf walks this chain so a correction can target the
   * beat, the scene, the act or the intent; which level to fix is the agent's
   * call. The walker serves trees `validateScriptTree` has accepted, but throws
   * on an unknown `nodeId`, a parent reference that does not resolve, or a
   * parent cycle, naming the id at fault, because a chain that silently stopped
   * short would misdirect the correction round. When ids repeat, the last node
   * with an id is the one walked.
   *
   * @param tree Every node of the screenplay tree.
   * @param nodeId The node whose ancestors are wanted.
   * @returns Ancestor ids from the parent up to the root.
   */
  export function scriptAncestors(
    tree: readonly IAutoMovieScriptNode[],
    nodeId: string,
  ): string[] {
    const byId: Map<string, IAutoMovieScriptNode> = new Map(
      tree.map((node: IAutoMovieScriptNode): [string, IAutoMovieScriptNode] => [
        node.id,
        node,
      ]),
    );
    const start: IAutoMovieScriptNode | undefined = byId.get(nodeId);
    if (start === undefined)
      throw new Error(
        `scriptAncestors node "${nodeId}" is not in the screenplay tree`,
      );

    const chain: string[] = [];
    const visited: Set<string> = new Set([nodeId]);
    let parent: string | null = start.parent;
    while (parent !== null) {
      if (visited.has(parent))
        throw new Error(
          `scriptAncestors parent chain of "${nodeId}" is cyclic at "${parent}"`,
        );
      const node: IAutoMovieScriptNode | undefined = byId.get(parent);
      if (node === undefined)
        throw new Error(
          `scriptAncestors parent "${parent}" is not in the screenplay tree`,
        );
      visited.add(parent);
      chain.push(parent);
      parent = node.parent;
    }
    return chain;
  }
}
