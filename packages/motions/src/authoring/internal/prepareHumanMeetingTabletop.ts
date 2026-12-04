import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineFilmTolerance,
  AutoMovieEnginePhysics,
  AutoMovieEngineQuaternion,
  AutoMovieEngineRomTolerance,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanArmWrestle,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanHand,
  IAutoMovieMotionHumanMeeting,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionMeeting,
  IAutoMovieMotionMeetingKind,
  IAutoMovieMotionMeetingRole,
  IAutoMovieMotionMeetingTiming,
  IAutoMoviePose,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieSeededChainFit,
  IAutoMovieSwivelSeed,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { HUMAN_MATERIAL_CONTACT_NORMAL } from "../../internal/material-contact/geometry/HUMAN_MATERIAL_CONTACT_NORMAL";
import { prepareHumanArmObstacles } from "../../internal/arm-clearance/HumanArmClearance";
import { HumanHand } from "../../posture/internal/HumanHand";
import type { IHumanColliderPlacementPlaced } from "../../internal/collider-placement/IHumanColliderPlacementPlaced";
import type { IHumanMaterialContactFace } from "../../internal/material-contact/geometry/IHumanMaterialContactFace";
import { prepareFitHumanLimb } from "../../internal/arm-pose-planning/prepareFitHumanLimb";
import { prepareHumanArmOvershoot } from "../../internal/arm-trajectory/kinematics/prepareHumanArmOvershoot";
import { prepareHumanColliderPlacementPlace } from "../../internal/collider-placement/prepareHumanColliderPlacementPlace";
import { prepareHumanJointRom } from "../../internal/body-kinematics/prepareHumanJointRom";
import {
  prepareHumanMaterialContact,
} from "../../internal/material-contact/site/prepareHumanMaterialContact";
import { prepareHumanMaterialContactBody } from "../../internal/material-contact/geometry/prepareHumanMaterialContactBody";
import { prepareHumanMaterialContactPoint } from "../../internal/material-contact/geometry/prepareHumanMaterialContactPoint";
import { prepareHumanMaterialContactWorld } from "../../internal/material-contact/geometry/prepareHumanMaterialContactWorld";
import { preparePoseBones } from "../../internal/body-kinematics/preparePoseBones";
import { prepareReadHumanLimbSeed } from "../../internal/body-kinematics/prepareReadHumanLimbSeed";
import { AutoMovieMotionHumanFrame } from "../AutoMovieMotionHumanFrame";

