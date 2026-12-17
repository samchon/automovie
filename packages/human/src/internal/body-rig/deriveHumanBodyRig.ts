import {
  AutoMovieCoreKinematics,
  AutoMovieCoreQuaternion,
} from "@automovie/core";
import type {
  AutoMovieHumanoidBone,
  AutoMovieSkinHelperBone,
  AutoMovieSkinJoint,
  AutoMovieVector3Tuple,
  IAutoMovieBone,
  IAutoMovieHelperBone,
  IAutoMovieHelperDriver,
  IAutoMovieHelperDriverPose,
  IAutoMovieHelperPose,
  IAutoMovieJointAxes,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBone,
  IAutoMovieResolvedJointAngles,
  IAutoMovieRestFrame,
  IAutoMovieVector3,
} from "@automovie/interface";

import { segmentFrameToQuaternion } from "../skin-rig/segmentFrameToQuaternion";
import { HUMAN_BODY_DRIVERS_METAHUMAN } from "./HUMAN_BODY_DRIVERS_METAHUMAN";
import { HUMAN_BODY_HELPERS_METAHUMAN } from "./HUMAN_BODY_HELPERS_METAHUMAN";
import { HUMAN_BODY_WEIGHTS_METAHUMAN } from "./HUMAN_BODY_WEIGHTS_METAHUMAN";
import type { HumanBodySegmentName } from "./HumanBodySegmentName";
import type { IHumanBodyDriverLaw } from "./IHumanBodyDriverLaw";
import type { IHumanBodyHelperLaw } from "./IHumanBodyHelperLaw";
import type { IHumanBodyRig } from "./IHumanBodyRig";
import type { IHumanBodySegment } from "./IHumanBodySegment";
import type { IHumanBodyWeightLaw } from "./IHumanBodyWeightLaw";
import type { IHumanRestMeshQuery } from "./IHumanRestMeshQuery";
import { deriveHumanBodySegments } from "./deriveHumanBodySegments";
import { prepareHumanRestMeshQuery } from "./prepareHumanRestMeshQuery";

const Q = AutoMovieCoreQuaternion;
const SIDES = ["left", "right"] as const;
const DEG: number = 180 / Math.PI;
// The six roll helpers a skin's weight evaluator still names; their weight
// joins their bone's family.
const ROLLED: ReadonlySet<string> = new Set([
  "UpperArm",
  "LowerArm",
  "UpperLeg",
]);
// Midline trunk bones whose families and companion members have no side prefix.
const CENTRAL: ReadonlyMap<string, AutoMovieSkinJoint> = new Map([
  ["Chest", "chest"],
  ["Hips", "hips"],
  ["UpperChest", "upperChest"],
]);
const CENTRAL_JOINTS: ReadonlySet<string> = new Set(CENTRAL.values());

/**
 * Derive a Human's body helper joints, their pose-space drivers and the share
 * of each segment's skin weight they carry, from MetaHuman's body rig laws
 * scaled by the Human's segments and skin.
 *
 * Each helper stands where its law places it on its segment
 * (`IHumanBodyHelperLaw`): the station scales with the segment's length and
 * the radial offset with the skin's distance from the axis along its ray, so
 * a corrective stands as deep under a thicker arm as under a thinner one. Its
 * rest axes keep their direction in segment terms, so a driver's turn and
 * scale in the helper's own axes carry over as they are.
 *
 * Each driver turns its examples' bone directions in segment terms into the
 * source bone's clinical angles through the Human's axes and rest frame, and
 * its slides into the helper parents' frames, scaled as the helpers are. Its
 * kernel is RigLogic's `exp(-d / r^2)`: the engine's `exponential` kernel with
 * a radius of `r^2` radians. The right side is the left side's mirror image:
 * places and slides reflect as points do and turns as axial vectors do.
 *
 * @param props The rest skeleton, its axes and rest frames, the rest skin and,
 *   for a synthetic body, the laws.
 */
