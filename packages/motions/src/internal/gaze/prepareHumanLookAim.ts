import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineMotionChain,
  type AutoMovieEngineMotionKeyCurve,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanLook,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionInfluence,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanPosture,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
  IAutoMovieMotionChain,
  IAutoMovieMotionHumanPreparedJoint,
  AutoMovieHumanSide,
  IAutoMovieMotionHumanEffectorHeld,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { IHumanChainPlaced } from "../../compose/internal/IHumanChainPlaced";
import type { IHumanChainPrepared } from "../../compose/internal/IHumanChainPrepared";
import { humanChainBetween } from "../../compose/internal/humanChainBetween";
import { prepareHumanChain } from "../../compose/internal/prepareHumanChain";
import { prepareHumanChainPlace } from "../../compose/internal/prepareHumanChainPlace";
import { prepareHumanChainWrite } from "../../compose/internal/prepareHumanChainWrite";
import type { IHumanTrackKeys } from "../../compose/prepared/IHumanTrackKeys";
import { prepareHumanAimTrack } from "../../compose/prepared/prepareHumanAimTrack";
import { prepareHumanJointTrack } from "../../compose/prepared/prepareHumanJointTrack";
import { prepareHumanPart } from "../../compose/prepared/prepareHumanPart";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanPostureHeading } from "../../posture/internal/humanPostureHeading";
import { AutoMovieMotionHumanDefaults } from "../../authoring/AutoMovieMotionHumanDefaults";
import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import type { IHumanFrameReader } from "../../authoring/internal/IHumanFrameReader";
import { humanInfluenceKeys } from "../../authoring/internal/humanInfluenceKeys";
import { prepareHumanFrame } from "../../authoring/internal/prepareHumanFrame";
import type { IHumanGazeFittedTrack as IFitted } from "./IHumanGazeFittedTrack";
import { HUMAN_GAZE_ZERO_ANGLES as ZERO } from "./HUMAN_GAZE_ZERO_ANGLES";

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
  const local: IAutoMovieRigidTransform = offset ?? IDENTITY_FRAME;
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
  // A live target is followed at every sample: each bone takes an even share
  // of the turn that remains to it, the last one all of it.
  if (live)
    return prepareHumanPart({
      tracks: [
        prepareHumanAimTrack({
          ...window,
          input: `look.aim.${JSON.stringify(props.target)}`,
          bones,
          weights: bones.map(
            (_bone: AutoMovieHumanoidBone, i: number): number =>
              1 / (bones.length - i),
          ),
          axis: AutoMovieEngineQuaternion.rotateVector(
            offset?.rotation ?? IDENTITY_FRAME.rotation,
            props.axis,
          ),
          ...(offset === undefined ? {} : { point: offset.position }),
        }),
      ],
      inputs: [
        {
          name: `look.aim.${JSON.stringify(props.target)}`,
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

/**
 * The world's up, the turn axis of an aim straight away from its target.
 */
const UP: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };

/**
 * The body's left in its own frame, the turn axis when the aimed axis is
 * vertical.
 */
const LEFT: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };

/**
 * The vertical component above which an aimed axis is taken as vertical, so
 * the world's up would lie along it: the cosine of about 8 degrees.
 */
const VERTICAL: number = 0.99;

/**
 * The frame that changes nothing.
 */
const IDENTITY_FRAME: IAutoMovieRigidTransform = {
  position: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

/**
 * The hand that holds a prop as the act begins, refused when none does.
 */
function holdingSide(
  context: IAutoMovieMotionHumanActionContext,
  prop: string,
): AutoMovieHumanSide {
  if (context.entry.holds.left === prop) return "left";
  if (context.entry.holds.right === prop) return "right";
  throw new AutoMovieMotionHumanRefusal({
    kind: "affordance",
    axis: "effector.prop",
    value: prop,
    reason: `no hand holds ${prop} as the action begins`,
    fix: "take hold of the prop in an earlier action, or aim a bone",
  });
}

/**
 * A held prop's site (its origin when none is named) in the carrying hand's
 * frame at a second: the prop's grip on the hand (`AutoMovieMotionHumanFrame`'s
 * held frame) composed with the site's frame in the prop's.
 */
function prepareHeldSite(
  context: IAutoMovieMotionHumanActionContext,
  chain: IHumanChainPrepared,
  effector: IAutoMovieMotionHumanEffectorHeld,
  posture: IAutoMovieMotionHumanPosture,
): (t: number) => IAutoMovieRigidTransform {
  const hand: IAutoMovieRigidTransform = prepareHumanChainPlace(
    context.body,
    chain,
  )(posture).frames.at(-1)!;
  const reader: IAutoMovieMotionHumanPropReader = context.prop(effector.prop);
  const siteAt: ((t: number) => IAutoMovieRigidTransform) | undefined =
    effector.site === undefined
      ? undefined
      : reader.prepareSite?.(effector.site);
  const prop: IHumanFrameReader = prepareHumanFrame(context, {
    type: "held",
    prop: effector.prop,
  })((): IAutoMovieMotionHumanPosture => posture);
  return (t: number): IAutoMovieRigidTransform => {
    const film: number = context.offset + t;
    const held: IAutoMovieRigidTransform = prop.at(t);
    if (effector.site === undefined) return relative(hand, held);
    const site: IAutoMovieRigidTransform | undefined = siteAt?.(film);
    if (site === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: "effector.site",
        value: effector.site,
        reason: `${effector.prop} has no site ${effector.site}`,
        fix: "name a site the prop has, or aim its origin",
      });
    return relative(hand, compose(held, relative(reader.frame(film), site)));
  };
}

/**
 * `frame` expressed in `base`: `base⁻¹ · frame`.
 */
function relative(
  base: IAutoMovieRigidTransform,
  frame: IAutoMovieRigidTransform,
): IAutoMovieRigidTransform {
  const inverse: IAutoMovieQuaternion = AutoMovieEngineQuaternion.inverse(
    base.rotation,
  );
  return {
    position: AutoMovieEngineQuaternion.rotateVector(
      inverse,
      AutoMovieEngineVector3.subtract(frame.position, base.position),
    ),
    rotation: AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(inverse, frame.rotation),
    ),
  };
}

/**
 * `local` carried by `base`: `base · local`.
 */
function compose(
  base: IAutoMovieRigidTransform,
  local: IAutoMovieRigidTransform,
): IAutoMovieRigidTransform {
  return {
    position: AutoMovieEngineVector3.add(
      base.position,
      AutoMovieEngineQuaternion.rotateVector(base.rotation, local.position),
    ),
    rotation: AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(base.rotation, local.rotation),
    ),
  };
}
