import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreFilmTolerance,
  AutoMovieCoreKeyframeSearch,
  AutoMovieCoreKinematics,
  AutoMovieCorePhysics,
  AutoMovieCoreQuaternion,
  AutoMovieCoreRigidTransform,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanJacobian,
  IAutoMovieMotionHumanPosture,
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { closeHumanArmPaceDuration } from "../../arm-trajectory/timing/closeHumanArmPaceDuration";
import { prepareHumanBodyFitFit } from "../../body-fit/prepareHumanBodyFitFit";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import { turnHumanPosture } from "../../body-kinematics/turnHumanPosture";
import { prepareHumanCollidersPlaced } from "../../collider-placement/prepareHumanCollidersPlaced";
import { HumanHandShape } from "../../hand-kinematics/presets/HumanHandShape";
import { prepareOffset } from "../../hand-placement/human-hand/prepareOffset";
import { prepareViaPoints } from "../../pose/prepareViaPoints";
import { straight } from "../../reach/straight";
import { UP } from "../../reference-frames/UP";
import { prepareHumanMountRiderClosed } from "../../rider-placement/mount-transfers/prepareHumanMountRiderClosed";
import { prepareHumanMountRiderGrip } from "../../rider-placement/mount-transfers/prepareHumanMountRiderGrip";
import { prepareAuthoredHumanTrunkPose } from "../../trunk-pose/prepareAuthoredHumanTrunkPose";
import type { IHumanAidWalkGripHand } from "./IHumanAidWalkGripHand";
import type { IHumanAidWalkGripStation } from "./IHumanAidWalkGripStation";
import { GRIP_GAP } from "./humanAidWalkGripFit-operations/GRIP_GAP";
import { prepareHumanAidWalkGripTarget } from "./prepareHumanAidWalkGripTarget";
import { prepareHumanCuffArmCurve } from "./prepareHumanCuffArmCurve";

/** Measure the standing insertion on a normalized clock before staging the aid. */
export function prepareHumanAidWalkCuff(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  handle: IAutoMovieAffordance,
  cuff: IAutoMovieAffordance,
  shapes: readonly IAutoMoviePhysicalShape[],
  opening: IHumanAidWalkGripStation,
): number | undefined;
/**
 * Solve a forearm crutch in its own moving frame. The wrist lies on the
 * grip and the elbow lies one forearm length along the ray through the
 * opening. Fit the spine, shoulder girdle and carrying arm, opening the
 * free shoulder for clearance. Preserve the solved root and both legs.
 */
