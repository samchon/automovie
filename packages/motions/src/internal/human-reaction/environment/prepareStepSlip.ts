import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreMotionFoothold,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanStep,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { humanPostureHeading } from "../../body-kinematics/humanPostureHeading";
import { HUMAN_FOOT_SOCKETS } from "../../foot-support/HUMAN_FOOT_SOCKETS";
import { humanFootHeading } from "../../foot-support/humanFootHeading";
import { admitHumanNumericRange } from "../../human-refusal-diagnostics/admitHumanNumericRange";
import { humanValidationFailure } from "../../human-refusal-diagnostics/humanValidationFailure";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { prepareHumanCurve } from "../../prepared-tracks/prepareHumanCurve";
import { UP } from "../../reference-frames/UP";
import type { ISlideTranslation } from "./step-slip/ISlideTranslation";
import { MINIMUM_NORMAL_COSINE } from "./step-slip/MINIMUM_NORMAL_COSINE";
import { REFINEMENT_RADIANS } from "./step-slip/REFINEMENT_RADIANS";
import { clockRefusal } from "./step-slip/clockRefusal";
import { continuedPlane } from "./step-slip/continuedPlane";
import { entryRefusal } from "./step-slip/entryRefusal";
import { planeRefusal } from "./step-slip/planeRefusal";
import { prepareTranslation } from "./step-slip/prepareTranslation";
import { readSlipKernel } from "./step-slip/readSlipKernel";

