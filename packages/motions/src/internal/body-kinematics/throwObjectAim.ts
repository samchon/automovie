import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFrame,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanThrowObjectForm,
  IAutoMovieMotionHumanThrowObjectLever,
  IAutoMovieMotionHumanThrowObjectParams,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanBase } from "../../authoring/AutoMovieMotionHumanBase";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanFrameLocal } from "../reference-frames/prepareHumanFrameLocal";
import { prepareHumanFramePoint } from "../reference-frames/prepareHumanFramePoint";
import { preparePoseBones } from "./preparePoseBones";
import { prepareResolveHumanPosture } from "./prepareResolveHumanPosture";
import { throwObjectLever } from "../throwObject/throwObjectLever";
import { PLACES as THROW_OBJECT_FORM_PLACES } from "../throwObject/throw-object-form/PLACES";
import { prepareRotation } from "../hand-placement/human-hand/prepareRotation";
import { prepareStance as precisionThrowPrepareStance } from "../trunk-pose/precision-throw/prepareStance";
import { preparePoint as throwObjectReleasePreparePoint } from "./throw-object-release/preparePoint";
import { ANGLE as THROW_OBJECT_FORM_ANGLE } from "../throwObject/throw-object-form/ANGLE";
import type { ILever as IThrowObjectLeverLever } from "../throwObject/throw-object-lever/ILever";
import { CARRY as THROW_OBJECT_FORM_CARRY } from "../throwObject/throw-object-form/CARRY";

/**
 * Resolve the throw's chamber, finish, grip release and launch.
 * Parameter context: The throw's body, entry and authored target.
 * Parameter body: The body whose arm measures determine the hand places.
 * Parameter style: The admitted throwing style.
 * Parameter side: The throwing hand.
 * Parameter outward: The side's lateral sign, positive toward the performer's left.
 * Parameter arm: The combined upper arm and forearm lengths, in metres.
 * Returns: The solved release and the geometry needed by the later phases.
 * When the release angle cannot reach the target.
 */
