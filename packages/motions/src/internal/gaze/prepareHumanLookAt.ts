import type { AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanLook,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionInfluence,
  IAutoMovieMotionHumanGaze,
  AutoMovieHumanSide,
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanPreparedJoint,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanVariation,
} from "@automovie/interface";

import { motionHumanChannel } from "../../compose/internal/motionHumanChannel";
import { prepareHumanGazeAim } from "./prepareHumanGazeAim";
import { prepareHumanGazeDirection } from "./prepareHumanGazeDirection";
import type { IHumanTrackKeys } from "../../compose/prepared/IHumanTrackKeys";
import { prepareHumanJointTrack } from "../../compose/prepared/prepareHumanJointTrack";
import { prepareHumanPart } from "../../compose/prepared/prepareHumanPart";
import { prepareHumanArmSwing } from "../../posture/internal/prepareHumanArmSwing";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { AutoMovieMotionHumanVariation } from "../../authoring/AutoMovieMotionHumanVariation";
import { humanInfluenceKeys } from "../../authoring/internal/humanInfluenceKeys";
import type { IHumanGazePreparation as IGaze } from "./IHumanGazePreparation";
import { prepareHumanGazeRequest as gaze } from "./prepareHumanGazeRequest";
import { prepareHumanGazeShift as prepareShift } from "./prepareHumanGazeShift";
import type { IHumanGazeShift as IShift } from "./IHumanGazeShift";
import type { IHumanGazeFittedTrack as IFitted } from "./IHumanGazeFittedTrack";
import { HUMAN_GAZE_ZERO_ANGLES as ZERO } from "./HUMAN_GAZE_ZERO_ANGLES";

