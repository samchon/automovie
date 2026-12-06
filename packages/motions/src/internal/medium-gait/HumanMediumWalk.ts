import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineGravity,
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionEvent,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanMedium,
  IAutoMovieMotionHumanPosture,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { planWalk } from "../gait-admission/planWalk";
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { humanPostureHeading } from "../body-kinematics/humanPostureHeading";
import { prepareShankTilt } from "../foot-support/prepareShankTilt";
import { prepareUnloadedFoot } from "../foot-support/prepareUnloadedFoot";
import { admitDepth as humanMediumWalkAdmitDepth } from "./human-medium-walk/admitDepth";
import { CLEARANCE as HUMAN_MEDIUM_WALK_DATA_CLEARANCE } from "./human-medium-walk-data/CLEARANCE";
import { ARMS_ABOVE as HUMAN_MEDIUM_WALK_DATA_ARMS_ABOVE } from "./human-medium-walk-data/ARMS_ABOVE";
import { WADE_LEAN as HUMAN_MEDIUM_WALK_DATA_WADE_LEAN } from "./human-medium-walk-data/WADE_LEAN";
import { EASE as HUMAN_MEDIUM_WALK_DATA_EASE } from "./human-medium-walk-data/EASE";
import { UP } from "../reference-frames/UP";
import { humanMediumTerrainPace } from "./humanMediumTerrainPace";
import type { ISide } from "./human-medium-walk/ISide";
import { prepareHeldClock } from "./human-medium-walk/prepareHeldClock";
import { prepareNearestEdge } from "./human-medium-walk/prepareNearestEdge";
import { prepareSwingShare } from "./human-medium-walk/prepareSwingShare";
import { wading } from "./human-medium-walk/wading";

/**
 * Walk through a medium or into a wind: the walk (`walk`) at the speed the
 * medium allows, with the feet, arms and trunk adapted to it.
 *
 * In water the walk slows as the immersed body's quadratic drag
 * (`HumanWater.sum`) rises with depth, calibrated so that water 1.2 m deep
 * gives the measured 40 % slower walk, and the arms rise above the surface at
 * hip depth or deeper. Water deeper than the chest is refused: the body swims
 * there. In snow, sand or mud, a layer as deep as the medium's depth over the
 * firm ground, each stance sole sinks through the layer to the ground and each
 * swing lifts clear of its surface; the speed follows the terrain factor of the
 * walking-energy equation at equal metabolic power, `1/sqrt(eta)`, and a foot
 * stuck in mud halts the walk for the authored delay at each toe-off while it
 * is pulled free. A steady wind leans the body into it until gravity's moment
 * about the ankles balances the wind's, `tan(lean) = F / (m g)`; a wind beyond
 * what the feet's half length can bear is refused, for a gust the existing
 * perturbation's capture step answers. With neither medium nor wind this is the
 * walk unchanged.
 * @param context The standing entry, the path, the medium and the wind.
 * @returns The adapted walk.
 * For water above the chest, a sinking deeper than the
 * shank, or a wind beyond static balance.
 */