/** Carry an already flat-footed stance along the Engine's slip. */
export function prepareStepSlip<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanStep.ISlip<Instant>,
  entered: () => IAutoMovieMotionHumanPreparedPart,
): IAutoMovieResult<IAutoMovieMotionHumanPreparedPart, IAutoMovieMotionError, null> {
  const { body, entry, offset }: IAutoMovieMotionHumanActionContext = context;
  const duration: number = props.phases.end;
  const sliding: boolean = props.entry === "sliding";
  const friction: number = props.friction;
  const coefficient: ReturnType<typeof admitHumanNumericRange> = admitHumanNumericRange(
    "friction",
    friction,
    {
      kind: "range",
      minimum: 0,
      maximum: null,
      unit: "",
    },
  );
  if (!coefficient.success)
    return humanValidationFailure(context, coefficient.errors);
  if (duration <= 0)
    return clockRefusal("the slip needs a positive action window", duration, offset, entry.posture.root);
  const drift: number = AutoMovieCoreFilmTolerance.REFINEMENT / duration;
  const spin: number = REFINEMENT_RADIANS / duration;
  if (
    entry.base.kind !== "standing" || context.carrier !== undefined ||
    entry.time !== context.offset || (context.beneath?.length ?? 0) !== 0 ||
    (!sliding && AutoMovieCoreVector3.length(entry.velocity.linear) > drift) ||
    AutoMovieCoreVector3.length(entry.velocity.angular) > spin ||
    entry.velocity.spins.some((
      rate: typeof entry.velocity.spins[number],
    ): boolean =>
      rate !== undefined && AutoMovieCoreVector3.length(rate) > spin,
    ) ||
    entry.supports.some((
      { part, support }: IAutoMovieMotionHumanEntryState.ISupport,
    ): boolean =>
      support.kind !== "ground" || (part !== "leftFoot" && part !== "rightFoot"),
    )
  )
    return entryRefusal("the slip needs a standing entry on static ground with matching body rates", offset, entry.posture.root);

  const continued: ReturnType<typeof continuedPlane> | undefined = sliding
    ? continuedPlane(entry, props.plane, duration)
    : undefined;
  if (continued?.success === false) return continued;
  const plane: IAutoMovieRigidTransform = continued?.value ?? props.plane;
  const normal: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
    plane.rotation,
    UP,
  );
  if (normal.y <= 0)
    return planeRefusal("the plane must face upwards", normal.y, offset, entry.posture.root);
  function height(x: number, z: number): number {
    return plane.position.y -
      ((x -
        plane.position.x) * normal.x +
        (z -
        plane.position.z) * normal.z) / normal.y;
  }
  const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
    entry.pose,
  );
  const sides: readonly AutoMovieHumanSide[] = ["left", "right"];
  for (const side of sides) {
    const foot: IAutoMovieMotionHumanEntryState.IFoot = entry.feet[side];
    if (sliding && (
      foot.planted || AutoMovieCoreVector3.distance(foot.velocity, entry.velocity.linear) > drift ||
      AutoMovieCoreVector3.length(foot.spin) > spin
    ))
      return entryRefusal(`the displayed ${side} sole must share the body's translation on the plane`, offset, entry.posture.root);
    if (
      !sliding &&
      (!foot.planted ||
      AutoMovieCoreVector3.length(foot.velocity) > drift)
    )
      return entryRefusal(`the displayed ${side} foot must be planted at rest`, offset, entry.posture.root);
    const soleNormal: IAutoMovieVector3 = AutoMovieCoreQuaternion.rotateVector(
      foot.rotation,
      UP,
    );
    if (AutoMovieCoreVector3.dot(soleNormal, normal) < MINIMUM_NORMAL_COSINE)
      return entryRefusal(`the displayed ${side} sole must already face the plane`, offset, entry.posture.root);
    for (const socket of HUMAN_FOOT_SOCKETS) {
      const point: IAutoMovieVector3 = solePoint(side, socket);
      const gap: number = point.y - height(point.x, point.z);
      if (
        gap < -AutoMovieCoreFilmTolerance.RIGID ||
        gap > AutoMovieCoreFilmTolerance.SITE
      )
        return entryRefusal(`the displayed ${side} ${socket} must already touch the plane`, offset, point);
    }
  }

  const centre: IAutoMovieVector3 = solePoint("left", "sole");
  const inverse: ReturnType<typeof AutoMovieCoreQuaternion.inverse> = AutoMovieCoreQuaternion.inverse(
    entry.feet.left.rotation,
  );
  const fit: IAutoMovieResult<AutoMovieCoreMotionFoothold.IFoothold, IAutoMovieMotionError, null> = readSlipKernel(
    AutoMovieCoreMotionFoothold.find({
      near: centre,
      heading: humanFootHeading(entry.feet.left.rotation),
      sole: HUMAN_FOOT_SOCKETS.map(
        (socket: typeof HUMAN_FOOT_SOCKETS[number]): IAutoMovieVector3 =>
          AutoMovieCoreQuaternion.rotateVector(
            inverse,
            AutoMovieCoreVector3.subtract(solePoint("left", socket), centre),
          ),
      ),
      ground: { height, normal: (): IAutoMovieVector3 => normal },
      friction,
      radius: 0,
    }),
    offset,
    centre,
  );
  if (!fit.success) return fit;
  if (!fit.value.slips)
    return withContactWarnings(humanValidationFailure(context, [{
      kind: "affordance",
      axis: "friction",
      value: friction,
      reason: "the friction coefficient meets or exceeds the grade of the plane",
      fix: "give the slip a grade steeper than this coefficient allows",
    }], 0, centre), fit);
  const root: IAutoMovieVector3 = entry.pose.root?.translation ??
    entry.posture.root;
  const translation: ReturnType<typeof prepareTranslation> = withContactWarnings(
    prepareTranslation(
      fit.value,
      duration,
      friction,
      root,
      sliding ? entry.velocity.linear : undefined,
      offset,
    ),
    fit,
  );
  if (!translation.success) return translation;
  const { position, turn }: ISlideTranslation = translation.value;
  const support: IAutoMovieMotionHumanPreparedContact["support"] = {
    kind: "ground",
    frame: { position: { ...plane.position }, rotation: { ...plane.rotation } },
  };
  return { ...translation, value: prepareHumanPart({
    tracks: [
      ...entered().tracks.filter((
        track: IAutoMovieMotionHumanPreparedPart["tracks"][number],
      ): boolean => track.type !== "root"),
      {
        type: "root",
        start: 0,
        end: duration,
        position,
        rotation: prepareHumanCurve({
          type: "rotation",
          keys: [{
            type: "stop",
            time: 0,
            value: entry.pose.root?.rotation ?? humanPostureHeading(entry.posture),
          }],
        }),
      },
    ],
    contacts: sides.map((
      side: AutoMovieHumanSide,
    ): IAutoMovieMotionHumanPreparedContact => ({
      kind: "bear", part: `${side}Foot`, support, start: 0, end: 1,
    })),
    events: turn !== undefined
      ? [{ name: "slipTurn", time: turn }]
      : sliding ? [] : [{ name: "slip", time: 0 }],
  }) };

  function solePoint(
    side: AutoMovieHumanSide,
    point: IAutoMovieMotionHumanFoot.Socket | "sole",
  ): IAutoMovieVector3 {
    const socket: IAutoMovieHumanoidSurfaces.IFrame =
      body.surfaces.sockets[`${point}${side === "left" ? "Left" : "Right"}`];
    const bone: NonNullable<typeof bones[number]> = bones[AutoMovieCoreBoneIndex[socket.bone]]!;
    return AutoMovieCoreVector3.add(
      bone.worldPosition,
      AutoMovieCoreQuaternion.rotateVector(bone.worldRotation, socket.point),
    );
  }
}