/** Bind the authored tabletop geometry to the shared meeting clock. */
export function prepareHumanMeetingTabletop(
  context: IAutoMovieMotionHumanActionContext,
  props: IAutoMovieMotionHumanMeeting.IShareArmWrestle,
  kind: IAutoMovieMotionMeetingKind,
): IAutoMovieMotionMeetingKind {
  const [first, second] = ["first", "second"] as const;
  if (props.roles.length !== 2) refuseCast(props.roles);
  const selections: Readonly<Record<"first" | "second", ITabletopRole>> = {
    first: select(first),
    second: select(second),
  };
  const clasp: IAutoMovieRigidTransform = AutoMovieMotionHumanFrame.prepareAt(
    context,
    { target: props.clasp },
  )(0);
  const rotation: IAutoMovieRigidTransform["rotation"] =
    AutoMovieEngineQuaternion.normalize(clasp.rotation);
  const position: IAutoMovieVector3 = { ...clasp.position };
  const frames: IAutoMovieMotionMeeting.ITabletop["frames"] = {
    first: { position, rotation },
    second: {
      position,
      rotation: AutoMovieEngineQuaternion.multiply(rotation, {
        x: 0,
        y: 0,
        z: 1,
        w: 0,
      }),
    },
  };
  const normal: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    rotation,
    HUMAN_MATERIAL_CONTACT_NORMAL,
  );
  const forward: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    rotation,
    { x: 0, y: 0, z: 1 },
  );
  const palms: Readonly<
    Record<"first" | "second", IAutoMovieMotionHumanHand.IFrame>
  > = {
    first: { point: position, normal, forward },
    second: {
      point: position,
      normal: AutoMovieEngineVector3.scale(normal, -1),
      forward,
    },
  };
  // The regular and settled readers both index the prepared choice by name.
  // Build the identity in declared role order, including actor assignments.
  // Either sign describes the same rotation. At a half turn, the first
  // nonzero vector component decides the sign of the key.
  const { x, y, z, w } = rotation;
  const sign: number = (w || x || y || z) < 0 ? -1 : 1;
  const name: string = `${kind.name}:${JSON.stringify([
    [selections.first, selections.second].map(({ subject, side, support }) =>
      [subject, side, support.prop, support.point],
    ),
    [
      position.x,
      position.y,
      position.z,
      x * sign,
      y * sign,
      z * sign,
      w * sign,
    ],
  ])}`;
  return {
    ...kind,
    name,
    surfaces: (): Record<string, IAutoMovieMotionMeetingKind.ISurface> => palms,
    tabletop: (
      roles: readonly IAutoMovieMotionMeetingRole[],
      instants: IAutoMovieMotionMeetingTiming,
    ): IAutoMovieMotionMeeting.ITabletop => {
      const [own, other] = roles;
      if (
        own?.name !== first ||
        other?.name !== second ||
        own.subject !== selections.first.subject ||
        other.subject !== selections.second.subject
      )
        return refuseCast(roles);
      const a: ITabletopArm = fit(first, own, instants);
      const b: ITabletopArm = fit(second, other, instants);
      if (
        !near(a.palm.point, b.palm.point) ||
        AutoMovieEngineVector3.dot(a.palm.normal, b.palm.normal) > -COSINE ||
        !clear(a, b)
      )
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: "clasp",
          value: props.clasp,
          reason: "the displayed tabletop clasp separates the palms or intersects the other performer",
          fix: "place the seated performers and the clasp where both palms meet and their arms clear",
        });
      return {
        frames,
        elbows: { first: a.support, second: b.support },
        poses: { first: a.pose, second: b.pose },
      };
    },
  };

  function select(name: "first" | "second"): ITabletopRole {
    const { subject, side } = props.roles.find((role) => role.name === name)!;
    return { subject, side, support: { ...props.elbows[name] } };
  }

  function fit(
    name: "first" | "second",
    role: IAutoMovieMotionMeetingRole,
    instants: IAutoMovieMotionMeetingTiming,
  ): ITabletopArm {
    const { side, support } = selections[name];
    if (role.seated !== true || role.entry === undefined)
      throw new AutoMovieMotionHumanRefusal({
        kind: "participant",
        axis: `roles.${name}`,
        value: role.subject,
        reason: "the tabletop fit requires a displayed seated entry",
        fix: "seat the performer before its part of the meeting",
      });
    function refuseSupport(reason: string): never {
      throw new AutoMovieMotionHumanRefusal({
        kind: "affordance",
        axis: `elbows.${name}`,
        value: support,
        reason,
        fix: "name a stationary finite face whose origin bears on the displayed elbow",
      });
    }
    const prop: IAutoMovieMotionHumanPropReader = (() => {
      try {
        return context.prop(support.prop);
      } catch (error: unknown) {
        if (error instanceof AutoMovieMotionHumanRefusal) throw error;
        return refuseSupport("the declared elbow support prop is unavailable");
      }
    })();
    if (prop.restsThrough?.(instants.relax) !== true)
      refuseSupport(
        "the elbow support must be proven stationary through the key and its dwell",
      );
    const site: ReturnType<ReturnType<typeof prepareHumanMaterialContact>> =
      prepareHumanMaterialContact(prop, support.point)(instants.stroke);
    if (site === undefined)
      return refuseSupport("the declared elbow support has no finite receiving face");
    const face: IHumanMaterialContactFace = site.opening();
    const up: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      face.frame.rotation,
      HUMAN_MATERIAL_CONTACT_NORMAL,
    );
    if (
      up.y < COSINE ||
      prepareHumanMaterialContactPoint(face)(face.frame.position) === undefined
    )
      refuseSupport(
        "the declared point is outside its receiving face or the face does not point up",
      );

    const { body } = role;
    const limb = `${side}Arm` as const;
    const hand = `${side}Hand` as const;
    const lower = `${side}LowerArm` as const;
    const upper = `${side}UpperArm` as const;
    const target: IAutoMovieMotionHumanHand.IFrame = palms[name];
    const wrist: IAutoMovieMotionHumanHand.IWrist =
      HumanHand.prepareReach(body, side, "palm", "flat")(target);
    const read: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
    const entered: IAutoMovieResolvedBones = read(role.entry.pose);
    const shoulder: IAutoMovieVector3 | undefined =
      entered[AutoMovieEngineBoneIndex[upper]]?.worldPosition;
    const enteredElbow: IAutoMovieVector3 | undefined =
      entered[AutoMovieEngineBoneIndex[lower]]?.worldPosition;
    const chain = body.chains[limb];
    if (
      shoulder === undefined ||
      enteredElbow === undefined ||
      chain === undefined
    )
      return refuseReach(name, role, "the body has no mapped arm chain");

    // Use the displayed, supported entry to locate the elbow joint above its
    // physical bearing. A collider's bearing need not lie under that joint.
    const material: ReturnType<typeof prepareHumanMaterialContactBody> =
      prepareHumanMaterialContactBody(body, [lower], site.prepareContact());
    const world: ReturnType<typeof prepareHumanMaterialContactWorld> =
      prepareHumanMaterialContactWorld(face);
    const elbow: IAutoMovieVector3 = enteredElbow;
    if (!bears(material(entered, face.frame)))
      return refuseSupport(
        "the displayed entry elbow must already bear on the declared point",
      );
    if (
      Math.abs(
        AutoMovieEngineVector3.distance(shoulder, elbow) -
          AutoMovieEngineVector3.length(chain.lowerOffset),
      ) > AutoMovieEngineFilmTolerance.SITE ||
      Math.abs(
        AutoMovieEngineVector3.distance(wrist.point, elbow) -
          AutoMovieEngineVector3.length(chain.effectorOffset),
      ) > AutoMovieEngineFilmTolerance.SITE
    )
      return refuseReach(
        name,
        role,
        "the support and clasp do not close both displayed arm lengths",
      );

    const readPalm: ReturnType<typeof HumanHand.prepareFrame> =
      HumanHand.prepareFrame(body, side, "palm", "flat");
    const enteredPalm: IAutoMovieMotionHumanHand.IFrame = readPalm(entered);
    let pose: IAutoMoviePose = role.entry.pose;
    let bones: IAutoMovieResolvedBones = entered;
    let palm: IAutoMovieMotionHumanHand.IFrame = enteredPalm;
    if (!reachesKey(bones, palm)) {
      const goal: IAutoMovieHumanLimbGoal = {
        point: wrist.point,
        rotation: wrist.rotation,
        bend: elbow,
        elbow: "placed",
      };
      const opposite: AutoMovieHumanSide = side === "left" ? "right" : "left";
      const fitArm = prepareFitHumanLimb(body, limb);
      const enteredWrist: IAutoMovieVector3 | undefined =
        entered[AutoMovieEngineBoneIndex[hand]]?.worldPosition;
      // The displayed hinge already closes at this wrist. Prescribe its
      // swivel and branch, keeping the twist that puts the elbow on the pad.
      // The fitter places this seed through its closed-form hinged chain.
      const seed: IAutoMovieSwivelSeed | null =
        enteredWrist !== undefined &&
        AutoMovieEngineVector3.distance(enteredWrist, wrist.point) <=
          AutoMovieEngineFilmTolerance.RIGID
          ? prepareReadHumanLimbSeed(body, limb)(role.entry.pose)
          : null;
      let fit: IAutoMovieSeededChainFit = fitArm(
        role.entry.pose,
        goal,
        [opposite],
        undefined,
        seed === null
          ? undefined
          : {
              ...seed,
              prescribed: true,
              tolerance: AutoMovieEngineRomTolerance,
            },
      );
      pose = fit.pose;
      bones = read(pose);
      palm = readPalm(bones);
      if (seed?.twist !== undefined && !reachesKey(bones, palm)) {
        // Let the forearm share a turn the wrist alone cannot take. The same
        // hinge branch and swivel still locate the bearing, which is read back.
        fit = fitArm(role.entry.pose, goal, [opposite], undefined, {
          swivel: seed.swivel,
          branch: seed.branch,
          prescribed: true,
          tolerance: AutoMovieEngineRomTolerance,
        });
        pose = fit.pose;
        bones = read(pose);
        palm = readPalm(bones);
      }
      const obstacles = prepareHumanArmObstacles(body, [opposite])(
        entered,
      );
      const obstruction = prepareHumanArmOvershoot(body, side)(
        obstacles,
        undefined,
        elbow,
      );
      const shownElbow: IAutoMovieVector3 =
        bones[AutoMovieEngineBoneIndex[lower]]!.worldPosition;
      const shownWrist: IAutoMovieVector3 | undefined =
        bones[AutoMovieEngineBoneIndex[hand]]?.worldPosition;
      const blocked: number =
        shownWrist === undefined
          ? Infinity
          : obstruction(shownElbow, shownWrist);
      const rom = prepareHumanJointRom(body);
      const range: number[] = [upper, lower, hand].map((bone): number => {
        const joint = pose.joints.find((joint) => joint.bone === bone);
        return rom(bone)([
          joint?.flexion ?? 0,
          joint?.abduction ?? 0,
          joint?.twist ?? 0,
        ]);
      });
      const materialKey = material(bones, face.frame);
      const score = fit.value;
      if (
        (score?.overshoot ?? 0) > 0 ||
        blocked > 0 ||
        range.some((degrees): boolean => degrees > AutoMovieEngineRomTolerance) ||
        !reachesKey(bones, palm)
      ) {
        const gap = (
          a: IAutoMovieVector3 | undefined,
          b: IAutoMovieVector3,
        ): string =>
          a === undefined
            ? "unavailable"
            : (1000 * AutoMovieEngineVector3.distance(a, b)).toFixed(3);
        const shownGaps: string = [
          gap(bones[AutoMovieEngineBoneIndex[upper]]?.worldPosition, shoulder),
          gap(shownElbow, elbow),
          gap(shownWrist, wrist.point),
          gap(palm.point, target.point),
        ].join(", ");
        const plane: string =
          materialKey === undefined
            ? "unavailable"
            : (1000 * materialKey.clearance).toFixed(3);
        return refuseReach(
          name,
          role,
          "the displayed shoulder, elbow, wrist and palm do not hold the same key within range" +
            ` (shoulder/elbow/wrist/palm gaps mm: ${shownGaps};` +
            ` entry wrist/palm gaps mm: ${gap(enteredWrist, wrist.point)}, ${gap(enteredPalm.point, target.point)};` +
            ` palm normal/forward dots: ${AutoMovieEngineVector3.dot(palm.normal, target.normal).toFixed(5)}, ${AutoMovieEngineVector3.dot(palm.forward, target.forward).toFixed(5)};` +
            ` pad plane/site gaps mm: ${plane}, ${gap(materialKey?.point, { x: 0, y: 0, z: 0 })};` +
            ` upper/lower/hand range excess degrees: ${range.map((degrees) => degrees.toFixed(4)).join(", ")};` +
            ` self-obstruction score degrees at exact/placed keys: ${obstruction(elbow, wrist.point).toFixed(4)}, ${blocked.toFixed(4)};` +
            ` fitted overshoot degrees: ${score?.overshoot.toFixed(4) ?? "unavailable"})`,
        );
      }
      if (!bears(materialKey))
        refuseSupport(
          "the displayed elbow exterior does not bear on the declared point",
        );
    }
    const segments: readonly IHumanColliderPlacementPlaced[] =
      prepareHumanColliderPlacementPlace(body.colliders.segments)(bones);
    return { support: face.frame, palm, hand, pose, segments };

    function reachesKey(
      shown: IAutoMovieResolvedBones,
      palm: IAutoMovieMotionHumanHand.IFrame,
    ): boolean {
      const joint: IAutoMovieResolvedBone | undefined =
        shown[AutoMovieEngineBoneIndex[hand]];
      return (
        joint !== undefined &&
        near(
          shown[AutoMovieEngineBoneIndex[upper]]!.worldPosition,
          shoulder!,
        ) &&
        near(shown[AutoMovieEngineBoneIndex[lower]]!.worldPosition, elbow) &&
        near(joint.worldPosition, wrist.point) &&
        near(palm.point, target.point) &&
        AutoMovieEngineVector3.dot(palm.normal, target.normal) >= COSINE &&
        AutoMovieEngineVector3.dot(palm.forward, target.forward) >= COSINE
      );
    }

    function bears(
      bearing: IAutoMovieMotionHumanContactWindow.IMaterial | undefined,
    ): boolean {
      return (
        bearing !== undefined &&
        bearing.clearance >= -AutoMovieEngineFilmTolerance.RIGID &&
        bearing.clearance <= AutoMovieEngineFilmTolerance.SITE &&
        AutoMovieEngineVector3.length(bearing.point) <= AutoMovieEngineFilmTolerance.SITE &&
        AutoMovieEngineVector3.distance(
          elbow,
          world({ ...bearing.point, y: bearing.clearance }),
        ) <= 2 * body.measure.forearmRadius
      );
    }
  }
}