export function deriveHumanBodyRig(props: {
  bones: readonly IAutoMovieBone[];
  restBones: readonly IAutoMovieResolvedBone[];
  jointAxes: Partial<Record<AutoMovieHumanoidBone, IAutoMovieJointAxes>>;
  restFrames: Partial<Record<AutoMovieHumanoidBone, IAutoMovieRestFrame>>;
  positions: ArrayLike<number>;
  indices: ArrayLike<number>;
  helpers?: readonly IHumanBodyHelperLaw[];
  drivers?: readonly IHumanBodyDriverLaw[];
  weights?: readonly IHumanBodyWeightLaw[];
}): IHumanBodyRig {
  const helperLaws: readonly IHumanBodyHelperLaw[] =
    props.helpers ?? HUMAN_BODY_HELPERS_METAHUMAN;
  const driverLaws: readonly IHumanBodyDriverLaw[] =
    props.drivers ?? HUMAN_BODY_DRIVERS_METAHUMAN;
  const weightLaws: readonly IHumanBodyWeightLaw[] =
    props.weights ?? HUMAN_BODY_WEIGHTS_METAHUMAN;
  const rest: Map<AutoMovieHumanoidBone, IAutoMovieResolvedBone> = new Map(
    props.restBones.map((b: IAutoMovieResolvedBone): [
      AutoMovieHumanoidBone,
      IAutoMovieResolvedBone,
    ] => [b.bone, b]),
  );
  const bones: Map<AutoMovieHumanoidBone, IAutoMovieBone> = new Map(
    props.bones.map((
      bone: IAutoMovieBone,
    ): [AutoMovieHumanoidBone, IAutoMovieBone] =>
      [bone.bone, bone],
    ),
  );
  const restOf = (bone: AutoMovieHumanoidBone): IAutoMovieResolvedBone => {
    const found: IAutoMovieResolvedBone | undefined = rest.get(bone);
    if (found === undefined)
      throw new Error(`deriveHumanBodyRig: the rest pose lacks "${bone}"`);
    return found;
  };
  const frames: Map<AutoMovieHumanoidBone, IFrame> = new Map();
  function frame(bone: AutoMovieHumanoidBone): IFrame {
    let value: IFrame | undefined = frames.get(bone);
    if (value === undefined) {
      value = frameOf(restOf(bone));
      frames.set(bone, value);
    }
    return value;
  }
  function inverseOf(value: IFrame): IAutoMovieQuaternion {
    return (value.inverse ??= Q.inverse(value.rotation));
  }
  function jointOf(bone: AutoMovieHumanoidBone): AutoMovieVector3Tuple {
    return frame(bone).position;
  }
  const decomposeHelper = AutoMovieCoreKinematics.prepareDecomposeJointRotation();

  const helpers: IAutoMovieHelperBone[] = [];
  const drivers: IAutoMovieHelperDriver[] = [];
  const segments = {} as IHumanBodyRig["segments"];
  const reflected: Map<AutoMovieHumanoidBone, number> = new Map();
  let restMeshQuery: IHumanRestMeshQuery | undefined;
  function restQuery(): IHumanRestMeshQuery {
    restMeshQuery ??= prepareHumanRestMeshQuery(props.positions, props.indices);
    return restMeshQuery;
  }
  // Reverse stations have no distal joint behind them. Intersect the
  // reflected segment with the skin once per bone. This preserves a
  // fraction of the available span even when the heel is very short.
  // See the measurement and station scaling in metahuman-body-rig.md.
  function reverseLength(seg: IHumanBodySegment): number {
    const cached: number | undefined = reflected.get(seg.bone);
    if (cached !== undefined) return cached;
    const distance: number = restQuery().cast(seg.origin, scale(seg.along, -1));
    const length: number = Math.min(seg.reference, distance);
    reflected.set(seg.bone, length);
    return length;
  }
  for (const side of SIDES) {
    const segs: Record<HumanBodySegmentName, IHumanBodySegment> =
      deriveHumanBodySegments(jointOf, side);
    segments[side] = segs;
    const names: Map<string, AutoMovieSkinHelperBone> = new Map();
    function name(suffix: string): AutoMovieSkinHelperBone {
      let value: AutoMovieSkinHelperBone | undefined = names.get(suffix);
      if (value === undefined) {
        value = `${side}${suffix}` as AutoMovieSkinHelperBone;
        names.set(suffix, value);
      }
      return value;
    }

    // Helpers, parents first.
    const placed: Map<string, IPlacedHelper> = new Map();
    const stations: Map<IHumanBodySegment, Map<number, AutoMovieVector3Tuple>> =
      new Map();
    for (const law of helperLaws) {
      const seg: IHumanBodySegment = segs[law.segment];
      const station: number = law.station *
        (law.station < 0 ? reverseLength(seg) : seg.reference);
      let position: AutoMovieVector3Tuple;
      let radial: number = 0;
      if (law.depth > 0) {
        const foot: AutoMovieVector3Tuple = along(seg, station);
        if (!restQuery().isInside(foot))
          throw new Error(
            `deriveHumanBodyRig: ${name(law.name)}'s ${law.segment} station lies outside the skin`,
          );
        const angle: number = law.angle / DEG;
        const ray: AutoMovieVector3Tuple = unit(
          add(
            scale(seg.anterior, Math.cos(angle)),
            scale(seg.outward, Math.sin(angle)),
          ),
        );
        const hit: number = restQuery().cast(foot, ray);
        if (!Number.isFinite(hit))
          throw new Error(
            `deriveHumanBodyRig: ${name(law.name)}'s ray from the ${law.segment} axis meets no skin`,
          );
        radial = law.depth * hit;
        position = add(foot, scale(ray, radial));
      } else {
        let points: Map<number, AutoMovieVector3Tuple> | undefined = stations.get(
          seg,
        );
        if (points === undefined) {
          points = new Map();
          stations.set(seg, points);
        }
        const point: AutoMovieVector3Tuple | undefined = points.get(station);
        position = point ?? along(seg, station);
        if (point === undefined) points.set(station, position);
      }
      const x: AutoMovieVector3Tuple = unit(
        fromSegment(seg, law.axes.slice(0, 3)),
      );
      const y0: AutoMovieVector3Tuple = fromSegment(seg, law.axes.slice(3, 6));
      const y: AutoMovieVector3Tuple = unit(sub(y0, scale(x, dot(x, y0))));
      const rotation: IAutoMovieQuaternion = segmentFrameToQuaternion([
        x,
        y,
        cross(x, y),
      ]);
      const parent: AutoMovieSkinJoint =
        law.parent === "bone"
          ? seg.bone
          : law.parent === "boneParent"
            ? (bones.get(seg.bone)?.parent ??
              fail(`deriveHumanBodyRig: ${seg.bone} has no parent`))
            : name(law.parent);
      const parentFrame: IFrame =
        placed.get(parent) ?? frame(parent as AutoMovieHumanoidBone);
      const inverse: IAutoMovieQuaternion = inverseOf(parentFrame);
      const local: IAutoMovieVector3 = Q.rotateVector(
        inverse,
        vector(sub(position, parentFrame.position)),
      );
      const helper: IAutoMovieHelperBone = {
        bone: name(law.name),
        parent,
        rest: {
          translation: local,
          rotation: Q.normalize(Q.multiply(inverse, rotation)),
          scale: { x: 1, y: 1, z: 1 },
        },
        constraint: {
          flexion: { min: -180, max: 180 },
          abduction: { min: -180, max: 180 },
          twist: { min: -180, max: 180 },
        },
        ...(law.twistSwing === null
          ? {}
          : {
              twistSwing: {
                source: seg.bone,
                twist: law.twistSwing.twist,
                swing: law.twistSwing.swing,
              },
            }),
      };
      helpers.push(helper);
      placed.set(helper.bone, {
        position,
        rotation,
        radial,
        law,
        parent: parentFrame,
        helper,
      });
    }

    // Drivers.
    const total: Map<string, { min: number[]; max: number[] }> = new Map();
    for (const law of driverLaws) {
      const reach: Map<string, { min: number[]; max: number[] }> = new Map();
      const seg: IHumanBodySegment = segs[law.segment];
      const source: AutoMovieHumanoidBone = seg.bone;
      const driver: IFrame = frame(source);
      const inverse: IAutoMovieQuaternion = inverseOf(driver);
      const decompose = AutoMovieCoreKinematics.prepareDecomposeJointRotation(
        bones.get(source)?.axes ?? props.jointAxes[source],
        props.restFrames[source],
      );
      const poses: IAutoMovieHelperDriverPose[] = law.poses.map(
        (pose: IHumanBodyDriverLaw.IPose): IAutoMovieHelperDriverPose => {
          const target: AutoMovieVector3Tuple = unit(fromSegment(seg, pose.direction));
          const local: IAutoMovieQuaternion = Q.normalize(
            Q.multiply(Q.multiply(inverse, fromTo(seg.along, target)), driver.rotation),
          );
          const angles: IAutoMovieResolvedJointAngles = decompose(local);
          return {
            name: side === "left" ? pose.metahuman : pose.metahuman.replace("_l_", "_r_"),
            flexion: angles.flexion,
            abduction: angles.abduction,
            twist: angles.twist,
            helpers: pose.helpers.map(
              (out: IHumanBodyDriverLaw.IHelper): IAutoMovieHelperPose => {
                const bone: AutoMovieSkinHelperBone = name(out.helper);
                const helper: IPlacedHelper =
                  placed.get(bone) ??
                  fail(`deriveHumanBodyRig: ${law.name} moves an undeclared helper ${out.helper}`);
                const across: number = helper.law.depth > 0 ? helper.radial : seg.length;
                const slideWorld: AutoMovieVector3Tuple = fromSegment(seg, [
                  out.slide[0] * seg.length,
                  out.slide[1] * across,
                  out.slide[2] * across,
                ]);
                const translation: IAutoMovieVector3 = Q.rotateVector(
                  inverseOf(helper.parent),
                  vector(slideWorld),
                );
                const bound = reach.get(bone) ?? { min: [0, 0, 0], max: [0, 0, 0] };
                [translation.x, translation.y, translation.z].forEach((
                  v: number,
                  k: number,
                ): void => {
                  bound.min[k] = Math.min(bound.min[k]!, v);
                  bound.max[k] = Math.max(bound.max[k]!, v);
                });
                reach.set(bone, bound);
                // A turn is an axial vector: the mirror reverses it.
                const turnWorld: AutoMovieVector3Tuple = scale(
                  fromSegment(seg, out.turn),
                  side === "left" ? 1 : -1,
                );
                const turnLocal: IAutoMovieVector3 = Q.rotateVector(
                  inverseOf(helper),
                  vector(turnWorld),
                );
                const degrees: number = Math.hypot(turnLocal.x, turnLocal.y, turnLocal.z);
                const turned: IAutoMovieResolvedJointAngles =
                  degrees > 0
                    ? decomposeHelper(Q.prepareAxisAngle(turnLocal)(degrees))
                    : { flexion: 0, abduction: 0, twist: 0 };
                return {
                  bone,
                  flexion: turned.flexion,
                  abduction: turned.abduction,
                  twist: turned.twist,
                  translation,
                  scale: { x: 1 + out.scale[0], y: 1 + out.scale[1], z: 1 + out.scale[2] },
                };
              },
            ),
          };
        },
      );
      for (const [bone, bound] of reach) {
        const sum = total.get(bone) ?? { min: [0, 0, 0], max: [0, 0, 0] };
        for (let k: number = 0; k < 3; ++k) {
          sum.min[k] = sum.min[k]! + bound.min[k]!;
          sum.max[k] = sum.max[k]! + bound.max[k]!;
        }
        total.set(bone, sum);
      }
      const r: number = law.radius / DEG;
      drivers.push({
        name: `${side}${law.name}`,
        source,
        distance: "swing",
        kernel: "exponential",
        radius: r * r * DEG,
        normalize: true,
        threshold: 0.001,
        poses,
      });
    }
    // The driven slides stay within the examples' reach: each driver's weights
    // are clamped to [0, 1] and sum to one, so its mix does too, and the
    // drivers' mixes add.
    for (const [bone, bound] of total) {
      const helper: IAutoMovieHelperBone = placed.get(bone)!.helper;
      helper.slide = {
        min: { x: bound.min[0]!, y: bound.min[1]!, z: bound.min[2]! },
        max: { x: bound.max[0]!, y: bound.max[1]!, z: bound.max[2]! },
      };
    }
  }

  // Weight shares.
  const families: IPreparedFamily[] = [];
  for (const law of weightLaws) {
    if (law.mirrored) families.push(prepareFamily(law, segments, "left"));
    else
      for (const side of SIDES)
        families.push(prepareFamily(law, segments, side));
  }
  return {
    helperLaws,
    weightLaws,
    helpers,
    drivers,
    segments,
    share(
      point: readonly [number, number, number],
      weights: Map<AutoMovieSkinJoint, number>,
    ): void {
      for (let i: number = 0; i < families.length; ++i)
        families[i]!.share(point, weights);
    },
    prepareSlotShare(
      palette: readonly AutoMovieSkinJoint[],
      paletteIndex: ReadonlyMap<AutoMovieSkinJoint, number>,
    ): (
      x: number,
      y: number,
      z: number,
      accumulated: Float64Array,
      used: Int32Array,
      usedMark: Uint8Array,
      usedCount: number,
    ) => number {
      const familyCount: number = families.length;
      const bound: ((
        x: number,
        y: number,
        z: number,
        accumulated: Float64Array,
        used: Int32Array,
        usedMark: Uint8Array,
        usedCount: number,
      ) => number)[] = new Array(familyCount);
      const paletteCount: number = palette.length;
      const slotDeg: Int32Array = new Int32Array(paletteCount);
      const familySourceSlots: Int32Array[] = new Array(familyCount);
      for (let f: number = 0; f < familyCount; ++f) {
        const prepared: IBoundFamily = families[f]!.bindSlots(paletteIndex);
        bound[f] = prepared.apply;
        familySourceSlots[f] = prepared.boneSlots;
        for (let k: number = 0; k < prepared.boneSlots.length; ++k) {
          const slot: number = prepared.boneSlots[k]!;
          slotDeg[slot] = slotDeg[slot]! + 1;
        }
      }
      const slotFamStarts: Int32Array = new Int32Array(paletteCount + 1);
      for (let s: number = 0; s < paletteCount; ++s)
        slotFamStarts[s + 1] = slotFamStarts[s]! + slotDeg[s]!;
      const slotFamIds: Int32Array = new Int32Array(slotFamStarts[paletteCount]!);
      const slotFamCur: Int32Array = slotFamStarts.slice(0, paletteCount);
      for (let f: number = 0; f < familyCount; ++f) {
        const boneSlots: Int32Array = familySourceSlots[f]!;
        for (let k: number = 0; k < boneSlots.length; ++k) {
          const slot: number = boneSlots[k]!;
          const pos: number = slotFamCur[slot]!;
          slotFamCur[slot] = pos + 1;
          slotFamIds[pos] = f;
        }
      }
      const famQueued: Uint8Array = new Uint8Array(familyCount);
      const famQueue: Int32Array = new Int32Array(familyCount);
      return (
        x: number,
        y: number,
        z: number,
        accumulated: Float64Array,
        used: Int32Array,
        usedMark: Uint8Array,
        usedCount: number,
      ): number => {
        // Dispatch only families whose source bones appear in `used[0..count-1]`
        // in exact ascending family order `0..familyCount-1`, including any
        // downstream family triggered by slots written by an earlier family.
        let qLen: number = 0;
        for (let i: number = 0; i < usedCount; ++i) {
          const slot: number = used[i]!;
          if (accumulated[slot]! <= 0) continue;
          const end: number = slotFamStarts[slot + 1]!;
          for (let k: number = slotFamStarts[slot]!; k < end; ++k) {
            const f: number = slotFamIds[k]!;
            if (famQueued[f] === 0) {
              famQueued[f] = 1;
              famQueue[qLen++] = f;
            }
          }
        }
        if (qLen === 0) return usedCount;
        let count: number = usedCount;
        let cursor: number = 0;
        while (cursor < qLen) {
          // Pick the smallest queued family index >= current minimum so execution
          // order matches `for (let f = 0; f < familyCount; ++f)` identically.
          let bestPos: number = cursor;
          let bestFam: number = famQueue[cursor]!;
          for (let j: number = cursor + 1; j < qLen; ++j) {
            const candidate: number = famQueue[j]!;
            if (candidate < bestFam) {
              bestFam = candidate;
              bestPos = j;
            }
          }
          if (bestPos !== cursor) {
            famQueue[bestPos] = famQueue[cursor]!;
            famQueue[cursor] = bestFam;
          }
          ++cursor;
          const prevCount: number = count;
          count = bound[bestFam]!(x, y, z, accumulated, used, usedMark, count);
          for (let i: number = prevCount; i < count; ++i) {
            const slot: number = used[i]!;
            const end: number = slotFamStarts[slot + 1]!;
            for (let k: number = slotFamStarts[slot]!; k < end; ++k) {
              const f: number = slotFamIds[k]!;
              if (f > bestFam && famQueued[f] === 0) {
                famQueued[f] = 1;
                famQueue[qLen++] = f;
              }
            }
          }
        }
        for (let i: number = 0; i < qLen; ++i) famQueued[famQueue[i]!] = 0;
        return count;
      };
    },
  };
}

