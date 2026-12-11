import type {
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSharedCarry,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { findHumanProp } from "../../action-placement/index";
import { refuseHumanSharedCarry } from "../../assisted-transitions/refuseHumanSharedCarry";
import { refuseHumanMissing } from "../../human-performance-reading/refuseHumanMissing";
import { recordHumanRefusal } from "../../human-refusal-diagnostics/recordHumanRefusal";
import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";
import { prepareCopySharedFrame } from "./prepareCopySharedFrame";

/** Index independent paths before the placed actions read them. */
export function indexSharedCarry(
  input: IAutoMovieMotionHumanPerformance.IInput,
  self: Pick<IHumanPerformanceState, "props" | "index" | "diagnostics">,
): void {
  const cast: readonly string[] = input.performers.map(
    ({ subject }) => subject,
  );
  const carried: Set<IAutoMovieMotionHumanPerformanceState.IPropState> = new Set();
  for (const episode of input.sharedCarry ?? []) {
    try {
      index(episode);
    } catch (error) {
      if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
      recordHumanRefusal(self, error, episode.start, findHumanProp(self, episode.prop)?.prop.frame.position);
    }
  }
  for (const { prop, sharedCarry: episodes } of carried) {
    episodes.sort((a, b): number => a.start - b.start);
    let accepted: number = 0;
    for (const episode of episodes) {
      const previous: IAutoMovieMotionHumanSharedCarry.IPreparedEpisode | undefined = episodes[accepted - 1];
      if (previous === undefined || previous.end < episode.start) {
        episodes[accepted++] = episode;
        continue;
      }
      try {
        refuseHumanSharedCarry(episode, "place nonoverlapping episodes on separate intervals");
      } catch (error) {
        if (!(error instanceof AutoMovieMotionHumanRefusal)) throw error;
        recordHumanRefusal(self, error, episode.start, prop.frame.position);
      }
    }
    episodes.length = accepted;
  }

  function index(episode: IAutoMovieMotionHumanSharedCarry.IPreparedEpisode): void {
    const state: IAutoMovieMotionHumanPerformanceState.IPropState | undefined =
      findHumanProp(self, episode.prop);
    const axis: string = `sharedCarry.${episode.prop}`;
    if (state === undefined)
      throw refuseHumanMissing("prop", episode.prop, self.props.map(({ prop }) => prop.subject), axis);
    for (const role of episode.roles)
      if (!cast.includes(role.subject)) throw refuseHumanMissing("performer", role.subject, cast, axis);
    const clock: number[] = [
      episode.start, episode.settled, episode.end,
      ...episode.roles.flatMap(({ start, end }): number[] => [start, end]),
    ];
    if (!clock.every(Number.isFinite))
      throw new AutoMovieMotionHumanRefusal({
        structural: true,
        kind: "parameter",
        axis,
        value: clock,
        reason: "shared carry needs finite film seconds for the episode and each role",
        fix: "give finite grip, settle and release seconds",
      });
    const prop: IAutoMovieMotionHumanProp = state.prop;
    if (
      prop.fixed ||
      prop.motion !== undefined ||
      prop.soft !== undefined
    )
      refuseHumanSharedCarry(
        episode,
        "name a movable rigid prop with no independent motion callback",
      );
    const [first, second] = episode.roles;
    if (
      first.subject === second.subject ||
      first.handle === second.handle ||
      first.anchor === second.anchor ||
      episode.roles.some(
        (role) =>
          !prop.affordances?.some(
            (site) => site.id === role.handle && site.kind === "handle",
          ),
      )
    )
      refuseHumanSharedCarry(
        episode,
        "name two performers, different handles and separate played anchors",
      );
    if (
      episode.start < 0 ||
      episode.start !== Math.min(first.start, second.start) ||
      episode.end !== Math.max(first.end, second.end) ||
      episode.roles.some(
        (role) => role.start > episode.settled || role.end < episode.settled,
      ) ||
      Math.max(first.start, second.start) >= Math.min(first.end, second.end)
    )
      refuseHumanSharedCarry(
        episode,
        "give overlapping grip intervals through settling, with exact first and last seconds",
      );
    const copy: (t: number) => IAutoMovieRigidTransform =
      prepareCopySharedFrame(episode);
    const settled: number = episode.settled;
    const rest: IAutoMovieRigidTransform = copy(settled);
    const prepared: IAutoMovieMotionHumanSharedCarry.IPreparedEpisode = {
      ...episode,
      roles: [{ ...first }, { ...second }],
      frame: (t: number): IAutoMovieRigidTransform =>
        t >= settled
          ? { position: { ...rest.position }, rotation: { ...rest.rotation } }
          : copy(t),
    };
    carried.add(state);
    state.sharedCarry.push(prepared);
  }
}
