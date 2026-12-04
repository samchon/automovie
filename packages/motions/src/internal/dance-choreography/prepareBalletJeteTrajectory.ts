import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBallet,
  IAutoMovieMotionHumanDanceBeats,
  IAutoMovieMotionHumanDanceTrajectory,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanPosture,
  AutoMovieHumanSide,
  IAutoMovieMotionHumanFrame,
  IAutoMovieVector3,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanDanceFootKey,
} from "@automovie/interface";
import {
  AutoMovieEngineGravity,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineVector3,
  AutoMovieEngineBoneIndex,
} from "@automovie/engine";

import { AutoMovieMotionHumanFrame } from "../../authoring/AutoMovieMotionHumanFrame";
import { danceGrooveSetupEnd } from "./danceGrooveSetupEnd";
import { BALLET_JETE_PUSH } from "./BALLET_JETE_PUSH";
import { balletPositionsHips } from "./balletPositionsHips";
import { BALLET_JETE_SINK } from "./BALLET_JETE_SINK";
import { balletPositionsDrop } from "./balletPositionsDrop";
import { BALLET_JETE_LAND } from "./BALLET_JETE_LAND";
import { BALLET_JETE_APEX } from "./BALLET_JETE_APEX";
import { BALLET_JETE_ABSORB } from "./BALLET_JETE_ABSORB";
import { BALLET_JETE_TRAVEL } from "./BALLET_JETE_TRAVEL";
import { BALLET_JETE_OPEN } from "./BALLET_JETE_OPEN";
import { HumanFootRotation } from "../../posture/internal/HumanFootRotation";
import { BALLET_JETE_POINT } from "./BALLET_JETE_POINT";
import { BALLET_POSITIONS_FOURTH } from "./BALLET_POSITIONS_FOURTH";
import { prepareBalletPositionsRisen } from "./prepareBalletPositionsRisen";
import { prepareExerciseKeyFrom } from "../exercise-keys/prepareExerciseKeyFrom";

/**
 * The trajectory of a grand jeté.
 * Parameter context: The action's context.
 * Parameter beats: The beat clock.
 * Returns: The trajectory.
 */