interface IBoundFamily {
  readonly boneSlots: Int32Array;
  readonly apply: (
    x: number,
    y: number,
    z: number,
    accumulated: Float64Array,
    used: Int32Array,
    usedMark: Uint8Array,
    usedCount: number,
  ) => number;
}

interface IFrame {
  inverse?: IAutoMovieQuaternion;
  position: AutoMovieVector3Tuple;
  rotation: IAutoMovieQuaternion;
}

interface IPlacedHelper extends IFrame {
  helper: IAutoMovieHelperBone;
  radial: number;
  law: IHumanBodyHelperLaw;
  parent: IFrame;
}

interface IPreparedFamily {
  share(
    point: readonly [number, number, number],
    weights: Map<AutoMovieSkinJoint, number>,
  ): void;
  bindSlots(
    paletteIndex: ReadonlyMap<AutoMovieSkinJoint, number>,
  ): IBoundFamily;
}

/**
 * The share of a family's weight each member takes at a point: the softmax of
 * the members' logits, quadratic in the segment's frame
 * (`IHumanBodyWeightLaw`).
 */
function prepareFamily(
  law: IHumanBodyWeightLaw,
  segments: IHumanBodyRig["segments"],
  side: "left" | "right",
): IPreparedFamily {
  const sources: readonly string[] = [law.family, ...(law.companions ?? [])];
  const bones: AutoMovieSkinJoint[] = [];
  for (const source of sources) {
    const central: AutoMovieSkinJoint | undefined = CENTRAL.get(source);
    if (central !== undefined) bones.push(central);
    else {
      for (const s of law.mirrored ? SIDES : [side]) {
        bones.push(`${s}${source}` as AutoMovieSkinJoint);
        if (ROLLED.has(source))
          bones.push(`${s}${source}Twist` as AutoMovieSkinJoint);
      }
    }
  }
  interface ISection {
    ox: number;
    oy: number;
    oz: number;
    alx: number;
    aly: number;
    alz: number;
    anx: number;
    any: number;
    anz: number;
    oux: number;
    ouy: number;
    ouz: number;
    ref: number;
    along: number;
    anterior: number;
    outward: number;
  }
  interface IScored {
    joint: AutoMovieSkinJoint;
    member: IHumanBodyWeightLaw.IMember;
    section: ISection;
  }
  const sections: Map<IHumanBodySegment, ISection> = new Map();
  const scored: IScored[] = [];
  for (const member of law.members) {
    const isCentral: boolean =
      member.member === "bone" || CENTRAL_JOINTS.has(member.member);
    for (const s of isCentral || !law.mirrored ? [side] : SIDES) {
      const segment: IHumanBodySegment = segments[s][law.segment];
      let section: ISection | undefined = sections.get(segment);
      if (section === undefined) {
        section = {
          ox: segment.origin[0],
          oy: segment.origin[1],
          oz: segment.origin[2],
          alx: segment.along[0],
          aly: segment.along[1],
          alz: segment.along[2],
          anx: segment.anterior[0],
          any: segment.anterior[1],
          anz: segment.anterior[2],
          oux: segment.outward[0],
          ouy: segment.outward[1],
          ouz: segment.outward[2],
          ref: segment.reference,
          along: 0,
          anterior: 0,
          outward: 0,
        };
        sections.set(segment, section);
      }
      const joint: AutoMovieSkinJoint =
        member.member === "bone"
          ? bones[0]!
          : CENTRAL_JOINTS.has(member.member)
            ? (member.member as AutoMovieSkinJoint)
            : (`${s}${member.member}` as AutoMovieSkinJoint);
      scored.push({ joint, member, section });
    }
  }
  // All members on one side read the same place on the segment.
  const coordinates: ISection[] = Array.from(sections.values());
  const scoredCount: number = scored.length;
  const scores: Float64Array = new Float64Array(scoredCount);

  function evaluateScores(px: number, py: number, pz: number): number {
    for (let i: number = 0; i < coordinates.length; ++i) {
      const section: ISection = coordinates[i]!;
      const dx: number = px - section.ox;
      const dy: number = py - section.oy;
      const dz: number = pz - section.oz;
      const ref: number = section.ref;
      section.along =
        (dx * section.alx + dy * section.aly + dz * section.alz) / ref;
      section.anterior =
        (dx * section.anx + dy * section.any + dz * section.anz) / ref;
      section.outward =
        (dx * section.oux + dy * section.ouy + dz * section.ouz) / ref;
    }
    let best: number = -Infinity;
    for (let k: number = 0; k < scoredCount; ++k) {
      const x: IScored = scored[k]!;
      const m: IHumanBodyWeightLaw.IMember = x.member;
      const s: number = x.section.along;
      const a: number = x.section.anterior;
      const o: number = x.section.outward;
      const z: number =
        m.bias +
        s *
          (m.along +
            m.alongAlong * s +
            m.alongAnterior * a +
            m.alongOutward * o) +
        a * (m.anterior + m.anteriorAnterior * a + m.anteriorOutward * o) +
        o * (m.outward + m.outwardOutward * o);
      scores[k] = z;
      if (z > best) best = z;
    }
    let sum: number = 0;
    for (let k: number = 0; k < scoredCount; ++k) {
      const e: number = Math.exp(scores[k]! - best);
      scores[k] = e;
      sum += e;
    }
    return sum;
  }

  return {
    share(
      point: readonly [number, number, number],
      weights: Map<AutoMovieSkinJoint, number>,
    ): void {
      let total: number = 0;
      for (let i: number = 0; i < bones.length; ++i) {
        const bone: AutoMovieSkinJoint = bones[i]!;
        const w: number | undefined = weights.get(bone);
        if (w !== undefined) {
          total += w;
          weights.delete(bone);
        }
      }
      if (total <= 0) return;
      const sum: number = evaluateScores(point[0], point[1], point[2]);
      for (let k: number = 0; k < scoredCount; ++k) {
        const joint: AutoMovieSkinJoint = scored[k]!.joint;
        weights.set(joint, (weights.get(joint) ?? 0) + (total * scores[k]!) / sum);
      }
    },
    bindSlots(
      paletteIndex: ReadonlyMap<AutoMovieSkinJoint, number>,
    ): IBoundFamily {
      const boneSlotList: number[] = [];
      for (let i: number = 0; i < bones.length; ++i) {
        const slot: number | undefined = paletteIndex.get(bones[i]!);
        if (slot !== undefined) boneSlotList.push(slot);
      }
      const boneSlots: Int32Array = Int32Array.from(boneSlotList);
      const memberSlots: Int32Array = new Int32Array(scoredCount);
      for (let k: number = 0; k < scoredCount; ++k) {
        const joint: AutoMovieSkinJoint = scored[k]!.joint;
        const slot: number | undefined = paletteIndex.get(joint);
        if (slot === undefined)
          throw new Error(
            `shareHumanBodySkinWeights: "${joint}" is not in the palette`,
          );
        memberSlots[k] = slot;
      }
      return {
        boneSlots,
        apply: (
          x: number,
          y: number,
          z: number,
          accumulated: Float64Array,
          used: Int32Array,
          usedMark: Uint8Array,
          usedCount: number,
        ): number => {
          let total: number = 0;
          for (let i: number = 0; i < boneSlots.length; ++i) {
            const slot: number = boneSlots[i]!;
            const w: number = accumulated[slot]!;
            if (w !== 0) {
              total += w;
              accumulated[slot] = 0;
            }
          }
          if (total <= 0) return usedCount;
          const sum: number = evaluateScores(x, y, z);
          let count: number = usedCount;
          for (let k: number = 0; k < scoredCount; ++k) {
            const slot: number = memberSlots[k]!;
            const share: number = (total * scores[k]!) / sum;
            if (usedMark[slot] === 0 && share > 0) {
              usedMark[slot] = 1;
              used[count++] = slot;
            }
            accumulated[slot] = accumulated[slot]! + share;
          }
          return count;
        },
      };
    },
  };
}

