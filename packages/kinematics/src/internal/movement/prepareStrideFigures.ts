import {
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryKinematicsJointRotation as JointRot,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRotationOperations as R,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieEntity,
  IAutoMovieVector3 as Point,
  IAutoMovieMotionPose as Pose,
  IAutoMovieQuaternion as Rotation,
} from "@automovie/interface";

import type { IEntityClock } from "./IEntityClock";
import type { IStrideClock } from "./IStrideClock";
import { sampleRoute } from "./sampleRoute";
import { stanceStation } from "./stanceStation";

/** Bind foot stations before the stride fit and free limb rotations after it. */
export function prepareStrideFigures(
  source: Extract<IEntityClock["source"], { type: "legged" }>,
  clock: IStrideClock,
  rig: IAutoMovieEntity.IPrepared,
  withers: number,
  rest: IAutoMovieEntity.IPosed,
) {
  interface IFigurePose extends Pose {
    links: Partial<Record<string, Rotation>>;
  }
  type Shape = (time: number, id: string, target: ITarget) => void;
  type Turn = (time: number, pose: IFigurePose) => void;
  const shapes: Shape[] = [];
  const turns: Turn[] = [];
  const bones = new Map(rig.entity.rig.bones.map((bone) => [bone.bone, bone]));
  const feet = new Map(rig.entity.effectors.map((foot) => [foot.id, foot]));
  const phases = new Map(
    clock.strides[0]!.footfalls.map((foot) => [foot.effector, foot]),
  );
  const hind = new Set(
    source.table.limbs.filter((limb) => limb.pair === "hind").map(
      (limb) => limb.effector,
    ),
  );
  const fore = new Set(
    source.table.limbs.filter((limb) => limb.pair === "fore").map(
      (limb) => limb.effector,
    ),
  );
  const pitch = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 });
  const yaw = Q.prepareAxisAngle({ x: 0, y: 1, z: 0 });
  const euler = Q.prepareFromEuler();
  const { share } = Sampling.prepareMinimumJerk();
  const speed: number = sampleRoute(clock.route, clock.start).speed;
  if (!(speed > 0 && Number.isFinite(speed))) return null;
  function cycle(x: number): number {
    return x - Math.floor(x);
  }
  const clinicalBlenders = new Map<
    string,
    {
      readonly decompose: ReturnType<typeof JointRot.prepareDecomposeJointRotation>;
      readonly compose: ReturnType<typeof JointRot.prepareJointToQuaternionOnBasis>;
      readonly flex: (angleDeg: number) => Rotation;
      readonly locked: {
        readonly flexion: number | null;
        readonly abduction: number | null;
        readonly twist: number | null;
      };
    }
  >();
  for (const [name, bone] of bones) {
    if (bone.joint.type !== "spherical" || bone.joint.limit.type !== "clinical")
      continue;
    const { axes, limit, locked } = bone.joint;
    const c = limit.constraint;
    const lockVal = (
      axis: "flexion" | "abduction" | "twist",
    ): number | null => {
      const b = c[axis];
      if (!b || locked?.includes(axis)) return 0;
      if (b.min === b.max) return b.min;
      return null;
    };
    clinicalBlenders.set(name, {
      decompose: JointRot.prepareDecomposeJointRotation(axes),
      compose: JointRot.prepareJointToQuaternionOnBasis(axes),
      flex: Q.prepareAxisAngle(axes.flexion),
      locked: {
        flexion: lockVal("flexion"),
        abduction: lockVal("abduction"),
        twist: lockVal("twist"),
      },
    });
  }
  function flexTurn(link: string, angle: number): Rotation {
    const clinical = clinicalBlenders.get(link);
    return clinical ? clinical.flex(angle) : pitch(angle);
  }
  function blend(
    pose: IFigurePose,
    link: string,
    goal: Rotation,
    weight: number,
  ): void {
    const clinical = clinicalBlenders.get(link);
    if (clinical) {
      const from = clinical.decompose(pose.links[link] ?? Q.identity());
      const to = clinical.decompose(goal);
      pose.links[link] = clinical.compose({
        flexion: clinical.locked.flexion ?? from.flexion + (to.flexion - from.flexion) * weight,
        abduction: clinical.locked.abduction ?? from.abduction + (to.abduction - from.abduction) * weight,
        twist: clinical.locked.twist ?? from.twist + (to.twist - from.twist) * weight,
      });
      return;
    }
    pose.links[link] =
      Q.prepareSlerp(pose.links[link] ?? Q.identity(), goal)(weight);
  }
  function tilt(pose: Pose, angle: number, pivot: Point): void {
    const turn = pitch(angle);
    const root = pose.root;
    const shift = V.subtract(pivot, Q.rotateVector(turn, pivot));
    root.position = V.add(root.position, Q.rotateVector(root.rotation, shift));
    root.rotation = Q.multiply(root.rotation, turn);
  }
  // Rest slope from downward vertical. A positive rotation about X swings
  // the distal end backward, decreasing the forward slope.
  function slope(a: Point, b: Point): number {
    return Math.atan2(b.z - a.z, a.y - b.y) * R.RAD2DEG;
  }
  const lengths = new Map<string, number>();
  const stations = new Map<string, Point>();
  const slopes = new Map<string, number>();
  const bends = new Map<string, number>();
  for (const id of phases.keys()) {
    const foot = feet.get(id);
    if (!foot?.chain.length || !rest.effectors[id]) return null;
    let length: number = 0;
    let prior: number | undefined;
    for (const [i, link] of foot.chain.entries()) {
      const from = rest.links[link]?.position;
      const to = i + 1 === foot.chain.length
        ? rest.effectors[id]!.position
        : rest.links[foot.chain[i + 1]!]?.position;
      if (!from || !to) return null;
      if (!i) {
        const sole = rest.effectors[id]!.position;
        const pivot = foot.chain.length === 5 ? to : from;
        const clinical = foot.chain.every((name) => {
          const joint = bones.get(name)?.joint;
          return joint?.type === "spherical" && joint.limit.type === "clinical";
        });
        stations.set(id, {
          x: sole.x,
          y: 0,
          z: clinical ? stanceStation(from.z, pivot.z, sole.z) : from.z,
        });
      }
      const angle: number = slope(from, to);
      slopes.set(link, angle);
      if (prior !== undefined) bends.set(link, prior - angle);
      length += V.distance(from, to);
      prior = angle;
    }
    if (!(length > 0 && Number.isFinite(length))) return null;
    lengths.set(id, length);
  }
  const back: Point = { x: 0, y: withers, z: 0 };
  for (const figure of source.figures ?? []) {
    if (figure.type === "swim" || figure.type === "leap") {
      for (const [link, angles] of Object.entries(figure.turns ?? {})) {
        if (
          bones.get(link)?.joint.type !== "spherical" ||
          !angles?.every(Number.isFinite)
        )
          return null;
      }
    }
    if (figure.type === "leap") {
      const { distance, spread, height, clearance, gather, landing, shortening, pitchRate } = figure;
      if (![distance, spread, height, clearance, gather, landing, shortening, pitchRate].every(Number.isFinite) ||
          Math.min(distance, spread, height, clearance, gather, landing, shortening) < 0 ||
          gather > 1 || landing > 1 || !fore.size || !hind.size) return null;
      // Constant-speed route. y = g (half² - dt²) / 2 reaches the
      // specified clearance at both obstacle faces. Pitch about the back.
      const middle: number = clock.start + (distance + spread / 2) / speed;
      const half: number = Math.hypot(
        spread / (2 * speed),
        Math.sqrt(2 * (height + clearance) / Gravity.STANDARD),
      );
      const off: number = middle - half;
      const land: number = middle + half;
      const start: number = off - gather * clock.period;
      const end: number = land + landing * clock.period;
      if (!(start >= clock.start && end <= clock.end && off < middle && middle < land &&
          Number.isFinite(half * pitchRate) && Number.isFinite(shortening * withers))) return null;
      const folded = Object.entries(figure.turns).map(([link, angles]) => {
        const [x, y, z] = angles!;
        return { link, turn: euler({ x, y, z, order: "XYZ" }) };
      });
      shapes.push((t, id, target) => {
        if (t < start || t > end) return;
        const weight = t < off
          ? share((t - start) / (off - start))
          : t > land
            ? share((end - t) / (end - land))
            : 1;
        const sole = rest.effectors[id]!.position;
        const lift = hind.has(id)
          ? shortening * withers * share(Math.max(0, 1 - Math.abs(t - middle) / half))
          : 0;
        target.tip = V.prepareLerp(target.tip, { ...sole, y: lift })(weight);
        target.fold *= 1 - weight;
      });
      turns.push((t, pose) => {
        if (t < start || t > end) return;
        const dt: number = t - middle;
        const lift = Math.max(0, half - Math.abs(dt));
        const angle = t < off
          ? -half * share((t - start) / (off - start))
          : t > land
            ? half * share((end - t) / (end - land))
            : dt;
        tilt(pose, angle * pitchRate, back);
        pose.root.position.y += Gravity.STANDARD * lift * (half + Math.abs(dt)) / 2;
        for (const { link, turn } of folded)
          blend(pose, link, turn, share(lift / half));
      });
      continue;
    }
    const { start, end, entry, exit } = figure;
    if (!(Number.isFinite(start) && Number.isFinite(end) && entry > 0 && start + entry > start &&
          start + entry <= end - (exit ??
            0) && (exit === undefined ||
            exit > 0 && end - exit < end))) return null;
    function weight(t: number): number {
      if (t <= start) return 0;
      if (exit === undefined)
        return t >= start + entry ? 1 : share((t - start) / entry);
      if (t >= end) return 0;
      return share(Math.min(1, (t - start) / entry, (end - t) / exit));
    }
    if (figure.type === "facing") {
      const { heading } = figure;
      let angle: number;
      let pivot: Point | undefined;
      if (typeof heading === "number") angle = heading;
      else if ("pivot" in heading) {
        pivot = stations.get(heading.pivot);
        if (!pivot || !phases.has(heading.pivot) || !pivot.x) return null;
        // Align the pivot radius with the normal to the path.
        angle =
          Math.atan2(pivot.z * Math.sign(pivot.x), Math.abs(pivot.x)) * R.RAD2DEG;
      } else {
        const a = stations.get(heading.effector);
        const b = stations.get(heading.behind);
        if (!a || !b || !(b.z > a.z)) return null;
        angle = Math.atan2(a.x - b.x, b.z - a.z) * R.RAD2DEG;
      }
      if (!Number.isFinite(angle)) return null;
      shapes.push((t, id, target) => {
        const w = weight(t);
        if (!w) return;
        const sole = stations.get(id)!;
        const stride = V.subtract(target.tip, sole);
        // A planted foot moves opposite the route in the turned body frame.
        const travel = Q.rotateVector(yaw(-angle * w), stride);
        if (pivot === sole) {
          travel.x *= 1 - w;
          travel.z *= 1 - w;
        }
        target.tip = V.add(sole, travel);
      });
      turns.push((t, pose) => {
        const w = weight(t);
        if (w)
          pose.root.rotation = Q.multiply(pose.root.rotation, yaw(angle * w));
      });
    } else if (figure.type === "slide") {
      const { advance, fold = 0, lift = 0, pitch: raised = 0 } = figure;
      const sliding = new Map<string, Point>();
      if (
        !figure.effectors.length ||
        ![fold, lift, raised].every(Number.isFinite)
      )
        return null;
      for (const id of figure.effectors) {
        const length = lengths.get(id);
        if (!length || sliding.has(id)) return null;
        const amount = typeof advance === "number"
          ? advance
          : length * advance.share;
        if (!Number.isFinite(amount)) return null;
        const sole = stations.get(id)!;
        sliding.set(id, { ...sole, y: 0, z: sole.z + amount });
      }
      shapes.push((t, id, target) => {
        const w = weight(t);
        if (!w) return;
        const slide = sliding.get(id);
        if (slide) {
          target.tip = V.prepareLerp(target.tip, slide)(w);
          target.fold += w * ((feet.get(id)?.swingFold?.direction ?? 1) * fold - target.fold);
        } else target.tip.y *= 1 + w * lift;
        if (raised)
          target.tip = V.add(back, Q.rotateVector(pitch(w * raised), V.subtract(target.tip, back)));
      });
      if (raised)
        turns.push((t, pose) => tilt(pose, -raised * weight(t), back));
    } else if (figure.type === "bound") {
      const { length, lifts, fold } = figure;
      if (
        !(length > 0 &&
        Number.isFinite(length) &&
        Number.isFinite(fold) &&
        Number.isFinite(speed / length))
      )
        return null;
      for (const id of phases.keys())
        if (
        !(lifts[id]! >= 0 &&
        Number.isFinite(lifts[id]! * lengths.get(id)!))
      )
        return null;
      shapes.push((t, id, target) => {
        const w = weight(t);
        if (!w) return;
        // Two alternating half-bounds, each with a stationary stance
        // followed by a minimum-jerk transfer over one bound length.
        const u = cycle((t - start) * speed / length + (hind.has(id) ? 0.5 : 0));
        const swing = Math.max(0, 2 * u - 1);
        const lift = share(2 * Math.min(swing, 1 - swing));
        const sole = stations.get(id)!;
        const z = sole.z + length * (0.25 - u + share(swing));
        target.tip = V.prepareLerp(target.tip, { x: sole.x, y: lift * lifts[id]! * lengths.get(id)!, z })(w);
        target.fold += w * (lift * fold * (feet.get(id)?.swingFold?.direction ?? 1) - target.fold);
      });
    } else if (figure.type === "swing") {
      if (!Number.isFinite(figure.turn) || !figure.effectors.length)
        return null;
      for (const id of figure.effectors) {
        const phase = phases.get(id);
        const chain = feet.get(id)?.chain;
        if (!phase || !chain) return null;
        const offset = chain.length === 5 ? 1 : 0;
        const targets = chain.slice(offset, figure.straight ? undefined : offset + 1).map(
          (link, i) => ({
            link,
            turn: pitch(i ? -bends.get(link)! : figure.turn),
          }),
        );
        turns.push((t, pose) => {
          const u = cycle((t - clock.start) / clock.period - phase.touchdown);
          if (u <= phase.duty) return;
          const s = (u - phase.duty) / (1 - phase.duty);
          const w = weight(t) * share(2 * Math.min(s, 1 - s));
          if (w)
            for (const { link, turn } of targets) blend(pose, link, turn, w);
        });
      }
    } else {
      const { water, immersion, cycle: duration, strokes } = figure;
      const level = water - immersion - withers;
      if (
        !(duration > 0 &&
        Number.isFinite(duration) &&
        Number.isFinite(level) &&
        strokes.length)
      )
        return null;
      const rotations = new Map<string, (t: number) => Rotation>();
      for (const { joints, phase } of strokes) for (const joint of joints) {
        const { link, flexed, extended, flexion, extension } = joint;
        const slope = slopes.get(link);
        const bend = bends.get(link);
        const span = cycle(extended - flexed);
        if (rotations.has(link) || slope === undefined || (joint.angle === "included" &&
          bend === undefined) ||
            !(span > 0 &&
              extension >= flexion &&
              [phase, flexed, extended, flexion, extension].every(Number.isFinite)))
          return null;
        rotations.set(link, (t) => {
          const u = cycle((t - start) / duration - phase - flexed);
          const angle = flexion + (extension - flexion) * share(u <= span ? u / span : (1 - u) / (1 - span));
          return flexTurn(
            link,
            joint.angle === "slope"
              ? slope - angle
              : (Math.sign(bend!) || 1) * (180 - angle) - bend!,
          );
        });
      }
      for (const [link, angles] of Object.entries(figure.turns ?? {})) {
        const [x, y, z] = angles!;
        const turn = euler({ x, y, z, order: "XYZ" });
        rotations.set(link, () => turn);
      }
      turns.push((t, pose) => {
        const w = weight(t);
        if (!w) return;
        pose.root.position.y += w * (level - pose.root.position.y);
        for (const [link, read] of rotations) blend(pose, link, read(t), w);
      });
    }
  }
  return {
    foot(t: number, id: string, tip: Point, fold: number): ITarget {
      const target: ITarget = { tip: { ...tip }, fold };
      for (const shape of shapes) shape(t, id, target);
      return target;
    },
    pose(t: number, base: Pose): Pose {
      const pose: IFigurePose = {
        ...base,
        root: { ...base.root, position: { ...base.root.position } },
        links: { ...base.links },
      };
      for (const turn of turns) turn(t, pose);
      return pose;
    },
  };
}

interface ITarget {
  tip: Point;
  fold: number;
}
