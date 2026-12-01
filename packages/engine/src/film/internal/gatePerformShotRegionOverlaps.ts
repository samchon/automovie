import type {
  IAutoMovieActionSynthesizer,
  IAutoMovieEnginePerformShotGateContext,
} from "@automovie/interface";
import {
  AutoMovieBodyRegion,
  AutoMovieHumanoidBone,
  IAutoMovieActionCall,
} from "@automovie/interface";
import { AutoMovieEngineKinematics } from "../../kinematics/AutoMovieEngineKinematics";
import { AutoMovieEngineText } from "../../text/AutoMovieEngineText";
import { carriedContent } from "./carriedContent";
import type { ICarriedContent } from "./ICarriedContent";
import type { IGatePerformShotRegionOverlapsByActorEntryItem } from "./IGatePerformShotRegionOverlapsByActorEntryItem";
import type { IGatePerformShotRegionOverlapsListItem } from "./IGatePerformShotRegionOverlapsListItem";
import type { IGatePerformShotRegionOverlapsSortedItem } from "./IGatePerformShotRegionOverlapsSortedItem";
import { performShotActionSpan } from "./performShotActionSpan";
import { performShotActors } from "./performShotActors";

/**
 * Refuse two overlapping actions of one actor whose clips, after their region
 * masks, author the same channel.
 *
 * Region names are only mask policy: a `fullBody` gait that authors legs and
 * arms shares nothing with a head-only `lookAt`, but does collide with an arm
 * gesture. So each overlapping pair is compared by the content its
 * synthesized clip actually carries: the bones its region keeps, the root
 * when the actor has a single region or the action is `lowerBody` or
 * `fullBody`, and the expression for a `face` action. Two actions overlap
 * when one starts more than `1e-9` s before the other ends. A shared channel
 * is one `range` violation at the later action's `start`, listing `root`, the
 * shared bones in code-unit order, and `expression`.
 *
 * Synthesis only follows a clean input gate, so the check is skipped for
 * every actor once the collector holds a violation: a malformed request must
 * return its located violations rather than reach a throwing synthesizer.
 *
 * @param context The shot's staged tables and collector.
 * @param actions The performing action list; `frame` actions are ignored.
 * @param synthesize The shot's memoized synthesizer, shared with the compile.
 */
export function gatePerformShotRegionOverlaps(
  context: IAutoMovieEnginePerformShotGateContext,
  actions: readonly IAutoMovieActionCall[],
  synthesize: IAutoMovieActionSynthesizer,
): void {
  const duration: number = context.performance.duration;
  const byActor: Map<string, IGatePerformShotRegionOverlapsByActorEntryItem[]> =
    new Map();
  actions.forEach((action: IAutoMovieActionCall, index: number): void => {
    if (action.verb === "frame") return;
    for (const actor of performShotActors(action)) {
      const list: IGatePerformShotRegionOverlapsListItem[] =
        byActor.get(actor) ?? [];
      list.push({ action, index });
      byActor.set(actor, list);
    }
  });
  for (const [actor, list] of byActor) {
    if (context.out.items.length > 0) continue;
    const layered: boolean =
      new Set(
        list.map(
          (entry: { action: IAutoMovieActionCall }): AutoMovieBodyRegion =>
            AutoMovieEngineKinematics.actionRegion(entry.action),
        ),
      ).size > 1;
    const carried: Map<IAutoMovieActionCall, ICarriedContent> = new Map();
    function contentOf(action: IAutoMovieActionCall): ICarriedContent {
      const cached: ICarriedContent | undefined = carried.get(action);
      if (cached !== undefined) return cached;
      const content: ICarriedContent = carriedContent(
        synthesize(action, actor),
        AutoMovieEngineKinematics.actionRegion(action),
        layered,
      );
      carried.set(action, content);
      return content;
    }
    const sorted: IGatePerformShotRegionOverlapsSortedItem[] = [...list].sort(
      (
        a: { action: IAutoMovieActionCall },
        b: { action: IAutoMovieActionCall },
      ): number =>
        performShotActionSpan(a.action, duration)[0] -
        performShotActionSpan(b.action, duration)[0],
    );
    for (let i: number = 0; i + 1 < sorted.length; ++i) {
      const a: { action: IAutoMovieActionCall; index: number } = sorted[i]!;
      const [a0, a1]: [number, number] = performShotActionSpan(
        a.action,
        duration,
      );
      for (let j: number = i + 1; j < sorted.length; ++j) {
        const b: { action: IAutoMovieActionCall; index: number } = sorted[j]!;
        const [b0, b1]: [number, number] = performShotActionSpan(
          b.action,
          duration,
        );
        if (b0 >= a1 - 1e-9) break;
        const aContent: ICarriedContent = contentOf(a.action);
        const bContent: ICarriedContent = contentOf(b.action);
        const shared: string[] = [
          ...(aContent.root && bContent.root ? ["root"] : []),
          ...[...aContent.bones]
            .filter((bone: AutoMovieHumanoidBone): boolean =>
              bContent.bones.has(bone),
            )
            .sort(AutoMovieEngineText.compareCodeUnits),
          ...(aContent.expression && bContent.expression ? ["expression"] : []),
        ];
        if (shared.length > 0 && b1 > a0 + 1e-9)
          context.out.push(
            "range",
            `${context.base}[${b.index}].start`,
            `${actor} has overlapping ${AutoMovieEngineKinematics.actionRegion(a.action)} and ${AutoMovieEngineKinematics.actionRegion(b.action)} actions that both author ${shared.join(", ")} after region masking; move one action, shorten it, or author disjoint content`,
            b.action.start,
          );
      }
    }
  }
}
