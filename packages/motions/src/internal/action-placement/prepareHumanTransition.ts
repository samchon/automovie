import {
  AutoMovieEngineKinematics,
  AutoMovieEngineMath,
  AutoMovieEngineMotionSampling,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanComposed,
  IAutoMovieMotionHumanInterruptRow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSegment,
  IAutoMoviePose,
  IAutoMoviePoseJointCodec,
  IAutoMoviePoseState,
} from "@automovie/interface";

import { humanRig } from "../body-kinematics/humanRig";
import { prepareContinueHumanFrameWithCodec } from "../frame-composition/prepareContinueHumanFrameWithCodec";
import { preparePosedHumanFrame } from "../frame-composition/preparePosedHumanFrame";
import { BLEND } from "./BLEND";
import { carrySeatTransition } from "./carrySeatTransition";

/**
 * The transition into an action: the difference at the cut between what its
 * source shows there and what it shows itself, in value and rate, decaying over
 * the cut's blend (`inertializePose`, Bollo 2018). Each side's rates are read on
 * fits continued from its cut fits, so the offset keeps the motion rather than
 * differences in fit resolution, and the entered side includes its carries and
 * overlays, whose arm placement a bare posture's offset would add a second time.
 * A redirection keys its target from the entry state. A zero-duration blend
 * also needs no decaying offset or continued fits.
 */
export function prepareHumanTransition(
  person: Pick<IAutoMovieMotionHumanSegment.IPerson, "performer">,
  source: IAutoMovieMotionHumanSegment,
  segment: Omit<IAutoMovieMotionHumanSegment, "transition">,
  row:
    | Pick<IAutoMovieMotionHumanInterruptRow, "kind" | "blend">
    | undefined,
): IAutoMovieMotionHumanSegment.ITransition {
  const kind: IAutoMovieMotionHumanInterruptRow["kind"] =
    row?.kind ?? "inertialize";
  const blend: number = row?.blend ?? BLEND;
  const cut: number = segment.entryTime;
  if (kind === "redirect" || blend === 0)
    return { kind, duration: blend, source, cut };
  const codec: IAutoMoviePoseJointCodec.ICodec =
    AutoMovieEngineKinematics.preparePoseJointCodec(
      humanRig(person.performer.body),
    );
  const posed: (posture: IAutoMovieMotionHumanPosture) => IAutoMoviePose =
    preparePosedHumanFrame(person.performer.body);
  const { read }: IAutoMovieMotionHumanComposed = source.composed;
  // An overlay ending at the cut still belongs to the outgoing pose.
  const outgoing: number = Math.max(
    source.entryTime,
    AutoMovieEngineMath.adjacentFloat64(cut, false),
  );
  const left: IAutoMoviePoseState = prepareContinueHumanFrameWithCodec(
    (
      t: number,
      near?: IAutoMovieMotionHumanComposed.INear,
    ): IAutoMovieMotionHumanComposed.IShown =>
      read(t === cut ? outgoing : t, undefined, near),
    posed,
    "before",
    codec,
  )(cut, blend).state;
  const entered: IAutoMoviePoseState = prepareContinueHumanFrameWithCodec(
    segment.composed.leaf,
    posed,
    "after",
    codec,
  )(cut, blend).state;
  const start: number = (cut - segment.offset) / segment.motion.end;
  return {
    kind,
    duration: blend,
    source,
    cut,
    offset: carrySeatTransition(
      segment.context.entry,
      {
        start,
        end: start + blend / segment.motion.end,
        contacts: segment.motion.contacts,
        sourceRoot: left.pose.root?.translation,
        targetRoot: entered.pose.root?.translation,
      },
      AutoMovieEngineMotionSampling.prepareInertializePose(
        left,
        entered,
        blend,
        // A joint cut as it passes the next action's pose keeps its rate and
        // follows through; stopped short it would lose that rate at once.
        true,
        // Joints blend as rotations read through the displayed rig, so an arm
        // hanging at its shoulder chart's gimbal does not swing on the way.
        codec,
      ),
    ),
  };
}
