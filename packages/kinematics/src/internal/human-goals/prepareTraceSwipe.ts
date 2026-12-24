import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryMotionSampling as Sampling,
} from "@automovie/geometry";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
  IAutoMoviePerformanceReader as Reader,
} from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";
import { motionFailure } from "../motion/motionFailure";
import { rigSite } from "../performance/retainedRigs";
import type { IGoalContext } from "./IGoalContext";
import type { IGoalTrack } from "./IGoalTrack";
import { goalFrame } from "./goalFrame";
import { handSite } from "./handSite";
import { prepareHandVisit } from "./prepareHandVisit";

const { share } = Sampling.prepareMinimumJerk();

/**
 * Draw the index pad straight along the width of a screen, on the glass from
 * its first to its last instant.
 */
export function prepareTraceSwipe(
  context: IGoalContext,
  row: Reader.IAction,
  props: Extract<IHumanAction.Part, { type: "traceSwipe" }>["props"],
): IAutoMovieResult<IGoalTrack, IAutoMovieCompilerFinding, null> {
  const { performer, action, interval } = row;
  const { at, travel, side, screen, from, to } = props;
  const width: number | undefined = context.props.participants?.get(screen.entity)?.affordances
    ?.find(({ id }) => id === screen.site)?.width;
  if (width === undefined) return motionFailure("motion.swipe", "affordance", screen.site, "a screen of a measured width",
    "The shares of a swipe have nothing to be taken of.", [action, "screen"]);
  for (const [field, part] of [["from", from], ["to", to]] as const) if (
    Math.abs(part) >
    0.5
  )
    return motionFailure("motion.swipe", "range", part, "a share between -0.5 and 0.5 of the width from the centre",
      "The pad would leave the screen.", [action, field]);
  const clock = new Map(
    row.instants.map(({ name, filmSecond }) => [name, filmSecond]),
  );
  const start = travel ? clock.get(travel[0]) : row.entry;
  const arrival = clock.get(at[0]);
  const release = clock.get(at[1]);
  const back = travel ? clock.get(travel[1]) : interval.end;
  if (
    start === undefined ||
    arrival === undefined ||
    release === undefined ||
    back === undefined ||
    arrival >= release
  )
    return motionFailure("motion.swipe", "timing", action, "a placed swipe of a positive length",
      "The pad has no time to cross the screen.", [action, "at"]);

  const rig = context.rigs.get(performer);
  const met: Reader.IInstant = arrival < interval.end
    ? { filmSecond: arrival }
    : { filmSecond: interval.end, side: "left" };
  const bones = context.base(performer, met)?.bones;
  const wrist = bones?.[Index[`${side}Hand`]];
  const pad = rig && bones
    ? rigSite(rig, bones, handSite(side, "indexPad"))
    : undefined;
  if (!wrist || !pad) return motionFailure("motion.swipe", "reference", performer, "a posed hand with a measured index pad",
    "The performer has no pad to swipe with.", [action, side]);
  const along = (second: number): number =>
    width *
      (from +
      (to -
      from) * share(Math.max(0, Math.min(1, (second - arrival) / (release - arrival)))));
  return prepareHandVisit(context, row, {
    side, start, arrival, release, back, touch: true, preferred: 0,
    material: Rigid.prepareRelative(Rigid.bone(wrist))(pad),
    decisive: [arrival, release],
    place(instant, owner) {
      const frame = goalFrame(context, screen, instant, owner);
      // The pad faces the glass, its finger along the screen's own +Z.
      return frame.success ? { success: true, value: Rigid.prepareCompose(frame.value)({
        position: { x: along(instant.filmSecond), y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 1, w: 0 },
      }) } : frame;
    },
  });
}