export function prepareBalletJeteTrajectory(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanBallet.IParams>,
  beats: IAutoMovieMotionHumanDanceBeats,
): IAutoMovieMotionHumanDanceTrajectory {
  const p: IAutoMovieMotionHumanBallet.IParams = context.params;
  const body: IAutoMovieMotionHumanBody = context.body;
  const entry: IAutoMovieMotionHumanPosture = context.entry.posture;
  const g: number = AutoMovieEngineGravity.STANDARD;
  const l: number = body.measure.hipHeight;
  const leg: number = 0.98 * (body.measure.thigh + body.measure.shank);
  const leading: AutoMovieHumanSide = p.side ?? "right";
  const other: AutoMovieHumanSide = leading === "left" ? "right" : "left";
  const split: number = p.split ?? 150;
  const yaw: number = entry.yaw;
  const frame: IAutoMovieMotionHumanFrame.IFloor =
    AutoMovieMotionHumanFrame.floor(entry.root, yaw);
  const forward: IAutoMovieVector3 = frame.forward;
  const left: IAutoMovieVector3 = frame.direction({ x: 1, y: 0, z: 0 });
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();

  // Timing: plié, push, flight, landing, closing.
  const take: number = danceGrooveSetupEnd(beats);
  const push: number = Math.min(BALLET_JETE_PUSH, 0.5 * take);

  // The hips: over the supporting foot in plié, up to the take-off
  // point, ballistic, then down into the landing's plié.
  const standing: IAutoMovieVector3 = balletPositionsHips(body, entry);
  const sink: number = BALLET_JETE_SINK * balletPositionsDrop(body);
  const base: IAutoMovieVector3 = context.entry.feet[other].ankle;
  const crouched: IAutoMovieVector3 = {
    x: base.x,
    y: standing.y - sink,
    z: base.z,
  };
  const taken: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    { x: base.x, y: standing.y, z: base.z },
    AutoMovieEngineVector3.scale(forward, 0.1 * l),
  );
  // The flight: up APEX from the take-off and down to the height at
  // which the leading leg, LAND degrees ahead, meets the floor.
  const half: number = Math.abs(
    body.rest[AutoMovieEngineBoneIndex.leftUpperLeg]!.x,
  );
  const drop: number =
    body.rest[AutoMovieEngineBoneIndex.hips]!.y -
    body.rest[AutoMovieEngineBoneIndex.leftUpperLeg]!.y;
  const floor: number = context.entry.feet[leading].ankle.y;
  const down: number = floor + leg * Math.cos((BALLET_JETE_LAND * Math.PI) / 180) + drop;
  const lift: number = Math.sqrt(2 * g * BALLET_JETE_APEX * l);
  const flight: number =
    (lift + Math.sqrt(lift * lift + 2 * g * Math.max(0, taken.y - down))) / g;
  const land: number = take + flight;
  const settled: number = land + BALLET_JETE_ABSORB;
  const end: number = settled + beats.period;
  const vx: number = (BALLET_JETE_TRAVEL * l) / flight;
  const velocity: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    AutoMovieEngineVector3.scale(forward, vx),
    { x: 0, y: lift, z: 0 },
  );
  function ballistic(t: number): IAutoMovieVector3 {
    const s: number = t - take;
    return AutoMovieEngineVector3.add(taken, {
      x: velocity.x * s,
      y: lift * s - 0.5 * g * s * s,
      z: velocity.z * s,
    });
  }
  const landed: IAutoMovieVector3 = ballistic(land);
  const landing: IAutoMovieVector3 = {
    x: velocity.x,
    y: -lift,
    z: velocity.z,
  };
  const absorbed: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    { ...landed, y: landed.y - sink },
    AutoMovieEngineVector3.scale(forward, 0.1 * l),
  );
  const pushing: (t: number) => IAutoMovieVector3 = prepareHermite(
    crouched,
    AutoMovieEngineVector3.create(),
    taken,
    velocity,
    take - push,
    take,
  );
  const absorbing: (t: number) => IAutoMovieVector3 = prepareHermite(
    landed,
    landing,
    absorbed,
    AutoMovieEngineVector3.create(),
    land,
    settled,
  );
  const crouching: (s: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(standing, crouched);
  const rising: (s: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(absorbed, {
      ...absorbed,
      y: absorbed.y + sink,
    });
  function hips(t: number): IAutoMovieVector3 {
    if (t <= take - push) return crouching(share(t / (take - push)));
    if (t <= take) return pushing(t);
    if (t <= land) return ballistic(t);
    if (t <= settled) return absorbing(t);
    return rising(share((t - settled) / (end - settled)));
  }

  // The legs in flight: from the hip joints along their angles.
  function joint(side: AutoMovieHumanSide, t: number): IAutoMovieVector3 {
    return AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.add(
        hips(t),
        AutoMovieEngineVector3.scale(left, side === "left" ? half : -half),
      ),
      { x: 0, y: -drop, z: 0 },
    );
  }
  const apex: number = (take + land) / 2;
  const top: number = split / 2;
  function angle(front: boolean, t: number): number {
    const u: number = (t - take) / (apex - take);
    if (t <= apex)
      return (
        BALLET_JETE_OPEN +
        (top - BALLET_JETE_OPEN) * share(Math.max(0, Math.min(1, u)))
      );
    // The leading leg reaches down to land; the other stays extended
    // behind at the split's half through the landing, as a grand jeté
    // lands in arabesque, and closes from there to fourth behind over the
    // give and the closing beat: closed to `OPEN` by the landing, its
    // pointed foot reached the floor as the knee gave.
    return front
      ? top +
          (BALLET_JETE_LAND - top) *
            share(Math.max(0, Math.min(1, (t - apex) / (land - apex))))
      : top;
  }
  function airborne(
    side: AutoMovieHumanSide,
    t: number,
  ): IAutoMovieMotionHumanFoot.IPlacement {
    const front: boolean = side === leading;
    const a: number = angle(front, t);
    const r: number = (a * Math.PI) / 180;
    const direction: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.scale(forward, (front ? 1 : -1) * Math.sin(r)),
      { x: 0, y: -Math.cos(r), z: 0 },
    );
    const ankle: IAutoMovieVector3 = AutoMovieEngineVector3.add(
      joint(side, t),
      AutoMovieEngineVector3.scale(direction, leg),
    );
    return {
      ankle,
      rotation: HumanFootRotation(yaw, front ? a - BALLET_JETE_POINT : -a - BALLET_JETE_POINT),
    };
  }

  // The landing foot flat beneath the landed leg; the other closes behind.
  const touch: IAutoMovieMotionHumanFoot.IPlacement = {
    ankle: { ...airborne(leading, land).ankle, y: floor },
    rotation: HumanFootRotation(yaw, 0),
  };
  const behind: IAutoMovieMotionHumanFoot.IPlacement = {
    ankle: AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.add(
        touch.ankle,
        AutoMovieEngineVector3.scale(
          forward,
          -BALLET_POSITIONS_FOURTH * body.measure.footLength,
        ),
      ),
      AutoMovieEngineVector3.scale(
        left,
        (leading === "left" ? -1 : 1) * 2 * half,
      ),
    ),
    rotation: HumanFootRotation(yaw, 0),
  };
  const risen: ReturnType<typeof prepareBalletPositionsRisen> =
    prepareBalletPositionsRisen(body, other, stood(other).place);
  function ball(t: number): IAutoMovieMotionHumanFoot.IPlacement {
    return risen(
      t <= take - push ? 0 : share(Math.min(1, (t - (take - push)) / push)),
    );
  }
  function stood(
    side: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanDanceFootKey {
    return {
      time: 0,
      leave: 0.4 * (take - push),
      place: {
        ankle: context.entry.feet[side].ankle,
        rotation: context.entry.feet[side].rotation,
      },
      bears: true,
      clearance: 0,
    };
  }
  const blend: number = 0.15 * flight;
  const arms: IAutoMovieMotionHumanPosture["joints"] = prepareExerciseKeyFrom(
    body,
  )(
    { pitch: -5 },
    {},
    leading === "left"
      ? { shoulder: 110, raise: 20, elbow: 10 }
      : { shoulder: 10, raise: 85, elbow: 10 },
    leading === "left"
      ? { shoulder: 10, raise: 85, elbow: 10 }
      : { shoulder: 110, raise: 20, elbow: 10 },
  ).joints;
  const leadingKeys: IAutoMovieMotionHumanDanceFootKey[] = [
    stood(leading),
    {
      time: take,
      leave: land - blend,
      place: airborne(leading, take),
      bears: false,
      clearance: 0.05 * l,
      hold: (t: number): IAutoMovieMotionHumanFoot.IPlacement =>
        airborne(leading, t),
    },
    { time: land, leave: end, place: touch, bears: true, clearance: 0 },
  ];
  const otherKeys: IAutoMovieMotionHumanDanceFootKey[] = [
    { ...stood(other), leave: take - push },
    {
      time: take - push,
      leave: take,
      place: ball(take - push),
      bears: true,
      clearance: 0,
      hold: ball,
    },
    {
      time: take + blend,
      leave: land + 0.5 * BALLET_JETE_ABSORB,
      place: airborne(other, take + blend),
      bears: false,
      clearance: 0,
      hold: (t: number): IAutoMovieMotionHumanFoot.IPlacement =>
        airborne(other, t),
    },
    {
      time: end,
      leave: end,
      place: behind,
      bears: true,
      clearance: 0.05 * l,
    },
  ];
  return {
    end: end,
    left: leading === "left" ? leadingKeys : otherKeys,
    right: leading === "left" ? otherKeys : leadingKeys,
    hips,
    yaw: (): number => yaw,
    joints: (): IAutoMovieMotionHumanPosture["joints"] => arms,
    instants: [
      { name: "push", time: take - push },
      { name: "takeoff", time: take },
      { name: "apex", time: apex },
      { name: "landing", time: land },
      { name: "relax", time: settled },
    ],
  };
}

/**
 * Prepare a cubic Hermite between two points with their velocities over a
 * span, read at a second.
 */
function prepareHermite(
  a: IAutoMovieVector3,
  va: IAutoMovieVector3,
  b: IAutoMovieVector3,
  vb: IAutoMovieVector3,
  start: number,
  end: number,
): (t: number) => IAutoMovieVector3 {
  const d: number = end - start;
  return (t: number): IAutoMovieVector3 => {
    const s: number = Math.max(0, Math.min(1, (t - start) / d));
    const h00: number = 2 * s * s * s - 3 * s * s + 1;
    const h10: number = s * s * s - 2 * s * s + s;
    const h01: number = -2 * s * s * s + 3 * s * s;
    const h11: number = s * s * s - s * s;
    return AutoMovieEngineVector3.add(
      AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.scale(a, h00),
        AutoMovieEngineVector3.scale(va, h10 * d),
      ),
      AutoMovieEngineVector3.add(
        AutoMovieEngineVector3.scale(b, h01),
        AutoMovieEngineVector3.scale(vb, h11 * d),
      ),
    );
  };
}