export function HumanMediumWalk(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanMedium.IWalkParams>,
): IAutoMovieMotionHumanActionPlan {
  const { to, via, medium, wind }: IAutoMovieMotionHumanMedium.IWalkParams =
    context.params;
  const body: IAutoMovieMotionHumanBody = context.body;
  function plan(pace: number): IAutoMovieMotionHumanActionPlan {
    return planWalk({
      ...context,
      params: {
        to,
        ...(via === undefined ? {} : { via }),
        ...(pace < 1 ? { manner: { pace } } : {}),
      },
    });
  }
  if (medium === undefined && wind === undefined) return plan(1);

  const ground: number =
    (context.entry.feet.left.ankle.y + context.entry.feet.right.ankle.y) / 2 -
    body.measure.ankleHeight;
  const depth: number = medium?.depth ?? 0;
  let pace: number = 1;
  let sink: number = 0;
  if (medium !== undefined) humanMediumWalkAdmitDepth(medium, body.measure);
  if (medium?.kind === "water") {
    pace = wading(body, context.entry.pose, ground, depth);
  } else if (medium !== undefined) {
    sink = depth;
    pace = humanMediumTerrainPace(medium.kind, depth);
  }
  const hold: number = medium?.kind === "mud" ? (medium.hold ?? 0) : 0;
  AutoMovieMotionHumanRefusal.Bound.within("medium.hold", hold, 0, 2, "s");

  // The wind's lean: gravity's moment about the ankles balances the wind's.
  const weight: number = body.profile.mass * AutoMovieEngineGravity.STANDARD;
  const push: IAutoMovieVector3 =
    wind === undefined ? { x: 0, y: 0, z: 0 } : { ...wind, y: 0 };
  const force: number = AutoMovieEngineVector3.length(push);
  const limit: number =
    (weight * body.measure.footLength) / 2 / body.measure.hipHeight;
  if (force > limit)
    throw new AutoMovieMotionHumanRefusal({
      kind: "base",
      axis: "wind",
      value: force,
      feasible: { kind: "range", minimum: 0, maximum: limit, unit: "N" },
      reason:
        "a steady wind this strong moves the pressure centre past the toes",
      fix: "stage it as a gust answered by a perturbation's capture step",
    });
  const lean: number = Math.atan(force / weight);
  const into: IAutoMovieVector3 =
    force === 0
      ? { x: 0, y: 0, z: 0 }
      : AutoMovieEngineVector3.scale(push, -1 / force);

  const walked: IAutoMovieMotionHumanActionPlan = plan(pace);
  const leftPlants: IAutoMovieMotionHumanContactWindow[] = [];
  const rightPlants: IAutoMovieMotionHumanContactWindow[] = [];
  for (const window of walked.contacts)
    if (window.kind === "plant" && window.part === "leftFoot")
      leftPlants.push(window);
    else if (window.kind === "plant" && window.part === "rightFoot")
      rightPlants.push(window);
  const surface: number = ground + depth;

  // A foot stuck in mud halts the walk for the hold at each toe-off while it
  // is pulled free: the walk's own clock pauses there, so both feet stay
  // where they are and the body waits.
  const offs: number[] = (hold === 0 ? [] : [...leftPlants, ...rightPlants])
    .map(
      (window: IAutoMovieMotionHumanContactWindow): number =>
        window.end * walked.end,
    )
    .filter((off: number): boolean => off < walked.end - 1e-9)
    .sort((a: number, b: number): number => a - b);
  const duration: number = walked.end + offs.length * hold;
  const { walk: walkTime, film: filmTime } = prepareHeldClock(offs, hold);
  // The wind's lean as the trunk's pitch and roll take it, degrees.
  const windward: number = lean / AutoMovieEngineQuaternion.DEG2RAD;
  const hipsRest: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.hips]!;
  // What a lifted foot rises by at the top of its swing.
  const lift: number = sink + HUMAN_MEDIUM_WALK_DATA_CLEARANCE;
  const unloaded: (
    hip: IAutoMovieVector3,
    goal: IAutoMovieHumanLimbGoal,
    weight?: number,
  ) => IAutoMovieHumanLimbGoal = prepareUnloadedFoot(body);
  const tiltOf: (
    hip: IAutoMovieVector3,
    ankle: IAutoMovieVector3,
    facing: IAutoMovieVector3,
  ) => number = prepareShankTilt(body);
  // The hands held above the surface, clear of the chest by an upper arm, when
  // the water is hip deep.
  const armsUp: boolean =
    medium?.kind === "water" && surface >= ground + body.measure.hipHeight;
  const above: number = surface + HUMAN_MEDIUM_WALK_DATA_ARMS_ABOVE;
  const forward: number = body.measure.chestDepth / 2 + body.measure.upperArm;
  const wade: number = Math.tan(
    HUMAN_MEDIUM_WALK_DATA_WADE_LEAN * AutoMovieEngineQuaternion.DEG2RAD,
  );
  const turnUp: (degrees: number) => IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle(UP);
  function prepareSide(
    leg: `${AutoMovieHumanSide}Leg`,
    arm: `${AutoMovieHumanSide}Arm`,
    upperArm: `${AutoMovieHumanSide}UpperArm`,
    sign: 1 | -1,
    plants: readonly IAutoMovieMotionHumanContactWindow[],
  ): ISide {
    return {
      leg,
      arm,
      upperArm,
      sign,
      hipOffset: sign * body.measure.hipHalfWidth,
      out: sign * body.measure.shoulderHalfWidth,
      planted: AutoMovieEngineKeyframeSearch.prepareFirstContaining(
        plants.map(
          (
            window: IAutoMovieMotionHumanContactWindow,
          ): AutoMovieEngineKeyframeSearch.IInterval => ({
            start: window.start,
            end: window.end,
          }),
        ),
      ),
      edge: prepareNearestEdge(plants),
      swing: sink === 0 ? undefined : prepareSwingShare(plants),
    };
  }
  const sides: ISide[] = [
    prepareSide("leftLeg", "leftArm", "leftUpperArm", 1, leftPlants),
    prepareSide("rightLeg", "rightArm", "rightUpperArm", -1, rightPlants),
  ];
  return {
    ...walked,
    end: duration,
    events: walked.events.map(
      (event: IAutoMovieMotionEvent): IAutoMovieMotionEvent => ({
        ...event,
        time: filmTime(event.time, false),
      }),
    ),
    contacts: walked.contacts.map(
      (
        window: IAutoMovieMotionHumanContactWindow,
      ): IAutoMovieMotionHumanContactWindow => ({
        ...window,
        start: filmTime(window.start * walked.end, false) / duration,
        end: filmTime(window.end * walked.end, true) / duration,
      }),
    ),
    posture: (t: number): IAutoMovieMotionHumanPosture => {
      const walkT: number = walkTime(t);
      const posture: IAutoMovieMotionHumanPosture = walked.posture(walkT);
      const ratio: number = walkT / walked.end;
      const limbs: IAutoMovieMotionHumanPosture["limbs"] = { ...posture.limbs };
      const facing: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
        turnUp(posture.yaw),
        { x: 0, y: 0, z: 1 },
      );
      const left: IAutoMovieVector3 = AutoMovieEngineVector3.cross(
        UP,
        facing,
      );
      const pelvis: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        posture.root,
        // As the wind leans the body.
        AutoMovieEngineQuaternion.rotateVector(
          humanPostureHeading({
            ...posture,
            pitch:
              posture.pitch +
              windward * AutoMovieEngineVector3.dot(into, facing),
            roll:
              posture.roll -
              windward * AutoMovieEngineVector3.dot(into, left),
          }),
          hipsRest,
        ),
      );
      for (const side of sides) {
        const goal: IAutoMovieHumanLimbGoal | undefined = limbs[side.leg];
        if (goal === undefined) continue;
        const swing: number = side.swing === undefined ? 0 : side.swing(ratio);
        const rise: number = lift * Math.sin(Math.PI * swing);
        const point: IAutoMovieVector3 = {
          ...goal.point,
          y: goal.point.y + rise,
        };
        // The lifted foot turns with its shank, so the ankle keeps its angle.
        const hip: IAutoMovieVector3 = AutoMovieEngineVector3.add(
          pelvis,
          AutoMovieEngineVector3.scale(left, side.hipOffset),
        );
        const tilt: number =
          tiltOf(hip, point, facing) - tiltOf(hip, goal.point, facing);
        const lifted: IAutoMovieHumanLimbGoal = {
          ...goal,
          point,
          bend: { ...goal.bend, y: goal.bend.y + rise },
          ...(goal.rotation === undefined
            ? {}
            : {
                rotation: AutoMovieEngineQuaternion.multiply(
                  AutoMovieEngineQuaternion.prepareAxisAngle(left)(tilt),
                  goal.rotation,
                ),
              }),
        };
        // A foot no plant holds bears nothing: its ankle stays within
        // what a weightless ankle reaches.
        const bearing: boolean = side.planted(ratio) !== undefined;
        // Eased over `EASE` seconds from each plant's edge, so the foot
        // turns into and out of its plants without a jump.
        const edge: number = side.edge(ratio);
        limbs[side.leg] = bearing
          ? lifted
          : unloaded(
              hip,
              lifted,
              Math.min(1, (edge * walked.end) / HUMAN_MEDIUM_WALK_DATA_EASE),
            );
      }
      if (armsUp)
        for (const side of sides) {
          // Held forward of the chest the trunk's wading lean carries
          // forward at the hands' height, clear of it by an upper arm.
          const waist: number = posture.root.y + hipsRest.y;
          const ahead: number = forward + Math.max(0, above - waist) * wade;
          const hand: IAutoMovieVector3 = AutoMovieEngineVector3.add(
            AutoMovieEngineVector3.add(
              posture.root,
              AutoMovieEngineVector3.scale(facing, ahead),
            ),
            AutoMovieEngineVector3.scale(left, 1.5 * side.out),
          );
          limbs[side.arm] = {
            point: { ...hand, y: above },
            bend: {
              ...AutoMovieEngineVector3.add(
                hand,
                AutoMovieEngineVector3.scale(left, side.out),
              ),
              y: above,
            },
          };
        }
      // Wading bends the trunk forward over the hips; the wind leans the
      // whole body about its feet, which the root's turn about the
      // skeleton's origin on the ground gives.
      const spine: readonly [number, number, number] = posture.joints.spine ?? [
        0, 0, 0,
      ];
      const joints: IAutoMovieMotionHumanPosture["joints"] = {
        ...posture.joints,
      };
      if (medium?.kind === "water")
        joints.spine = [
          spine[0] + HUMAN_MEDIUM_WALK_DATA_WADE_LEAN,
          spine[1],
          spine[2],
        ];
      // The arm on the windward side, which the lean brings in over its
      // thigh, abducts by the lean, so it hangs plumb clear of the leg.
      if (force > 0)
        for (const side of sides) {
          const arm: readonly [number, number, number] | undefined =
            joints[side.upperArm];
          if (arm === undefined) continue;
          const outward: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
            left,
            side.sign,
          );
          joints[side.upperArm] = [
            arm[0],
            arm[1] +
              windward * Math.max(0, AutoMovieEngineVector3.dot(outward, into)),
            arm[2],
          ];
        }
      return {
        ...posture,
        joints,
        pitch:
          posture.pitch + windward * AutoMovieEngineVector3.dot(into, facing),
        roll: posture.roll - windward * AutoMovieEngineVector3.dot(into, left),
        limbs,
      };
    },
  };
}