export function prepareHumanAidWalkCuff(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  handle: IAutoMovieAffordance,
  cuff: IAutoMovieAffordance,
  shapes: readonly IAutoMoviePhysicalShape[],
  stations: readonly Station[],
  sample: (time: number) => Station,
): ICuff | undefined;
export function prepareHumanAidWalkCuff(
  body: IAutoMovieMotionHumanBody,
  side: AutoMovieHumanSide,
  handle: IAutoMovieAffordance,
  cuff: IAutoMovieAffordance,
  shapes: readonly IAutoMoviePhysicalShape[],
  ...input: [IHumanAidWalkGripStation] | [readonly Station[], (
    time: number,
  ) => Station]
): ICuff | number | undefined {
  const measuring = input.length === 1;
  const stations = measuring ? [{ ...input[0], time: 1 }] : input[0];
  const sample = measuring
    ? (time: number): Station => ({ ...input[0], time })
    : input[1];
  const radius = cuff.radius;
  if (
    (!measuring &&
    stations.length < 2) ||
    radius === undefined ||
    radius <= 0 ||
    shapes.length === 0
  )
    return undefined;
  const frame = stations[0]!.frame;
  const centreGrip = AutoMovieCoreRigidTransform.preparePoint(frame)(
    handle.frame.translation,
  );
  const distances = shapes.map((shape) =>
    AutoMovieCorePhysics.preparePhysicalShapeSegmentDistance(shape),
  );
  const bar = distances.reduce((best, candidate) =>
    candidate(frame)(centreGrip, centreGrip) < best(frame)(centreGrip, centreGrip)
      ? candidate
      : best,
  );
  const surface = body.surfaces.regions[side === "left"
    ? "palmLeft"
    : "palmRight"];
  const contact = AutoMovieCoreKinematics.prepareResolveAutoMovieHumanoidSurfacePoint(
    surface,
  );
  const upper: AutoMovieHumanoidBone = `${side}UpperArm`;
  const lower: AutoMovieHumanoidBone = `${side}LowerArm`;
  const hand: AutoMovieHumanoidBone = `${side}Hand`;
  const shoulder: AutoMovieHumanoidBone = `${side}Shoulder`;
  const arm = side === "left" ? "leftArm" : "rightArm";
  const freeArm = side === "left" ? "rightArm" : "leftArm";
  const swing = side === "left" ? "rightUpperArm" : "leftUpperArm";
  const driven: AutoMovieHumanoidBone[] = [
    "spine",
    "chest",
    shoulder,
    upper,
    lower,
    hand,
  ];
  const variables: IAutoMovieMotionHumanJacobian.IVariable[] = [];
  for (const bone of driven)
    for (const axis of [0, 1, 2] as const) {
      if (((bone === shoulder || bone === hand) && axis === 2) ||
          (bone === lower && axis === 1)) continue;
      variables.push({ kind: "angle", bone, axis });
    }
  const fit = prepareHumanBodyFitFit({ body, variables }, undefined, "support");
  const resolve = prepareResolveHumanPosture(body);
  const hold = prepareHumanMountRiderGrip(body, side);
  const close = prepareHumanMountRiderClosed(body, side, shapes, true);
  const palm = prepareOffset(body, side, "palm")();
  const centre = cuff.frame.translation;
  const normal = AutoMovieCoreQuaternion.rotateVector(cuff.frame.rotation, UP);
  const authored = prepareAuthoredHumanTrunkPose(body);
  const curve = prepareHumanCuffArmCurve(body, side);
  const parts = body.colliders.bones.filter((bone) =>
    bone.startsWith(side) && /UpperArm|LowerArm|Hand|Thumb|Index|Middle|Ring|Little/.test(bone),
  );
  const bones = preparePoseBones(body, [hand, lower, surface.bone, ...parts]);
  const colliders = prepareHumanCollidersPlaced(body, parts, (segment) =>
    segment.shapes.flatMap((shape) =>
      shapes.map((other) =>
        AutoMovieCorePhysics.preparePhysicalShapePairDistance(shape, other),
      ),
    ),
  );
  const free = Math.max(
    0,
    ((handle.length ?? 0) - body.measure.handBreadth) / 2,
  );
  const offsets = free === 0
    ? [0]
    : [0, -1, 1, -2, 2, -3, 3].map((n) => free * n / 3);
  const ordered = stations.slice().sort((a, b) => a.time - b.time);
  const observed = new Map(ordered.map((point) => [point.time, point]));
  function at(time: number): Station {
    let point = observed.get(time);
    if (point === undefined) {
      point = sample(time);
      observed.set(time, point);
    }
    return point;
  }
  // Roll toward the open fingers, testing the same angular divisions as
  // the handle fit. Price the centred placement before trying a slide.
  for (const offset of offsets)
    for (const roll of [0, 15, 30, 45, 60, 75, 90]) {
      const solution = attempt(offset, side === "right" ? -roll : roll);
      if (solution !== undefined) return solution;
    }
  return undefined;

  function relative(
    posture: Posture,
    point: IAutoMovieVector3,
  ): IAutoMovieVector3 {
    const root = turnHumanPosture(posture);
    return AutoMovieCoreRigidTransform.preparePoint(
      AutoMovieCoreRigidTransform.inverse(root),
    )(point);
  }

  function between(
    a: IKey, b: IKey, point: IAutoMovieVector3, time: number, base: Posture,
  ): Posture["joints"] {
    const d = AutoMovieCoreVector3.subtract(b.relative, a.relative);
    const squared = AutoMovieCoreVector3.dot(d, d);
    // A stance can ease under a planted aid while the aid's own clock
    // holds. Measure progress in the root frame to preserve that timing.
    const u = squared > AutoMovieCoreFilmTolerance.REFINEMENT ** 2
      ? Math.max(0, Math.min(1, AutoMovieCoreVector3.dot(
          d, AutoMovieCoreVector3.subtract(relative(base, point), a.relative),
        ) / squared))
      : (time - a.time) / (b.time - a.time);
    const joints: Posture["joints"] = { ...base.joints };
    for (const bone of driven) {
      const left = a.joints[bone]!;
      const right = b.joints[bone]!;
      joints[bone] = [
        left[0] + u * (right[0] - left[0]),
        left[1] + u * (right[1] - left[1]),
        left[2] + u * (right[2] - left[2]),
      ];
    }
    return joints;
  }

  function attempt(offset: number, angle: number): ICuff | number | undefined {
    const grip = prepareHumanAidWalkGripTarget(
      handle,
      offset,
      angle,
      palm,
      side,
    );
    const keys: IKey[] = [];
    const goals = new Map<Station, ReturnType<typeof hold>>();
    function target(station: Station): ReturnType<typeof hold> {
      let goal = goals.get(station);
      if (goal === undefined) {
        goal = hold(station.body, grip(station.frame));
        goals.set(station, goal);
      }
      return goal;
    }
    function solve(station: Station, previous?: IKey): IKey | undefined {
      const { body: base, frame, time } = station;
      const point = AutoMovieCoreRigidTransform.preparePoint(frame)(centre);
      const wrist = target(station);
      const direction = AutoMovieCoreVector3.subtract(point, wrist.point);
      const reach = AutoMovieCoreVector3.length(direction);
      if (!(reach > 0) || reach > body.measure.forearm) return undefined;
      const elbow = AutoMovieCoreVector3.addScaled(
        wrist.point,
        AutoMovieCoreVector3.normalize(direction),
        body.measure.forearm,
      );
      const start = resolve(
        previous === undefined
          ? {
              ...base,
              limbs: { ...base.limbs, [arm]: { ...wrist, bend: point } },
            }
          : base,
      );
      if (start.admission?.success === false) return undefined;
      const joints: Posture["joints"] = { ...base.joints };
      for (const j of start.pose.joints)
        joints[j.bone] = [j.flexion ?? 0, j.abduction ?? 0, j.twist ?? 0];
      if (previous !== undefined)
        for (const bone of driven) joints[bone] = previous.joints[bone]!;
      const solved = fit({
        posture: { ...base, joints, limbs: {} },
        targets: [
          { bone: hand, goal: wrist.point, rotation: wrist.rotation },
          { bone: lower, goal: elbow },
        ],
      });
      if (!solved.feasible) return undefined;
      return {
        time,
        relative: relative(base, point),
        joints: solved.posture.joints,
      };
    }
    const initial = ordered[0]!;
    const start = solve(initial);
    if (start === undefined) return undefined;
    const digits = close(initial.body, grip(initial.frame), initial.frame);
    function valid(station: Station, joints: Posture["joints"]): boolean {
      const { body: base, frame } = station;
      const wrist = target(station);
      const pose = bones(authored(base, { ...joints, ...digits }));
      const handPoint = contact(pose[AutoMovieCoreBoneIndex[surface.bone]]!);
      if (Math.abs(bar(frame)(handPoint, handPoint)) > GRIP_GAP) return false;
      const actual = pose[AutoMovieCoreBoneIndex[hand]]!;
      if (AutoMovieCoreVector3.distance(actual.worldPosition, wrist.point) >
            AutoMovieCoreFilmTolerance.SITE ||
          AutoMovieCoreQuaternion.angle(actual.worldRotation, wrist.rotation!) >
            AutoMovieCoreFilmTolerance.SITE_ATTITUDE) return false;
      // A collision-free arm may pass outside the open cuff altogether.
      const local = AutoMovieCoreRigidTransform.preparePoint(
        AutoMovieCoreRigidTransform.inverse(frame),
      );
      const w = local(actual.worldPosition);
      const e = local(pose[AutoMovieCoreBoneIndex[lower]]!.worldPosition);
      const axis = AutoMovieCoreVector3.subtract(e, w);
      const fraction = AutoMovieCoreVector3.dot(AutoMovieCoreVector3.subtract(centre, w), normal) /
        AutoMovieCoreVector3.dot(axis, normal);
      if (!(fraction >= 0 && fraction <= 1) ||
          AutoMovieCoreVector3.distance(AutoMovieCoreVector3.addScaled(w, axis, fraction), centre) > radius!)
        return false;
      for (const segment of colliders(pose))
        for (const distance of segment.prepared)
          if (distance(segment.pose, frame) < -AutoMovieCoreFilmTolerance.RIGID)
            return false;
      return true;
    }
    if (!valid(initial, start.joints)) return undefined;
    const length = handle.length;
    const diameter = handle.aperture;
    if (!length || !diameter) return undefined;
    const entry = at(0).body;
    const from = resolve(entry).pose;
    const beginning = bones(from);
    const toWorld = AutoMovieCoreRigidTransform.preparePoint(initial.frame);
    const toLocal = AutoMovieCoreRigidTransform.preparePoint(
      AutoMovieCoreRigidTransform.inverse(initial.frame),
    );
    const wrist = target(initial);
    const elbow = AutoMovieCoreVector3.addScaled(
      wrist.point,
      AutoMovieCoreVector3.normalize(
        AutoMovieCoreVector3.subtract(toWorld(centre), wrist.point),
      ),
      body.measure.forearm,
    );
    const flat = HumanHandShape(side, "flat");
    const curled = HumanHandShape(side, "relaxed");
    const route: Posture["joints"][] = [{ ...start.joints, ...digits }];
    // Allow a full grip length for the open fingers beyond the cuff lip.
    const outside = (side === "right" ? -1 : 1) * (length + radius!);
    const r = diameter / 2;
    // Reverse the insertion. Lift the open palm, clear the mouth, pass
    // around the end of the bar and unroll on the outside of the shaft.
    // Keep the bar-relative orientation until the fingers have passed.
    for (const [x, y, z, freeWrist, fingers] of [
      [0, r, r, false, flat],
      [0, diameter, 2 * radius!, false, flat],
      [outside, diameter, 2 * radius!, false, curled],
      [outside, 0, -length / 2, false, curled],
      [outside / 2, radius! - r, -length / 2, true, curled],
    ] as const) {
      const shift = (p: IAutoMovieVector3): IAutoMovieVector3 =>
        toWorld(AutoMovieCoreVector3.add(toLocal(p), { x, y, z }));
      const seed = { ...route[route.length - 1]!, ...fingers };
      if (freeWrist)
        for (const bone of driven) seed[bone] = entry.joints[bone] ?? [0, 0, 0];
      const waypoint = fit({
        posture: { ...initial.body, joints: seed, limbs: {} },
        targets: [
          freeWrist
            ? {
                bone: hand,
                goal: shift(
                  beginning[AutoMovieCoreBoneIndex[hand]]!.worldPosition,
                ),
              }
            : { bone: hand, goal: shift(wrist.point), rotation: wrist.rotation },
          {
            bone: lower,
            goal: shift(
              freeWrist
                ? beginning[AutoMovieCoreBoneIndex[lower]]!.worldPosition
                : elbow,
            ),
          },
        ],
      });
      if (!waypoint.feasible) return undefined;
      route.push(waypoint.posture.joints);
    }
    const entryJoints = { ...entry.joints };
    for (const j of from.joints)
      entryJoints[j.bone] =
      [j.flexion ?? 0, j.abduction ?? 0, j.twist ?? 0];
    route.push(entryJoints);
    route.reverse();
    const moving = [
      ...driven,
      ...Object.keys(digits) as AutoMovieHumanoidBone[],
    ];
    const rows = route.map((joints) =>
      moving.flatMap((bone) => joints[bone] ?? [0, 0, 0]),
    );
    // A degree of finger flexion travels less than a degree of shoulder
    // swing. Divide the entry window by the longest bone travel per span.
    const frames = route.map((joints) => bones(authored(initial.body, joints)));
    const distance = [0];
    for (let i = 1; i < frames.length; i++) {
      let span = 0;
      for (const bone of parts) {
        const k = AutoMovieCoreBoneIndex[bone];
        span = Math.max(span, AutoMovieCoreVector3.distance(
          frames[i - 1]![k]!.worldPosition, frames[i]![k]!.worldPosition,
        ));
      }
      if (!(span > 0)) return undefined;
      distance.push(distance[i - 1]! + span);
    }
    const times = distance.map(
      (d) => initial.time * d / distance[distance.length - 1]!,
    );
    const path = prepareViaPoints(
      times,
      rows,
      times.map((_, i) => i === 0 || i === times.length - 1 ? "stop" : "pass"),
    );
    if (!path.success) return undefined;
    const insertion = (time: number, base: Posture): Posture["joints"] => {
      const row = path.value.at(time);
      const joints = { ...base.joints };
      for (const [index, bone] of moving.entries()) {
        const k = 3 * index;
        joints[bone] = [row[k]!, row[k + 1]!, row[k + 2]!];
      }
      return joints;
    };
    // Keep the midpoint of each clinical via span so the palm rounds the
    // bar and cuff. Fit the carrying arm in its continuous shoulder chart.
    // Differentiating the clinical angles across the pole produces a cusp.
    const knots = times.slice(1).flatMap((end, i) => [
      times[i]!,
      (times[i]! + end) / 2,
    ]);
    knots.push(initial.time);
    const opening = curve(
      knots,
      knots.map((t) => insertion(t, initial.body)),
    );
    const approach = (time: number, base: Posture): Posture["joints"] => {
      const joints = insertion(time, base);
      const a = opening.read(time);
      joints[upper] = a.upper;
      joints[lower] = a.lower;
      joints[hand] = a.hand;
      return joints;
    };
    for (let i = 1; i < times.length; i++)
      for (const u of [0, 0.25, 0.5, 0.75]) {
        const time = times[i - 1]! + u * (times[i]! - times[i - 1]!);
        const { body: base, frame } = at(time);
        const pose = bones(authored(base, approach(time, base)));
        for (const segment of colliders(pose))
          for (const distance of segment.prepared)
            if (
              distance(segment.pose, frame) <
              -AutoMovieCoreFilmTolerance.RIGID
            )
              return undefined;
      }
    if (measuring)
      return Math.max(straight(distance.at(-1)!), closeHumanArmPaceDuration(opening.duration));
    if (opening.duration > initial.time) return undefined;
    keys.push(start);
    function extend(a: IKey, end: Station): boolean {
      const b = solve(end, a);
      if (b === undefined || !valid(end, b.joints)) return false;
      for (const u of [0.5, 0.25, 0.75]) {
        const t = a.time + u * (b.time - a.time);
        const station = at(t);
        const point = AutoMovieCoreRigidTransform.preparePoint(station.frame)(
          centre,
        );
        if (valid(station, between(a, b, point, t, station.body))) continue;
        // Subdivide the failed span only. Refit its successor from the
        // inserted key to keep the same wrist and elbow branch.
        const mid = (a.time + b.time) / 2;
        if (mid === a.time || mid === b.time) return false;
        return extend(a, at(mid)) && extend(keys[keys.length - 1]!, end);
      }
      keys.push(b);
      return true;
    }
    for (const station of ordered.slice(1))
      if (!extend(keys[keys.length - 1]!, station)) return undefined;
    const segment = AutoMovieCoreKeyframeSearch.prepareSegment(
      keys.length,
      (i) => keys[i]!.time,
      "next",
    );
    return {
      hand: { side, affordance: handle, offset, angle, palm, digits },
      apply: (time, base, frame) => {
        const limbs = { ...base.limbs };
        delete limbs[arm];
        let joints: Posture["joints"];
        if (time < start.time) joints = approach(time, base);
        else {
          const i = segment(time);
          const point = AutoMovieCoreRigidTransform.preparePoint(frame)(centre);
          joints = { ...between(keys[i]!, keys[i + 1]!, point, time, base), ...digits };
        }
        // Preserve the hanging arm's clearance. The lateral bend carries
        // the free hand into the thigh unless the shoulder opens with it.
        if (limbs[freeArm] === undefined) {
          const tilt = (joints.spine?.[1] ?? 0) + (joints.chest?.[1] ?? 0)
            - (base.joints.spine?.[1] ?? 0) - (base.joints.chest?.[1] ?? 0);
          const [flexion, abduction, twist] = base.joints[swing] ?? [0, 0, 0];
          joints[swing] = [flexion, abduction + Math.abs(tilt), twist];
        }
        return { ...base, limbs, joints };
      },
    };
  }
}
type Posture = IAutoMovieMotionHumanPosture;

type Station = IHumanAidWalkGripStation & { time: number };

interface IKey {
  time: number;
  relative: IAutoMovieVector3;
  joints: Posture["joints"];
}

interface ICuff {
  hand: IHumanAidWalkGripHand;
  apply: (
    time: number,
    base: Posture,
    frame: IAutoMovieRigidTransform,
  ) => Posture;
}