function refuseCast(
  roles: readonly Pick<IAutoMovieMotionMeetingRole, "name" | "subject">[],
): never {
  throw new AutoMovieMotionHumanRefusal({
    kind: "participant",
    axis: "roles",
    value: roles.map(({ subject }) => subject),
    reason: "a supported tabletop clasp needs both seated performers",
    fix: "name the first and second performers",
  });
}

const COSINE: number = Math.cos(
  (AutoMovieEngineFilmTolerance.SITE_ATTITUDE * Math.PI) / 180,
);

interface ITabletopRole {
  subject: string;
  side: AutoMovieHumanSide;
  support: IAutoMovieMotionHumanArmWrestle.IParamsPad;
}

interface ITabletopArm {
  support: IAutoMovieRigidTransform;
  palm: IAutoMovieMotionHumanHand.IFrame;
  hand: `${AutoMovieHumanSide}Hand`;
  pose: IAutoMoviePose;
  segments: readonly IHumanColliderPlacementPlaced[];
}

/** Check all interperformer solids, with skin give only at the clasp. */
function clear(a: ITabletopArm, b: ITabletopArm): boolean {
  for (const x of a.segments)
    for (const y of b.segments) {
      const gap: number =
        x.bone === a.hand && y.bone === b.hand
          ? -AutoMovieEngineFilmTolerance.SELF
          : 0;
      for (const one of x.shapes)
        for (const other of y.shapes)
          if (
            AutoMovieEnginePhysics.preparePhysicalShapePairDistance(one, other)(
              x.pose,
              y.pose,
            ) < gap
          )
            return false;
    }
  return true;
}

function near(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
  return AutoMovieEngineVector3.distance(a, b) <= AutoMovieEngineFilmTolerance.SITE;
}

function refuseReach(
  name: "first" | "second",
  role: IAutoMovieMotionMeetingRole,
  reason: string,
): never {
  throw new AutoMovieMotionHumanRefusal({
    kind: "reach",
    axis: `elbows.${name}`,
    value: role.subject,
    reason,
    fix: "set the seat, support point and clasp where that arm can reach them together",
  });
}
