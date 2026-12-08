import type {
  IAutoMovieMotionHumanPerformanceState,
  IAutoMovieMotionHumanPreparedTrack,
} from "@automovie/interface";

import {
  findHumanProp,
} from "../action-placement";
import { refuseHumanMissing } from "../human-performance-reading/refuseHumanMissing";
import type { IHumanPerformanceState } from "../performance-state/IHumanPerformanceState";
import type { Action } from "./place-human-driven-props/Action";
import type { IPropWrites } from "./place-human-driven-props/IPropWrites";
import type { State } from "./place-human-driven-props/State";
import { prepareSpan } from "./place-human-driven-props/prepareSpan";
import { refuse } from "./place-human-driven-props/refuse";

/** Bind an action's prop tracks before preparing the body's live inputs. */
export function placeHumanDrivenProps(
  self: Pick<IHumanPerformanceState, "props" | "index">,
  action: Action,
  previous?: readonly IAutoMovieMotionHumanPreparedTrack[],
): void {
  const writes: IPropWrites[] = [];
  for (const track of action.motion.tracks) {
    if (track.type !== "prop") continue;
    const state: State | undefined = findHumanProp(self, track.prop);
    if (state === undefined)
      throw refuseHumanMissing(
        "prop",
        track.prop,
        self.props.map(({ prop }): string => prop.subject),
        `props.${track.prop}.track`,
      );
    if (
      state.prop.fixed ||
      state.prop.soft !== undefined ||
      state.prop.motion !== undefined
    )
      refuse(
        track,
        "the prop is fixed, soft or driven by its own motion",
        "name a movable rigid prop with no independent motion callback",
      );
    if (track.weight !== undefined || track.mask !== undefined)
      refuse(
        track,
        "the prop's root path blends with another owner",
        "supply an unweighted root path",
      );
    const span: IAutoMovieMotionHumanPerformanceState.IDrivenPropSpan = prepareSpan(
      action,
      track,
    );
    const same: IPropWrites | undefined = writes.find(
      (write: IPropWrites): boolean => write.state === state,
    );
    if (same === undefined) writes.push({ state, spans: [span] });
    else same.spans.push(span);
  }
  for (const { state, spans } of writes) state.driven?.replace(action, spans);
  for (const track of previous ?? []) {
    if (
      track.type !== "prop" ||
      writes.some(({ state }): boolean => state.prop.subject === track.prop)
    )
      continue;
    findHumanProp(self, track.prop)?.driven?.replace(action, []);
  }
}
