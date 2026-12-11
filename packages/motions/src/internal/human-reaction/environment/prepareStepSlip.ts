import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMotionFoothold,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanoidSurfaces,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanEntryState,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPreparedContact,
  IAutoMovieMotionHumanPreparedPart,
  IAutoMovieMotionHumanStep,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanPart } from "../../action-preparation/prepareHumanPart";
import { humanPostureHeading } from "../../body-kinematics/humanPostureHeading";
import { HUMAN_FOOT_SOCKETS } from "../../foot-support/HUMAN_FOOT_SOCKETS";
import { humanFootHeading } from "../../foot-support/humanFootHeading";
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
import { createHumanMotionAbort } from "../../human-refusal-diagnostics/humanMotionAbort";
import { HumanMotionBound } from "../../human-refusal-diagnostics/HumanMotionBound";

/** Carry an already flat-footed stance along the Engine's slip. */
export function prepareStepSlip<Instant extends string>(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanStep.ISlip<Instant>,
  entered: () => IAutoMovieMotionHumanPreparedPart,
): IAutoMovieMotionHumanPreparedPart {
  const { body, entry } = context;
  const duration: number = props.phases.end;
  const sliding: boolean = props.entry === "sliding";
  const friction: number = HumanMotionBound.least(
    "friction",
    props.friction,
    0,
  );
  if (duration <= 0)
    throw clockRefusal("the slip needs a positive action window", duration);
  const drift: number = AutoMovieEngineFilmTolerance.REFINEMENT / duration;
  const spin: number = REFINEMENT_RADIANS / duration;
  if (
    entry.base.kind !== "standing" || context.carrier !== undefined ||
    entry.time !== context.offset || (context.beneath?.length ?? 0) !== 0 ||
    (!sliding && AutoMovieEngineVector3.length(entry.velocity.linear) > drift) ||
    AutoMovieEngineVector3.length(entry.velocity.angular) > spin ||
    entry.velocity.spins.some((rate): boolean =>
      rate !== undefined && AutoMovieEngineVector3.length(rate) > spin,
    ) ||
    entry.supports.some(({ part, support }): boolean =>
      support.kind !== "ground" || (part !== "leftFoot" && part !== "rightFoot"),
    )
  )
    throw entryRefusal("the slip needs a standing entry on static ground with matching body rates");

  const plane: IAutoMovieRigidTransform = sliding
    ? continuedPlane(entry, props.plane, duration)
    : props.plane;
  const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    plane.rotation,
    UP,
  );
  if (normal.y <= 0) throw planeRefusal("the plane must face upwards", normal.y);
  const height = (x: number, z: number): number => plane.position.y -
    ((x - plane.position.x) * normal.x + (z - plane.position.z) * normal.z) / normal.y;
  const bones: IAutoMovieResolvedBones = body.poseResolution.resolveMap(
    entry.pose,
  );
  const sides: readonly AutoMovieHumanSide[] = ["left", "right"];
  for (const side of sides) {
    const foot: IAutoMovieMotionHumanEntryState.IFoot = entry.feet[side];
    if (sliding && (
      foot.planted || AutoMovieEngineVector3.distance(foot.velocity, entry.velocity.linear) > drift ||
      AutoMovieEngineVector3.length(foot.spin) > spin
    ))
      throw entryRefusal(`the displayed ${side} sole must share the body's translation on the plane`);
    if (!sliding && (!foot.planted || AutoMovieEngineVector3.length(foot.velocity) > drift))
      throw entryRefusal(`the displayed ${side} foot must be planted at rest`);
    const soleNormal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      foot.rotation,
      UP,
    );
    if (AutoMovieEngineVector3.dot(soleNormal, normal) < MINIMUM_NORMAL_COSINE)
      throw entryRefusal(`the displayed ${side} sole must already face the plane`);
    for (const socket of HUMAN_FOOT_SOCKETS) {
      const point: IAutoMovieVector3 = solePoint(side, socket);
      const gap: number = point.y - height(point.x, point.z);
      if (gap < -AutoMovieEngineFilmTolerance.RIGID || gap > AutoMovieEngineFilmTolerance.SITE)
        throw entryRefusal(`the displayed ${side} ${socket} must already touch the plane`);
    }
  }

  const centre: IAutoMovieVector3 = solePoint("left", "sole");
  const inverse = AutoMovieEngineQuaternion.inverse(entry.feet.left.rotation);
  const fit: ReturnType<typeof AutoMovieEngineMotionFoothold.find> =
    AutoMovieEngineMotionFoothold.find({
      near: centre,
      heading: humanFootHeading(entry.feet.left.rotation),
      sole: HUMAN_FOOT_SOCKETS.map((socket): IAutoMovieVector3 =>
        AutoMovieEngineQuaternion.rotateVector(
          inverse,
          AutoMovieEngineVector3.subtract(solePoint("left", socket), centre),
        ),
      ),
      ground: { height, normal: (): IAutoMovieVector3 => normal },
      friction,
      radius: 0,
    });
  if (!fit.success) {
    const finding = fit.errors[0]!;
    throw planeRefusal(finding.fix, finding.value);
  }
  if (!fit.value.slips)
    throw createHumanMotionAbort({
      kind: "affordance",
      axis: "friction",
      value: friction,
      reason: "the friction coefficient meets or exceeds the grade of the plane",
      fix: "give the slip a grade steeper than this coefficient allows",
    });
  const root: IAutoMovieVector3 = entry.pose.root?.translation ?? entry.posture.root;
  const { position, turn }: ISlideTranslation = prepareTranslation(
    fit.value,
    duration,
    friction,
    root,
    sliding ? entry.velocity.linear : undefined,
  );
  const support: { kind: "ground"; frame: IAutoMovieRigidTransform } = {
    kind: "ground",
    frame: { position: { ...plane.position }, rotation: { ...plane.rotation } },
  };
  return prepareHumanPart({
    tracks: [
      ...entered().tracks.filter((track): boolean => track.type !== "root"),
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
    contacts: sides.map((side): IAutoMovieMotionHumanPreparedContact => ({
      kind: "bear", part: `${side}Foot`, support, start: 0, end: 1,
    })),
    events: turn !== undefined
      ? [{ name: "slipTurn", time: turn }]
      : sliding ? [] : [{ name: "slip", time: 0 }],
  });

  function solePoint(
    side: AutoMovieHumanSide,
    point: IAutoMovieMotionHumanFoot.Socket | "sole",
  ): IAutoMovieVector3 {
    const socket: IAutoMovieHumanoidSurfaces.IFrame =
      body.surfaces.sockets[`${point}${side === "left" ? "Left" : "Right"}`];
    const bone = bones[AutoMovieEngineBoneIndex[socket.bone]]!;
    return AutoMovieEngineVector3.add(
      bone.worldPosition,
      AutoMovieEngineQuaternion.rotateVector(bone.worldRotation, socket.point),
    );
  }
}