export function throwObjectAim(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanThrowObjectParams>,
  body: IAutoMovieMotionHumanBody,
  style: IAutoMovieMotionHumanThrowObjectForm.Style,
  side: AutoMovieHumanSide,
  outward: number,
  arm: number,
): IThrowObjectAim {
  const probe: IAutoMovieMotionHumanPosture =
    style === "gridironSnap"
      ? (context.carrier?.posture(0) ?? context.entry.posture)
      : AutoMovieMotionHumanBase.standEntry(context);
  const yaw: number = probe.yaw;
  const frame: IAutoMovieMotionHumanFrame = { origin: probe.root, yaw };
  const upperArm: AutoMovieHumanoidBone = `${side}UpperArm`;
  const world = prepareHumanFramePoint(frame);
  const shoulder: IAutoMovieVector3 = prepareHumanFrameLocal(frame)(
    preparePoseBones(body, [upperArm])(
      prepareResolveHumanPosture(body, [upperArm])(probe).pose,
    )[AutoMovieEngineBoneIndex[upperArm]]!.worldPosition,
  );
  function place(shares: IAutoMovieVector3): IAutoMovieVector3 {
    return world({
      x: shoulder.x + outward * shares.x * arm,
      y: shoulder.y + shares.y * arm,
      z: shoulder.z + shares.z * arm,
    });
  }
  const places = THROW_OBJECT_FORM_PLACES[style];
  const chamber: IAutoMovieVector3 = place(places.chamber);
  const finish: IAutoMovieVector3 = place(places.finish);
  const target: IAutoMovieVector3 = context.prepareAim(
    context.params.target,
  )(context.offset).point;

  // The palm faces the target across the floor; the release is read from
  // the trunk's release pose ({@link throwObjectRelease}).
  const from: IAutoMovieVector3 = world(shoulder);
  const toward: IAutoMovieVector3 = AutoMovieEngineVector3.normalize({
    x: target.x - from.x,
    y: 0,
    z: target.z - from.z,
  });
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  const held: IAutoMovieQuaternion = prepareRotation(side)(
    style === "overarm" || style === "gridironPass" || style === "cricket"
      ? { fingers: up, palm: toward }
      : { fingers: AutoMovieEngineVector3.scale(up, -1), palm: toward },
  );
  const stance: ReturnType<typeof precisionThrowPrepareStance> =
    precisionThrowPrepareStance(context, style);
  const release: IAutoMovieVector3 = throwObjectReleasePreparePoint({
    body,
    side,
    style,
  })(stance?.(probe, 1) ?? probe, held);

  // The launch velocity by the range equation at the style's angle, from
  // the lever's end; the hand carries its share (`throwObjectLever`).
  const delta: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    target,
    release,
  );
  const d: number = Math.hypot(delta.x, delta.z);
  const degrees: number = context.params.angle ?? THROW_OBJECT_FORM_ANGLE[style];
  const implement:
    | IAutoMovieMotionHumanThrowObjectLever.IImplement
    | undefined = context.params.implement;
  const lever: IThrowObjectLeverLever | undefined = throwObjectLever({
    context,
    side,
    shoulder: from,
    release,
    held,
    target,
    degrees,
    implement,
    ...(context.params.prop === undefined ? {} : { prop: context.params.prop }),
  });
  if (lever === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "reach",
      axis: "target",
      value: d,
      reason: `a ${style} throw at ${degrees} degrees cannot reach a target ${delta.y.toFixed(2)} m above and ${d.toFixed(2)} m from its release`,
      fix: "aim at a nearer or lower target, or choose a style with a steeper release",
    });

  // The fixed grip points at the ends of the constant-velocity carry.
  const velocity: IAutoMovieVector3 = lever.hand;
  const speed: number = AutoMovieEngineVector3.length(velocity);

  const before: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    release,
    AutoMovieEngineVector3.scale(velocity, THROW_OBJECT_FORM_CARRY),
  );
  const after: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    release,
    AutoMovieEngineVector3.scale(velocity, THROW_OBJECT_FORM_CARRY),
  );

  const accelerate: number =
    THROW_OBJECT_FORM_CARRY +
    (2 *
      AutoMovieEngineVector3.length(
        AutoMovieEngineVector3.subtract(before, chamber),
      )) /
      speed;

  return {
    frame,
    chamber,
    finish,
    target,
    toward,
    up,
    stance,
    release,
    implement,
    lever,
    velocity,
    accelerate,
    before,
    after,
  };
}

/**
 * The throw's world-space places, stance and solved release.
 */
interface IThrowObjectAim {
  /**
   * The entry probe frame from which the throw's places are measured.
   */
  frame: IAutoMovieMotionHumanFrame;

  /**
   * The chamber grip point, in world metres.
   */
  chamber: IAutoMovieVector3;

  /**
   * The follow-through grip point, in world metres.
   */
  finish: IAutoMovieVector3;

  /**
   * The resolved target, in world metres.
   */
  target: IAutoMovieVector3;

  /**
   * The unit direction toward the target across the floor.
   */
  toward: IAutoMovieVector3;

  /**
   * World up, used to orient the grip.
   */
  up: IAutoMovieVector3;

  /**
   * The optional style-specific stance, also used by the trunk primitive.
   */
  stance: ReturnType<typeof precisionThrowPrepareStance>;

  /**
   * The grip point at release, in world metres.
   */
  release: IAutoMovieVector3;

  /**
   * The optional authored implement used to transfer the grip's motion to the
   * projectile.
   */
  implement: IAutoMovieMotionHumanThrowObjectLever.IImplement | undefined;

  /**
   * The released point, its velocity and the grip's share of the launch.
   */
  lever: IThrowObjectLeverLever;

  /**
   * The hand velocity carried through release, in world metres per second.
   */
  velocity: IAutoMovieVector3;

  /**
   * The acceleration phase duration, in seconds, including the carry to
   * release.
   */
  accelerate: number;

  /**
   * The grip point immediately before the release carry, in world metres.
   */
  before: IAutoMovieVector3;

  /**
   * The grip point immediately after the release carry, in world metres.
   */
  after: IAutoMovieVector3;
}
