import {
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryRigOperations as Rig,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieConstraintError,
  IAutoMovieHumanoidRetargetProps,
  IAutoMovieMotion,
  IAutoMoviePlantChain,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IRetargetRig } from "./IRetargetRig";
import { NOOP_EPSILON } from "./NOOP_EPSILON";
import { contactSiteChain } from "./contactSiteChain";

/** Hold planted feet at onset and track each covered hand key independently. */
export function pinRetargetLimb(
  request: IAutoMovieHumanoidRetargetProps,
  source: IRetargetRig,
  target: IRetargetRig,
  carried: IAutoMovieMotion,
  rootScale: number,
  warnings: IAutoMovieConstraintError[],
  errors: IAutoMovieConstraintError[],
): IAutoMovieMotion {
  const { motion, contacts = {} } = request;
  const tolerance = contacts.tolerance ?? 0.02;
  const budget = tolerance * rootScale;
  const pins: (Map<Bone, { chain: IAutoMoviePlantChain; point: IAutoMovieVector3 }> | undefined)[] =
    new Array(motion.keyframes.length);
  const pinAt = (index: number) => (pins[index] ??= new Map());
  const frames: ReturnType<IRetargetRig["frames"]>[] = [];
  function read(i: number, bone: Bone): IAutoMovieVector3 {
    return (frames[i] ??= source.frames(motion.keyframes[i]!.pose)).get(
      bone,
    )!.position;
  }
  function available(chain: IAutoMoviePlantChain): boolean {
    return [chain.upper, chain.lower, chain.effector].every((bone) =>
      source.description.boneMap[bone] && target.description.boneMap[bone]);
  }
  const sites = new Set(
    contacts.sites?.map(({ site }) => contactSiteChain(site).effector),
  );
  for (const site of ["ballLeft", "ballRight"] as const) {
    const chain = contactSiteChain(site);
    const foot = chain.effector;
    if (sites.has(foot) || !available(chain)) continue;
    if (contacts.plants !== undefined) {
      for (const { foot: name, start, release } of contacts.plants) {
        if (name !== foot) continue;
        const first = motion.keyframes.findIndex((key) => key.time === start);
        const point = V.scale(read(first, foot), rootScale);
        for (
          let i = first;
          i < pins.length && motion.keyframes[i]!.time < (release ??
          Infinity);
          ++i
        )
          pinAt(i).set(foot, { chain, point });
      }
      continue;
    }
    const speed = contacts.plantSpeed ?? 0.15;
    const ground = contacts.groundY ?? source.floor;
    let previous: IAutoMovieVector3 | undefined;
    let anchor: IAutoMovieVector3 | undefined;
    for (let i = 0; i < motion.keyframes.length; ++i) {
      const key = motion.keyframes[i]!;
      const point = read(i, foot);
      const y = typeof ground === "function"
        ? ground(point.x, point.z)
        : ground;
      // Reject binary64 overflow in sampled terrain height.
      if (Math3.overflowsBinary64(y)) {
        errors.push({
          domain: "constraint",
          kind: "range",
          severity: "error",
          path: "$input.contacts.groundY",
          location: { filmTime: key.time },
          value: y,
          reason: "The sampled ground height is not finite.",
          expected: "A finite height at the source foot",
          fix: "Check terrain coverage along the source motion.",
        });
        return carried;
      }
      const grounded = Math.abs(point.y - y) <= tolerance;
      if (
        grounded &&
        previous &&
        V.distance(previous, point) <= speed * (key.time -
        motion.keyframes[i - 1]!.time)
      ) {
        if (!anchor) {
          anchor = V.scale(previous, rootScale);
          pinAt(i - 1).set(foot, { chain, point: anchor });
        }
        pinAt(i).set(foot, { chain, point: anchor });
      } else anchor = undefined;
      previous = grounded ? point : undefined;
    }
  }
  for (const { upper, lower, hand, start, end } of contacts.hands ?? []) {
    const chain = { upper, lower, effector: hand };
    if (!available(chain)) continue;
    for (let i = 0; i < motion.keyframes.length; ++i) {
      const time = motion.keyframes[i]!.time;
      if (time >= start && time <= end)
        pinAt(i).set(hand, { chain, point: V.scale(read(i, hand), rootScale) });
    }
  }
  const worst = new Map<Bone, IAutoMovieConstraintError>();
  const keyframes = carried.keyframes.map((key, i) => {
    const goals = pins[i];
    if (!goals?.size) return key;
    let pose = key.pose;
    let resolved = target.frames(pose);
    for (const [bone, { chain, point }] of goals) {
      if (V.distance(point, resolved.get(bone)!.position) <= NOOP_EPSILON)
        continue;
      pose = Rig.prepareFitChainToTarget({
        skeleton: request.target, topology: target.topology, pose, chain,
        jointAxes: target.description.jointAxes, restFrames: target.description.restFrames,
        referencePose: key.pose,
      })(point);
      resolved = target.frames(pose);
    }
    for (const [bone, { point }] of goals) {
      const miss = V.distance(point, resolved.get(bone)!.position);
      if (miss - budget <= (worst.get(bone)?.overshoot ?? 0)) continue;
      worst.set(bone, {
        domain: "constraint", kind: "physics", severity: "warning",
        path: "$input.motion.keyframes[" + i + '].pose.joints["' + bone + '"]',
        value: miss, overshoot: miss - budget, location: { filmTime: key.time },
        reason: "The limb misses its mapped source contact.",
        expected: "A residual at most " + budget,
        fix: "Move the target rig closer to the contact or adjust the limb reach.",
      });
    }
    return { ...key, pose };
  });
  warnings.push(...worst.values());
  return { ...carried, keyframes };
}