/** Prepare the recruited gaze tracks against a live or fixed target. */
export function prepareHumanLookAt<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanLook.IAt<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const given: IAutoMovieMotionInfluence = props.phases.influence(props);
  const recruit: IAutoMovieMotionHumanGaze.Recruit = props.recruit ?? "auto";
  const live: boolean = (props.track ?? "live") === "live";
  // Only the shares the recruited parts use are read and reported.
  const read: IGaze = gaze(context, recruit, props.cue !== undefined);
  const shift: ReturnType<typeof prepareShift> = prepareShift(
    context,
    { target: props.target, recruit },
    read,
  );
  const first: IShift = shift(given.start);
  // A quiet eye moves the window to hold the gaze before and through the
  // aimed movement; the shift is measured again where the window opens.
  const quiet: IQuieted = quieted(context, props, given, first.measured.eyes);
  const window: IAutoMovieMotionInfluence = quiet.window;
  const opening: IShift =
    window.start === given.start ? first : shift(window.start);
  const turns: IAutoMovieMotionHumanLook.IMeasured = opening.measured;
  // The head and the trunk wait after the eyes for a target the performer
  // could not foresee, never past the window's close.
  const lag: number = Math.min(read.lag, window.end - window.start);
  function ramps(own: number, eyes: boolean): IAutoMovieMotionInfluence {
    const start: number = window.start + (eyes ? 0 : lag);
    const span: number = window.end - start;
    const rise: number =
      props.rise === undefined
        ? own
        : eyes
          ? Math.min(props.rise, own)
          : props.rise;
    const fall: number =
      props.fall === undefined
        ? own
        : eyes
          ? Math.min(props.fall, own)
          : props.fall;
    // A ramp pair longer than the window is shortened in proportion.
    const scale: number = rise + fall > span ? span / (rise + fall) : 1;
    return {
      start: start,
      end: window.end,
      rise: rise * scale,
      fall: fall * scale,
      peak: window.peak,
    };
  }
  const eyes: IAutoMovieMotionInfluence = ramps(turns.eyes, true);
  const head: IAutoMovieMotionInfluence = ramps(turns.head, false);
  const trunk: IAutoMovieMotionInfluence = ramps(turns.trunk, false);
  const turnsTrunk: boolean = recruit === "auto" || recruit === "trunk";
  const hanging: readonly AutoMovieHumanSide[] =
    turnsTrunk && opening.split.trunk !== 0 ? (props.hanging ?? []) : [];
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const target: (t: number) => IAutoMovieRigidTransform =
    AutoMovieMotionHumanFrame.prepareAt(context, {
      target: props.target,
      delay: props.delay,
    });
  // The gaze fitted once at each key, the target read there, the turn kept
  // on the side the opening's measure took: a target straight behind, whose
  // yaw crosses from +180 to -180, keeps the turn on that side.
  const direction: ReturnType<typeof prepareHumanGazeDirection> =
    prepareHumanGazeDirection(context.body);
  const aim: ReturnType<typeof prepareHumanGazeAim> = prepareHumanGazeAim(
    context.body,
    recruit,
    read.shares,
  );
  const swing: ReturnType<typeof prepareHumanArmSwing> | undefined =
    hanging.length === 0
      ? undefined
      : prepareHumanArmSwing(context.body, hanging);
  function fit(t: number): IFitted {
    const point: IAutoMovieVector3 = target(t).position;
    const now: IAutoMovieMotionHumanGaze.IDirectionResult = direction(
      entry,
      point,
    );
    const aimed: IAutoMovieMotionHumanPosture = aim(
      entry,
      point,
      { eyes: 1, head: recruit === "eyes" ? 0 : 1, trunk: 1 },
      {
        pitch: now.pitch,
        yaw: now.yaw + 360 * Math.round((turns.yaw - now.yaw) / 360),
      },
    );
    return {
      time: t,
      posture: swing === undefined ? aimed : swing(aimed),
    };
  }
  // A part's keys: where it reaches the target and where it starts back for
  // a live target, the opening for a frozen one.
  const frozen: IFitted | undefined = live ? undefined : fit(window.start);
  function keyed(ramp: IAutoMovieMotionInfluence): IFitted[] {
    if (frozen !== undefined) return [frozen];
    const reached: number = ramp.start + ramp.rise;
    const back: number = ramp.end - ramp.fall;
    return back > reached ? [fit(reached), fit(back)] : [fit(reached)];
  }
  const eyesKeys: IFitted[] = keyed(eyes);
  const headKeys: IFitted[] = keyed(head);
  const trunkKeys: IFitted[] = keyed(trunk);
  // One joint track per bone over a part's ramps, its angles keyed at the
  // part's keys: replacing those beneath, or added to them as the change
  // the fit made to the entry's.
  function tracks(
    ramp: IAutoMovieMotionInfluence,
    keys: readonly IFitted[],
    bones: readonly AutoMovieHumanoidBone[],
    blend: "replace" | "add",
  ): IAutoMovieMotionHumanPreparedJoint[] {
    const window: IHumanTrackKeys = humanInfluenceKeys(ramp);
    return bones.map(
      (bone: AutoMovieHumanoidBone): IAutoMovieMotionHumanPreparedJoint =>
        prepareHumanJointTrack({
          ...window,
          bone,
          blend,
          angles: keys.map(
            (key: IFitted): AutoMovieEngineMotionKeyCurve.IVectorKey => {
              const to: readonly [number, number, number] =
                key.posture.joints[bone] ?? ZERO;
              const from: readonly [number, number, number] =
                blend === "add" ? (entry.joints[bone] ?? ZERO) : ZERO;
              return {
                type: "stop",
                time: key.time,
                value: {
                  x: to[0] - from[0],
                  y: to[1] - from[1],
                  z: to[2] - from[2],
                },
              };
            },
          ),
        }),
    );
  }
  const hangsLeft: boolean = hanging.some(
    (side: AutoMovieHumanSide): boolean => side === "left",
  );
  const hangsRight: boolean = hanging.some(
    (side: AutoMovieHumanSide): boolean => side === "right",
  );
  const arms: AutoMovieHumanoidBone[] = [
    ...eyesKeys,
    ...headKeys,
    ...trunkKeys,
  ]
    .flatMap((key: IFitted): AutoMovieHumanoidBone[] =>
      (Object.keys(key.posture.joints) as AutoMovieHumanoidBone[]).filter(
        (bone: AutoMovieHumanoidBone): boolean => {
          const channel: ReturnType<typeof motionHumanChannel> =
            motionHumanChannel(bone);
          return (
            (hangsLeft && channel === "leftArm") ||
            (hangsRight && channel === "rightArm")
          );
        },
      ),
    )
    .filter(
      (bone: AutoMovieHumanoidBone, i: number, all: readonly AutoMovieHumanoidBone[]): boolean =>
        all.indexOf(bone) === i,
    );
  const duration: number = props.phases.end;
  const events: IAutoMovieMotionEvent[] = [
    {
      name: "gazeOn",
      time: Math.min(duration, window.start + eyes.rise),
    },
    {
      name: "settled",
      time: Math.min(
        duration,
        Math.max(
          eyes.start + eyes.rise,
          head.start + head.rise,
          trunk.start + trunk.rise,
        ),
      ),
    },
  ];
  return prepareHumanPart({
    tracks: [
      ...(turnsTrunk
        ? tracks(trunk, trunkKeys, ["spine", "chest"], "add")
        : []),
      ...tracks(trunk, trunkKeys, arms, "replace"),
      ...(recruit === "eyes"
        ? []
        : tracks(head, headKeys, ["neck", "head"], "replace")),
      ...tracks(eyes, eyesKeys, ["leftEye", "rightEye"], "replace"),
    ],
    events,
    defaults: read.uses,
    variations: quiet.variations,
  });
}

/**
 * A look's window after its quiet eye, with the reading that set it.
 */
interface IQuieted {
  window: IAutoMovieMotionInfluence;
  variations: readonly IAutoMovieMotionHumanVariation.IUse[];
}

/**
 * The window of a look with a quiet eye: opened early enough that the eyes,
 * turning for `eyes` seconds, rest on the target the performer's quiet-eye
 * duration (`AutoMovieMotionHumanVariation.anticipation`) before the aimed
 * movement opens, and closed no sooner than its fall after the decisive
 * instant; never before the act's start nor past its end, and never later or
 * shorter than the window as given. Without a quiet eye the window is as
 * given and nothing is read.
 */
function quieted<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanLook.IAt<Instant>,
  window: IAutoMovieMotionInfluence,
  eyes: number,
): IQuieted {
  if (props.quiet === undefined) return { window, variations: [] };
  const lead: IAutoMovieMotionHumanVariation.IAnticipated =
    AutoMovieMotionHumanVariation.anticipation(context, {});
  const on: number = props.phases.time(props.quiet.opens) - lead.gaze;
  const start: number = Math.max(0, Math.min(window.start, on - eyes));
  const end: number = Math.min(
    props.phases.end,
    Math.max(window.end, props.phases.time(props.quiet.decisive) + window.fall),
  );
  return {
    window: { ...window, start: start, end: end },
    // The quiet eye's reading, which `anticipation` lists after the posture's.
    variations: lead.uses.slice(1, 2),
  };
}
