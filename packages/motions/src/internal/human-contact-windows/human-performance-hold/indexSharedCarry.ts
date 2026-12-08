import type {
  IAutoMovieMotionHumanPerformance,
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSharedCarry,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { findHumanProp } from "../../action-placement/index";
import { refuseHumanSharedCarry } from "../../assisted-transitions/refuseHumanSharedCarry";
import type { IHumanPerformanceState } from "../../performance-state/IHumanPerformanceState";
import { prepareCopySharedFrame } from "./prepareCopySharedFrame";

/** Index independent paths before the placed actions read them. */
export function indexSharedCarry(
  input: IAutoMovieMotionHumanPerformance.IInput,
  self: Pick<IHumanPerformanceState, "props" | "index">,
): void {
  const cast: readonly string[] = input.performers.map(
    ({ subject }) => subject,
  );
  const carried: IAutoMovieMotionHumanPerformanceState.IPropState[] = [];
  for (const episode of input.sharedCarry ?? []) {
    const state: IAutoMovieMotionHumanPerformanceState.IPropState | undefined =
      findHumanProp(self, episode.prop);
    const prop: IAutoMovieMotionHumanProp | undefined = state?.prop;
    if (
      state === undefined ||
      prop === undefined ||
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
          !cast.includes(role.subject) ||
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
    if (!carried.includes(state)) carried.push(state);
    state.sharedCarry.push(prepared);
  }
  for (const { sharedCarry: episodes } of carried) {
    episodes.sort((a, b) => a.start - b.start);
    for (let i: number = 1; i < episodes.length; ++i)
      if (episodes[i - 1]!.end >= episodes[i]!.start)
        refuseHumanSharedCarry(
          episodes[i]!,
          "place nonoverlapping episodes on separate intervals",
        );
  }
}
