import { AutoMovieEngineQuaternion, AutoMovieEngineMotionChain, type AutoMovieEngineMotionKeyCurve } from "@automovie/engine";
import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanLook, IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionInfluence, AutoMovieHumanoidBone, IAutoMovieMotionHumanDefault, IAutoMovieMotionHumanPosture, IAutoMovieRigidTransform, IAutoMovieVector3, IAutoMovieMotionChain, IAutoMovieMotionHumanPreparedJoint } from "@automovie/interface";

import type { IHumanChainPlaced } from "../limb-chain-placement/IHumanChainPlaced";
import type { IHumanChainPrepared } from "../limb-chain-placement/IHumanChainPrepared";
import { humanChainBetween } from "../limb-chain-placement/humanChainBetween";
import { prepareHumanChain } from "../limb-chain-placement/prepareHumanChain";
import { prepareHumanChainPlace } from "../body-kinematics/prepareHumanChainPlace";
import { prepareHumanChainWrite } from "../limb-chain-placement/prepareHumanChainWrite";
import type { IHumanTrackKeys } from "../prepared-tracks/IHumanTrackKeys";
import { prepareHumanAimTrack } from "../prepared-tracks/prepareHumanAimTrack";
import { prepareHumanJointTrack } from "../prepared-tracks/prepareHumanJointTrack";
import { prepareHumanPart } from "../action-preparation/prepareHumanPart";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { humanInfluenceKeys } from "../motion-influence/humanInfluenceKeys";
import type { IHumanGazeFittedTrack as IFitted } from "./IHumanGazeFittedTrack";
import { HUMAN_GAZE_ZERO_ANGLES as ZERO } from "./HUMAN_GAZE_ZERO_ANGLES";
import { VERTICAL } from "./VERTICAL";
import { holdingSide } from "./holdingSide";
import { prepareHeldSite } from "./prepareHeldSite";
import { UP } from "../reference-frames/UP";
import { LEFT } from "../reference-frames/LEFT";
import { ORIGIN } from "../reference-frames/ORIGIN";

/** Prepare the attachment-aware aim from its entry frame. */
export function prepareHumanLookAim<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanLook.IAim<Instant>,
): IAutoMovieMotionHumanPreparedPart {
  const influence: IAutoMovieMotionInfluence = props.phases.influence(props);
  const body: IAutoMovieMotionHumanActionContext["body"] = context.body;
  const carrier: AutoMovieHumanoidBone =
    props.effector.type === "bone"
      ? props.effector.bone
      : holdingSide(context, props.effector.prop) === "left"
        ? "leftHand"
        : "rightHand";
  const bones: AutoMovieHumanoidBone[] | null = humanChainBetween(
    body,
    props.root,
    carrier,
  );
  if (bones === null)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "root",
      value: props.root,
      reason: `${carrier} does not descend from ${props.root}, so no chain from it turns the axis`,
      fix: `name ${carrier} or one of its ancestors as the root`,
    });
  const chain: IHumanChainPrepared = prepareHumanChain(body, bones);
  const tolerance: IAutoMovieMotionHumanDefault.INumbered =
    AutoMovieMotionHumanDefaults.number(context, { key: "contact.turn" });
  const live: boolean = (props.track ?? "live") === "live";
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  // A held prop's site, in the carrying hand's frame: read once, at the
  // window's opening, on the posture the act was entered in.
  const offset: IAutoMovieRigidTransform | undefined =
    props.effector.type === "held"
      ? prepareHeldSite(context, chain, props.effector, entry)(
          influence.start,
        )
      : undefined;
  const full: number = influence.start + influence.rise;
  const back: number = influence.end - influence.fall;
  const times: number[] = back > full ? [full, back] : [full];
  const placed: IHumanChainPlaced = prepareHumanChainPlace(body, chain)(
    entry,
  );
  const write: ReturnType<typeof prepareHumanChainWrite> =
    prepareHumanChainWrite(body, chain);
  const tip: IAutoMovieRigidTransform = placed.frames.at(-1)!;
  const local: IAutoMovieRigidTransform = offset ?? ORIGIN;
  const world: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    AutoMovieEngineQuaternion.multiply(tip.rotation, local.rotation),
    props.axis,
  );
  // A vertical axis turns about the body's left instead of the up.
  const up: IAutoMovieVector3 =
    Math.abs(world.y) > VERTICAL
      ? AutoMovieEngineQuaternion.rotateVector(
          humanPostureHeading(entry),
          LEFT,
        )
      : UP;
  const target: (t: number) => IAutoMovieRigidTransform =
    AutoMovieMotionHumanFrame.prepareAt(context, {
      target: props.target,
      delay: props.delay,
    });
  // The chain solved once per key on the entry posture, refused where the
  // axis cannot come within the tolerance of the target.
  const turning: ReturnType<typeof AutoMovieEngineMotionChain.prepareAim> =
    AutoMovieEngineMotionChain.prepareAim({
      chain: chain.links,
      axis: props.axis,
      ...(offset === undefined ? {} : { offset }),
      solver: {
        iterations: AutoMovieEngineMotionChain.AIM_ITERATIONS,
        tolerance: AutoMovieEngineMotionChain.AIM_TOLERANCE,
      },
    });
  const fitted: IFitted[] = times.map(
    (time: number): IFitted => {
      const result: IAutoMovieMotionChain.IAimResult = turning({
        base: placed.base,
        parent: placed.parent,
        target: target(live ? time : influence.start).position,
        up,
      });
      if (result.residual > tolerance.value)
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: "target",
          value: result.residual,
          reason: `at ${time.toFixed(3)} s the chain from ${props.root} turns the axis no nearer than ${result.residual.toFixed(1)} degrees of the target`,
          fix: "start the chain from a joint nearer the trunk, or turn the body toward the target first",
        });
      return {
        time,
        posture: write(entry, placed, result.rotations),
      };
    },
  );
  const window: IHumanTrackKeys = humanInfluenceKeys(influence);
  // The live input is this aim's own: its chain, which no other aim of the act
  // turns over the same window, and the second the window opens.
  const input: string = `look.aim.${props.root}.${carrier}.${influence.start}`;
  // A live target is followed at every sample: each bone takes an even share
  // of the turn that remains to it, the last one all of it.
  if (live)
    return prepareHumanPart({
      tracks: [
        prepareHumanAimTrack({
          ...window,
          input,
          bones,
          weights: bones.map(
            (_bone: AutoMovieHumanoidBone, i: number): number =>
              1 / (bones.length - i),
          ),
          axis: AutoMovieEngineQuaternion.rotateVector(
            offset?.rotation ?? ORIGIN.rotation,
            props.axis,
          ),
          ...(offset === undefined ? {} : { point: offset.position }),
        }),
      ],
      inputs: [
        {
          name: input,
          target: props.target,
          ...(props.delay === undefined ? {} : { delay: props.delay }),
        },
      ],
      defaults: [tolerance.use],
    });
  return prepareHumanPart({
    tracks: bones.map(
      (bone: AutoMovieHumanoidBone): IAutoMovieMotionHumanPreparedJoint =>
        prepareHumanJointTrack({
          ...window,
          bone,
          blend: "replace",
          angles: fitted.map(
            (key: IFitted): AutoMovieEngineMotionKeyCurve.IVectorKey => {
              const angles: readonly [number, number, number] =
                key.posture.joints[bone] ?? ZERO;
              return {
                type: "stop",
                time: key.time,
                value: { x: angles[0], y: angles[1], z: angles[2] },
              };
            },
          ),
        }),
    ),
    defaults: [tolerance.use],
  });
}
