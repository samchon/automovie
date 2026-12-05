import {
  AutoMovieEngineKinematics,
  AutoMovieEngineMath,
  AutoMovieEngineMotionSampling,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanComposed,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanInterruptRow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanSegment,
  IAutoMoviePose,
  IAutoMoviePoseJointCodec,
  IAutoMoviePoseState,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanRig } from "../body-kinematics/humanRig";
import { prepareContinueHumanFrameWithCodec } from "../frame-composition/prepareContinueHumanFrameWithCodec";
import { preparePosedHumanFrame } from "../frame-composition/preparePosedHumanFrame";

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

/**
 * Keep the authored root while a seat carries it across the whole blend. Joints
 * still take the ordinary transition offset. A seat staged in world coordinates
 * may pass to a moving prop when the two roots meet at the cut.
 */
function carrySeatTransition(
  entry: Pick<IAutoMovieMotionHumanEntryState, "base" | "supports">,
  window: IWindow,
  decay: Offset,
): Offset {
  if (entry.base.kind !== "seated") return decay;
  const previous: IAutoMovieMotionHumanEntryState.ISupport["support"] | undefined =
    entry.supports.find(
      (contact: IAutoMovieMotionHumanEntryState.ISupport): boolean =>
        contact.part === "seat" && contact.kind === "seat",
    )?.support;
  if (previous === undefined) return decay;
  const { sourceRoot: first, targetRoot: next }: IWindow = window;
  const carried: boolean = window.contacts.some(
    (contact: IAutoMovieMotionHumanPreparedContact): boolean => {
      if (
        contact.part !== "seat" ||
        contact.kind !== "seat" ||
        contact.support.kind !== "prop" ||
        contact.start > window.start ||
        contact.end < window.end
      )
        return false;
      if (previous.kind === "ground")
        return (
          first !== undefined &&
          next !== undefined &&
          first.x === next.x &&
          first.y === next.y &&
          first.z === next.z
        );
      return (
        previous.kind === "prop" &&
        previous.subject === contact.support.subject &&
        (previous.point === undefined ||
          contact.support.point === undefined ||
          previous.point === contact.support.point)
      );
    },
  );
  return carried
    ? (elapsed: number, pose: IAutoMoviePose): IAutoMoviePose => ({
        ...decay(elapsed, pose),
        root: pose.root,
      })
    : decay;
}

/**
 * A transition's offset of a pose.
 */
type Offset = (elapsed: number, pose: IAutoMoviePose) => IAutoMoviePose;

/**
 * The blend on the entered action's own shares, and the roots at the cut.
 */
interface IWindow {
  /** The share it starts at. */
  start: number;

  /** The share it ends at. */
  end: number;

  /** The entered action's contacts. */
  contacts: readonly IAutoMovieMotionHumanPreparedContact[];

  /** The root its source leaves. */
  sourceRoot: IAutoMovieVector3 | undefined;

  /** The root it enters with. */
  targetRoot: IAutoMovieVector3 | undefined;
}

/**
 * The decay of a cut that states none, seconds.
 */
const BLEND: number = 0.25;