/** The point at distance `s` along a segment's axis from its joint. */
function along(seg: IHumanBodySegment, s: number): AutoMovieVector3Tuple {
  return [
    seg.origin[0] + seg.along[0] * s,
    seg.origin[1] + seg.along[1] * s,
    seg.origin[2] + seg.along[2] * s,
  ];
}

function frameOf(bone: IAutoMovieResolvedBone): IFrame {
  return {
    position: [bone.worldPosition.x, bone.worldPosition.y, bone.worldPosition.z],
    rotation: bone.worldRotation,
  };
}

/** The shortest rotation taking unit `a` to unit `b`. */
function fromTo(
  a: AutoMovieVector3Tuple,
  b: AutoMovieVector3Tuple,
): IAutoMovieQuaternion {
  const c: AutoMovieVector3Tuple = cross(a, b);
  const w: number = 1 + dot(a, b);
  if (w < 1e-12) {
    // Opposite: a half turn about any axis square to a.
    const side: AutoMovieVector3Tuple = Math.abs(a[0]) < 0.9
      ? [1, 0, 0]
      : [0, 1, 0];
    const axis: AutoMovieVector3Tuple = unit(cross(a, side));
    return { x: axis[0], y: axis[1], z: axis[2], w: 0 };
  }
  return Q.normalize({ x: c[0], y: c[1], z: c[2], w });
}

function fromSegment(
  seg: IHumanBodySegment,
  c: readonly number[],
): AutoMovieVector3Tuple {
  return [
    seg.along[0] * c[0]! + seg.anterior[0] * c[1]! + seg.outward[0] * c[2]!,
    seg.along[1] * c[0]! + seg.anterior[1] * c[1]! + seg.outward[1] * c[2]!,
    seg.along[2] * c[0]! + seg.anterior[2] * c[1]! + seg.outward[2] * c[2]!,
  ];
}

function vector(a: AutoMovieVector3Tuple): IAutoMovieVector3 {
  return { x: a[0], y: a[1], z: a[2] };
}

function add(
  a: AutoMovieVector3Tuple,
  b: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

function sub(
  a: AutoMovieVector3Tuple,
  b: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  return [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
}

function scale(a: AutoMovieVector3Tuple, s: number): AutoMovieVector3Tuple {
  return [a[0] * s, a[1] * s, a[2] * s];
}

function dot(a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}

function cross(
  a: AutoMovieVector3Tuple,
  b: AutoMovieVector3Tuple,
): AutoMovieVector3Tuple {
  return [
    a[1] * b[2] - a[2] * b[1],
    a[2] * b[0] - a[0] * b[2],
    a[0] * b[1] - a[1] * b[0],
  ];
}

function unit(a: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
  const n: number = Math.hypot(a[0], a[1], a[2]);
  return [a[0] / n, a[1] / n, a[2] / n];
}

function fail(message: string): never {
  throw new Error(message);
}
