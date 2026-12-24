import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryJointRomOperations as Rom,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import {
  AutoMovieHumanDefaultHumanoidRom,
  AutoMovieHumanoidRestFrame,
} from "@automovie/human";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieCompilerFinding,
  IAutoMovieJointPose,
  IAutoMovieMotionHumanPartPoseKeys,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionPhasesSpan,
  IAutoMovieResult,
  IAutoMovieMotionFrameTarget as Target,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import { rigSite, type IRig } from "../performance/retainedRigs";
import type { IHumanAction } from "./IHumanAction";
import { lumbopelvicRhythm } from "./lumbopelvicRhythm";
import { poseKeys } from "./poseKeys";
import { prepareTrunkPivot } from "./prepareTrunkPivot";
import { resolveFrame } from "./resolveFrame";
import { splitAngle } from "./splitAngle";

/** Bind the two minimum-jerk ramps and the peak joint angles once per occurrence. */
export function prepareTrunk(
  part: Extract<IHumanAction.Part, { type: "trunkTurn" | "trunkLean" | "trunkCrouch" | "add" }>,
  times: ReadonlyMap<string, number>,
  root: Frame,
  entered: readonly IAutoMovieJointPose[],
  rig: IRig,
): Result {
  const { start, end, rise, fall, peak = 1 } = part.props;
  const a: number = times.get(start) ?? NaN;
  const b: number = times.get(end) ?? NaN;
  const fail = (kind: string, reason: string): Result => motionFailure(
    "motion.trunk",
    kind,
    part.type,
    "a timed spinal movement within the bound joint ranges",
    reason,
  );
  function ramp(
    value: number | IAutoMovieMotionPhasesSpan | undefined,
    opening: boolean,
  ): number {
    if (typeof value === "object") {
      const from: number = times.get(value.start) ?? NaN;
      const to: number = times.get(value.end) ?? NaN;
      if (opening && from === a) return to;
      if (!opening && to === b) return from;
      value = to - from;
    }
    const length: number = value ?? (b - a) / 10;
    if (length > 0 && (opening ? a + length === a : b - length === b))
      return NaN;
    return opening ? a + length : b - length;
  }
  const full: number = ramp(rise, true), release: number = ramp(fall, false);
  if (
    !(Number.isFinite(b - a) &&
    a < b &&
    a <= full &&
    full <= release &&
    release <= b)
  )
    return fail("timing", "The turn or inclination has no ordered ramp and hold times.");
  if (typeof peak !== "number" || peak < 0 || peak > 1)
    return fail("parameter", "The peak needs a resolved weight in [0,1].");
  const entry = new Map(entered.map((joint) => [joint.bone, joint]));
  const angles: Angles = {};
  const baseline: Angles = {};
  const bones: Bone[] = [];
  function range(bone: Bone, axis: "twist" | "flexion" | "abduction") {
    const item = rig.skeleton?.bones.find((row) => row.bone === bone);
    if (!item) return null;
    const limit = item.constraint ??
      (rig.human ? AutoMovieHumanDefaultHumanoidRom[bone] : undefined);
    if (limit?.swingTwist || (axis === "twist" &&
      limit?.twistFlexed))
      return null;
    return limit?.[axis];
  }
  function split(
    axis: "twist" | "flexion" | "abduction",
    delta: number,
    fraction: number,
  ): boolean {
    const one = range("spine", axis), two = range("chest", axis);
    if (!one || !two) return false;
    const { angles: [first, second], rest } = splitAngle({
      delta,
      share: fraction,
      ranges: [one, two],
      from: [entry.get("spine")?.[axis] ?? 0, entry.get("chest")?.[axis] ?? 0],
    });
    if (rest !== 0) return false;
    set("spine", axis, first);
    set("chest", axis, second);
    return true;
  }
  /** The clinical angle of a joint the entered pose leaves at rest. */
  function neutral(
    bone: Bone,
    axis: "twist" | "flexion" | "abduction",
  ): number {
    return AutoMovieHumanoidRestFrame[bone]?.[axis]?.neutral ?? 0;
  }
  function set(
    bone: Bone,
    axis: "twist" | "flexion" | "abduction",
    value: number,
  ): void {
    const prior = entry.get(bone);
    const current = angles[bone];
    angles[bone] = [
      axis === "flexion" ? value : (current?.[0] ?? prior?.flexion ?? neutral(bone, "flexion")),
      axis === "abduction" ? value : (current?.[1] ?? prior?.abduction ?? neutral(bone, "abduction")),
      axis === "twist" ? value : (current?.[2] ?? prior?.twist ?? neutral(bone, "twist")),
    ];
    if (!current) bones.push(bone);
  }
  let pitch = 0, yaw = 0, shift = 0, shiftX = 0, knee = 0, ankle = 0, drop = 0;
  if (part.type === "add") {
    // On an independent channel a minimum-jerk blend is a convex
    // combination of the entered and peak poses. Box limits therefore
    // need only two checks, regardless of the number of displayed frames.
    // Coupled swing-twist or flexion-dependent limits are certified over the
    // linear clinical ramp at FILM_REFINEMENT_ANGLE resolution during preparation.
    const constantHold = full === a && release === b;
    for (const bone of rig.parents.keys()) {
      const delta = part.props.angles[bone];
      if (!delta) continue;
      const item = rig.skeleton?.bones.find((row) => row.bone === bone);
      if (!item)
        return fail("reference", "The added joint is missing from the rig.");
      const limits = item.constraint ??
        (rig.human ? AutoMovieHumanDefaultHumanoidRom[bone] : undefined);
      const coupled = !!(limits?.swingTwist || limits?.twistFlexed);
      const from: [number, number, number] = [0, 0, 0];
      const to: [number, number, number] = [0, 0, 0];
      const initial = entry.get(bone);
      for (
        const [i, axis] of
        (["flexion", "abduction", "twist"] as const).entries()
      ) {
        const amount = delta[i];
        if (typeof amount !== "number")
          return fail("service", "A joint addition needs resolved clinical angles.");
        const origin = initial?.[axis] ??
          AutoMovieHumanoidRestFrame[bone]?.[axis]?.neutral ??
          0;
        const target = origin + peak * amount;
        if (limits && !coupled) {
          const bound = limits[axis];
          const minVal = Math.min(origin, target);
          const maxVal = Math.max(origin, target);
          const within = bound
            ? minVal >= bound.min && maxVal <= bound.max
            : origin === 0 && target === 0;
          if (!within) {
            const below = bound
              ? bound.min - minVal
              : Math.max(-origin, -target);
            const above = bound ? maxVal - bound.max : Math.max(origin, target);
            const excess = Math.max(below, above);
            const measured = below >= above ? minVal : maxVal;
            const limit = bound ? (below >= above ? bound.min : bound.max) : 0;
            return motionFailure(
              "motion.trunk",
              "range",
              measured,
              "a timed spinal movement within the bound joint ranges",
              "The joint addition exceeds its clinical range.",
              [bone, axis],
              {
                termination: "infeasible",
                witness: {
                  task: `${bone}.${axis}`,
                  measured,
                  bound: limit,
                  unit: "deg",
                  signedSlack: -excess,
                  romExcessDegrees: excess,
                },
              },
            );
          }
        }
        from[i] = origin;
        to[i] = target;
      }
      if (limits && coupled) {
        const scan = Rom.prepareScanJointRom(bone, limits);
        const travel = constantHold
          ? 0
          : Math.hypot(to[0] - from[0], to[1] - from[1], to[2] - from[2]);
        const steps = travel > 0
          ? Math.max(1, Math.ceil(travel / Film.FILM_REFINEMENT_ANGLE))
          : 0;
        let worst: { axis: string; actual: number; excess: number } | undefined;
        const check = (
          flexion: number,
          abduction: number,
          twist: number,
        ): void => {
          scan({ bone, flexion, abduction, twist }, (axis, actual, excess) => {
            if (excess > Rom.ROM_TOLERANCE && (!worst || excess > worst.excess))
              worst = { axis, actual, excess };
          });
        };
        if (steps === 0) check(to[0], to[1], to[2]);
        else {
          for (let k = 0; k <= steps; ++k) {
            const s = k / steps;
            check(
              from[0] + (to[0] - from[0]) * s,
              from[1] + (to[1] - from[1]) * s,
              from[2] + (to[2] - from[2]) * s,
            );
          }
        }
        if (worst) {
          return motionFailure(
            "motion.trunk",
            "range",
            worst.actual,
            "a timed spinal movement within the bound joint ranges",
            "The joint addition exceeds its clinical range.",
            [bone, worst.axis],
            {
              termination: "infeasible",
              witness: {
                task: `${bone}.${worst.axis}`,
                measured: worst.actual,
                unit: "deg",
                signedSlack: -worst.excess,
                romExcessDegrees: worst.excess,
              },
            },
          );
        }
      }
      baseline[bone] = from;
      angles[bone] = to;
      bones.push(bone);
    }
    if (bones.length !== Object.keys(part.props.angles).length)
      return fail("reference", "The added joint is missing from the rig.");
  } else if (part.type === "trunkTurn") {
    const { by, righting, share } = part.props;
    let degrees: number;
    if (by.type === "yaw") {
      if (typeof by.degrees !== "number")
        return fail("service", "This turn needs a resolved yaw.");
      degrees = by.degrees;
    } else {
      if (!stationaryTarget(by.target) || !rig.skeleton || !rig.resolve)
        return fail("service", "A moving target needs a live carrier.");
      const posed = rig.resolve({
        skeleton: rig.skeleton.id,
        root: null,
        joints: [...entered],
      });
      const hips = posed[Index.hips];
      if (!hips)
        return fail("reference", "A turn toward a target needs a pelvis frame.");
      const target = resolveFrame(
        { id: rig.skeleton.id, root, bones: posed, frames: [] },
        by.target,
        (id, site) => locateSelf(rig, root, posed, id, site),
        new Map([[rig.skeleton.id, rig]]),
      );
      if (!target.success) return target;
      const local = Rigid.prepareRelative(Rigid.prepareCompose(root)(Rigid.bone(hips)))(
        target.value,
      );
      if (!(Math.hypot(local.position.x, local.position.z) > 0))
        return fail("range", "A point on the hip axis does not determine a heading.");
      degrees = V.heading(local.position);
      if (by.most !== undefined) {
        if (!(by.most > 0 &&
          Number.isFinite(by.most)))
          return fail("range", "Invalid turn limit.");
        degrees = Math.sign(degrees) * Math.min(Math.abs(degrees), by.most);
      }
    }
    const initial: number = share === "hips"
      ? 0
      : by.type === "target" || by.from === "hips"
        ? (entry.get("spine")?.twist ?? 0) + (entry.get("chest")?.twist ?? 0)
        : 0;
    const delta: number = (degrees - initial) * peak;
    if (share === "hips") {
      yaw = delta;
    } else {
      // ITurn declares a 40:60 spinal split, with equal head righting.
      if (!split("twist", delta, 0.4))
        return fail("range", "The spine cannot supply the requested yaw.");
    }
    if (righting) for (const bone of ["neck", "head"] as const) {
      const limit = range(bone, "twist");
      if (!limit)
        return fail("reference", "Head righting needs the neck and head twist limits.");
      const target: number = (entry.get(bone)?.twist ?? 0) - delta / 2;
      set(bone, "twist", Math.min(limit.max, Math.max(limit.min, target)));
    }
  } else {
    let angle: number;
    let share: "hips" | "spine" | "rhythm" = "rhythm";
    if (part.type === "trunkLean") {
      const p = part.props;
      if (p.recoil !== undefined && !(p.recoil > 0 && Number.isFinite(p.recoil) && p.share === "hips" &&
          typeof p.angle === "number" && peak > 0 && full > a && p.toward?.type === "heading"))
        return fail("range", "A recoil needs a positive speed, a hip angle and time to brake.");
      if (p.within?.length) {
        if (p.within.length !== 1 || p.recoil !== undefined || p.prepares || p.share === "ankles" ||
            p.toward !== undefined || p.angle !== undefined || p.shift !== undefined ||
            !rig.skeleton || !rig.resolve)
          return fail("service", "The lean needs an additional goal, direction or lead solve.");
        const goal = p.within[0]!;
        const eff = goal.effector;
        const siteName = eff.type === "chest"
          ? "sternum"
          : eff.type === "back"
            ? "back"
            : eff.type === "head"
              ? (eff.point ?? "head")
              : undefined;
        const fallbackBone = eff.type === "chest" || eff.type === "back"
          ? "chest"
          : eff.type === "head"
            ? "head"
            : undefined;
        if (!siteName || !fallbackBone)
          return fail("service", "The lean needs an additional goal, direction or lead solve.");
        if (!stationaryTarget(goal.target))
          return fail("service", "A moving target needs a live carrier.");
        const posed = rig.resolve({
          skeleton: rig.skeleton.id,
          root: null,
          joints: [...entered],
        });
        const effRest = rigSite(rig, posed, siteName) ??
          rigSite(rig, posed, fallbackBone);
        const lHip = posed[Index.leftUpperLeg]?.worldPosition;
        const rHip = posed[Index.rightUpperLeg]?.worldPosition;
        if (!effRest || !lHip || !rHip)
          return fail("reference", "A trunk goal requires a measured pelvis and target surface.");
        const target = resolveFrame(
          { id: rig.skeleton.id, root, bones: posed, frames: [] },
          goal.target,
          (id, site) => locateSelf(rig, root, posed, id, site),
          new Map([[rig.skeleton.id, rig]]),
        );
        if (!target.success) return target;
        const targetLocal = Rigid.prepareRelative(root)(target.value).position;
        if (Math.abs(targetLocal.x - effRest.position.x) > Film.FILM_SITE)
          return fail("range", "The target lies outside the sagittal lean plane.");
        const pivot = V.scale(V.add(lHip, rHip), 0.5);
        share = p.share ?? "rhythm";
        const hipMin = Math.max(
          range("leftUpperLeg", "flexion")?.min ?? NaN,
          range("rightUpperLeg", "flexion")?.min ?? NaN,
        );
        const hipMax = Math.min(
          range("leftUpperLeg", "flexion")?.max ?? NaN,
          range("rightUpperLeg", "flexion")?.max ?? NaN,
        );
        const spineRange = range("spine", "flexion");
        const chestRange = range("chest", "flexion");
        const spineEntry = entry.get("spine")?.flexion ?? 0;
        const chestEntry = entry.get("chest")?.flexion ?? 0;
        const turnX = Q.prepareAxisAngle({ x: 1, y: 0, z: 0 });
        function evaluateLean(candAngle: number) {
          const candPitch = lumbopelvicRhythm.pelvisPitch(candAngle, share);
          const trunkJoints = [...entered];
          if (candAngle !== candPitch) {
            if (!spineRange || !chestRange) return undefined;
            const splitAngles = lumbopelvicRhythm.splitSpinalFlexion(
              spineEntry,
              chestEntry,
              candAngle - candPitch,
              spineRange,
              chestRange,
            );
            if (!splitAngles) return undefined;
            const map = new Map(trunkJoints.map((j) => [j.bone, j]));
            for (
              const [bName, val] of
              [
                ["spine", splitAngles.spine],
                ["chest", splitAngles.chest],
              ] as const
            ) {
              const prev = map.get(bName);
              map.set(bName, {
                bone: bName,
                flexion: val,
                abduction: prev?.abduction ?? 0,
                twist: prev?.twist ?? 0,
              });
            }
            trunkJoints.splice(0, trunkJoints.length, ...map.values());
          }
          const resolved = rig.resolve!({
            skeleton: rig.skeleton!.id,
            root: null,
            joints: trunkJoints,
          });
          const effSite = rigSite(rig, resolved, siteName!) ??
            rigSite(rig, resolved, fallbackBone!);
          if (!effSite) return undefined;
          const effPos = V.add(
            pivot,
            Q.rotateVector(
              turnX(candPitch),
              V.subtract(effSite.position, pivot),
            ),
          );
          return {
            angle: candAngle,
            drop: effPos.y - targetLocal.y,
            shift: targetLocal.z - effPos.z,
          };
        }
        const minSpine = spineRange && chestRange
          ? spineRange.min + chestRange.min - spineEntry - chestEntry
          : 0;
        const maxSpine = spineRange && chestRange
          ? spineRange.max + chestRange.max - spineEntry - chestEntry
          : 0;
        const loAng = share === "spine" ? minSpine : hipMin;
        const hiAng = lumbopelvicRhythm.maxTotalFlexion(
          hipMax,
          maxSpine,
          share,
        );
        if (!(Number.isFinite(loAng + hiAng) && loAng < hiAng))
          return fail("reference", "A target lean requires measured joint travel.");
        // Limit the circular chord's sagitta to the site tolerance before
        // refining each zero of the remaining sagittal displacement.
        const radius = V.distance(effRest.position, pivot);
        const arc = 2 * Math.acos(1 - Film.FILM_SITE / Math.max(radius, Film.FILM_SITE)) /
          Q.DEG2RAD;
        const steps = Math.ceil((hiAng - loAng) / arc);
        let chosen: { angle: number; drop: number; shift: number } | undefined;
        let nearest: typeof chosen | undefined;
        // Prefer the least lean that places the effector directly above/at
        // targetLocal.z with zero horizontal shift and non-negative hip drop.
        let prev = evaluateLean(loAng);
        for (let step = 0; step <= steps; ++step) {
          const deg = loAng + (hiAng - loAng) * (step / steps);
          const cur = evaluateLean(deg);
          if (cur && cur.drop >= -Film.FILM_REFINEMENT &&
              (!nearest || Math.abs(cur.shift) < Math.abs(nearest.shift) ||
                (Math.abs(cur.shift) === Math.abs(nearest.shift) &&
                  Math.abs(cur.angle) < Math.abs(nearest.angle))))
            nearest = { ...cur, drop: Math.max(0, cur.drop) };
          if (prev && cur && prev.shift * cur.shift <= 0) {
            let aLo = prev.angle;
            let aHi = deg;
            let sLo = prev.shift;
            while (aHi - aLo > Film.FILM_REFINEMENT_ANGLE) {
              const mid = (aLo + aHi) / 2;
              const m = evaluateLean(mid);
              if (!m) break;
              if (sLo * m.shift <= 0) aHi = mid;
              else {
                aLo = mid;
                sLo = m.shift;
              }
            }
            const rootCand = evaluateLean((aLo + aHi) / 2);
            if (rootCand && rootCand.drop >= -Film.FILM_REFINEMENT &&
                (!chosen ||
                  Math.abs(rootCand.angle) < Math.abs(chosen.angle))) {
              chosen =
                { ...rootCand, drop: Math.max(0, rootCand.drop), shift: 0 };
            }
          }
          prev = cur;
        }
        chosen ??= nearest;
        if (!chosen)
          return fail("range", "No lean within joint range reaches the target.");
        angle = chosen.angle * peak;
        shift = chosen.shift * peak;
        drop = chosen.drop * peak;
      } else {
        const sagittal = p.toward?.type === "heading" &&
          (p.toward.azimuth === 0 ||
          Math.abs(p.toward.azimuth) === 180);
        const horizontalShift = p.toward?.type === "heading" &&
          p.angle === undefined &&
          p.shift !== undefined;
        if ((!sagittal && !horizontalShift) ||
            p.prepares || p.share === "ankles" ||
            (p.angle !== undefined && typeof p.angle !== "number") ||
            (p.shift !== undefined && typeof p.shift !== "number"))
          return fail("service", "The lean needs an additional goal, direction or lead solve.");
        if (!(p.angle === undefined ? p.shift !== undefined : p.angle > 0))
          return fail("parameter", "Supply a positive lean angle or a weight shift.");
        if (sagittal) {
          const sign: number = p.toward!.azimuth === 0 ? 1 : -1;
          angle = sign * (p.angle ?? 0) * peak;
          shift = sign * (p.shift ?? 0) * peak;
        } else {
          const azimuth = p.toward!.azimuth;
          const quarter = Math.abs(azimuth) === 90;
          const rad = azimuth * Q.DEG2RAD;
          angle = 0;
          shift = (quarter ? 0 : Math.cos(rad)) * p.shift! * peak;
          shiftX =
            (quarter ? Math.sign(azimuth) : Math.sin(rad)) * p.shift! * peak;
          // Head-stabilized lateral weight shift (Pozzo et al. 1990, Exp Brain
          // Res 82:97-106): counter-flex the trunk laterally so the upper body
          // and capture point remain balanced over the planted stance.
          if (shiftX !== 0 && rig.skeleton && rig.resolve) {
            const posed = rig.resolve({
              skeleton: rig.skeleton.id,
              root: null,
              joints: [...entered],
            });
            const spinePos = posed[Index.spine]?.worldPosition;
            const headPos = posed[Index.head]?.worldPosition;
            const trunkHeight = spinePos && headPos
              ? headPos.y - spinePos.y
              : 0;
            if (trunkHeight > Math.abs(shiftX)) {
              const lateralBend = Math.asin(shiftX / trunkHeight) / Q.DEG2RAD;
              if (
                split(
                  "abduction",
                  lateralBend,
                  lumbopelvicRhythm.lumbarOfSpinal,
                )
              ) {
                // Keep the downhill hanging arm vertical under gravity as the ribcage tilts.
                const arm: Bone = shiftX > 0 ? "rightUpperArm" : "leftUpperArm";
                const armItem = rig.skeleton.bones.find(
                  (row) => row.bone === arm,
                );
                const armMax = (armItem?.constraint ??
                  (rig.human ? AutoMovieHumanDefaultHumanoidRom[arm] : undefined))?.abduction?.max;
                if (armItem && armMax !== undefined) {
                  const prior = entry.get(arm);
                  const baseAbd = prior?.abduction ?? neutral(arm, "abduction");
                  set(
                    arm,
                    "abduction",
                    Math.min(armMax, baseAbd + Math.abs(lateralBend)),
                  );
                }
              }
            }
          }
        }
        share = p.share ?? "rhythm";
      }
    } else {
      const { depth, back, pitch: requested, prepares, legs } = part.props;
      if (back !== undefined || prepares || legs)
        return fail("service", "The crouch needs a measured depth or a different plant.");
      if (requested < 0) return fail("range", "Invalid pitch angle.");
      if (typeof depth === "object" && "type" in depth) {
        if (typeof depth.degrees !== "number")
          return fail("service", "The crouch needs a measured depth or a different plant.");
        if (depth.degrees <= 0) return fail("range", "Invalid knee angle.");
        knee = depth.degrees * peak;
        // Hyodo et al. 2017, Braz J Phys Ther 21:159. Flat-heel shank tilt
        // follows 2765abcd37 trunk-pose/prepareHumanTrunkPoseKneeAngles.ts.
        ankle = Math.min(28, range("leftFoot", "flexion")?.max ?? NaN,
          range("rightFoot", "flexion")?.max ?? NaN) * peak;
      } else {
        let metres = typeof depth === "number" ? depth : (depth.metres ?? 0);
        if (typeof depth === "object") {
          if (
            depth.person !== undefined ||
            depth.factor !== undefined ||
            depth.radii !== undefined
          )
            return fail("service", "The crouch needs the performer's own measured lengths.");
          for (
            const name of
            Object.keys(
              depth.shares ?? {},
            ) as (keyof NonNullable<typeof depth.shares>)[]
          ) {
            const share = depth.shares?.[name];
            if (!share) continue;
            const length = rig.measures?.get(name);
            if (length === undefined)
              return fail("reference", "A requested crouch measurement is absent.");
            metres += share * length;
          }
        }
        if (!(metres >= 0 &&
          metres < Infinity))
          return fail("range", "Invalid hip drop.");
        drop = metres * peak;
      }
      angle = requested * peak;
    }
    const raisedHeels = part.type === "trunkCrouch" && typeof part.props.depth === "object" &&
      "type" in part.props.depth && part.props.depth.heels === "up";
    pitch = lumbopelvicRhythm.pelvisPitch(angle, share);
    // In a deep flat-heel squat, anatomical hip flexion limits how far the
    // pelvis can tilt forward; transfer any remaining inclination to the spine.
    if (
      part.type === "trunkCrouch" &&
      share === "rhythm" &&
      knee > 0 &&
      !raisedHeels
    ) {
      const hipLimit = (bone: "leftUpperLeg" | "rightUpperLeg") => {
        const item = rig.skeleton?.bones.find((row) => row.bone === bone);
        return (item?.constraint ??
          (rig.human ? AutoMovieHumanDefaultHumanoidRom[bone] : undefined))?.flexion?.max;
      };
      const hipMax = Math.min(
        hipLimit("leftUpperLeg") ?? Infinity,
        hipLimit("rightUpperLeg") ?? Infinity,
      );
      const hipHeadroom = hipMax - (knee - ankle);
      if (pitch > hipHeadroom) pitch = Math.max(0, hipHeadroom);
    }
    if (
      angle !== pitch &&
      !split("flexion", angle - pitch, lumbopelvicRhythm.lumbarOfSpinal)
    )
      return fail("range", "The spine cannot supply the requested inclination.");
    if (part.type === "trunkLean" && "hang" in part.props && angle !== 0) {
      // An arm at rest is a pendulum about its shoulder: turning the trunk
      // about the medio-lateral axis leaves it plumb, so the shoulder flexes
      // by the inclination the trunk took.
      const arm: Bone = part.props.hang === "left"
        ? "leftUpperArm"
        : "rightUpperArm";
      const item = rig.skeleton?.bones.find((row) => row.bone === arm);
      const flexion = (item?.constraint ??
        (rig.human ? AutoMovieHumanDefaultHumanoidRom[arm] : undefined))?.flexion;
      const hung = (entry.get(arm)?.flexion ?? neutral(arm, "flexion")) + angle;
      if (flexion)
        set(arm, "flexion", Math.min(flexion.max, Math.max(flexion.min, hung)));
    }
    if (part.type === "trunkLean" && "twistDeg" in part.props && typeof part.props.twistDeg === "number" &&
        !split("twist", part.props.twistDeg * peak, 0.4))
      return fail("range", "The spine cannot supply the requested axial rotation.");
  }
  const instants = Array.from(new Set([a, full, release, b]), (filmSecond) => ({
    filmSecond,
    name: String(filmSecond),
  }));
  const keys: IAutoMovieMotionHumanPartPoseKeys.IKey<string>[] = instants.map(
    ({ filmSecond, name }) => ({
      time: name,
      posture: {
        root: { x: 0, y: 0, z: 0 },
        yaw: 0,
        pitch: 0,
        roll: 0,
        limbs: {},
        joints: filmSecond >= full && filmSecond <= release ? angles : baseline,
      },
    }),
  );
  const track = poseKeys(
    { instants },
    {
      frame: "entry",
      channels: part.type === "add"
        ? [
            "trunk",
            "head",
            "leftArm",
            "rightArm",
            "leftHand",
            "rightHand",
            "leftLeg",
            "rightLeg",
          ]
        : angles.leftUpperArm || angles.rightUpperArm
          ? ["trunk", "head", "leftArm", "rightArm"]
          : ["trunk", "head"],
      keys,
    },
    root,
    entered,
    bones,
    Sampling.prepareMinimumJerk(),
  );
  if (
    !track ||
    [...track.rates.values()].some((rate) => !Number.isFinite(rate))
  )
    return fail("range", "The joint curve has no representable rate.");
  if (
    pitch === 0 &&
    yaw === 0 &&
    shift === 0 &&
    shiftX === 0 &&
    knee === 0 &&
    drop === 0
  )
    return { success: true, value: track };
  return prepareTrunkPivot(track, root, entered, rig, full, release, pitch, shift, knee, ankle, drop,
    part.type === "trunkLean" ? part.props.recoil : undefined,
    part.type === "trunkCrouch" && typeof part.props.depth === "object" &&
      "type" in part.props.depth && part.props.depth.heels === "up",
    "bendDeg" in part.props && typeof part.props.bendDeg === "number" ? part.props.bendDeg : 0,
    yaw,
    shiftX);
}
type Result = IAutoMovieResult<NonNullable<ReturnType<typeof poseKeys>>, IAutoMovieCompilerFinding, null>;

type Angles = IAutoMovieMotionHumanPosture["joints"];

function stationaryTarget(target: Target): boolean {
  if (target.type === "aimed")
    return stationaryTarget(target.at) &&
    stationaryTarget(target.toward) &&
    stationaryTarget(target.roll);
  if (target.type === "offset") return stationaryTarget(target.of);
  if (target.type === "proportional")
    return stationaryTarget(target.of) && (!target.toward ||
      stationaryTarget(target.toward))
      && (!target.x?.from || stationaryTarget(target.x.from))
      && (!target.y?.from || stationaryTarget(target.y.from))
      && (!target.z?.from || stationaryTarget(target.z.from));
  if (
    target.type === "root" ||
    target.type === "link" ||
    target.type === "site"
  )
    return target.entity ===
    undefined;
  return target.type === "world";
}

function locateSelf(
  rig: IRig,
  root: Frame,
  posed: NonNullable<ReturnType<NonNullable<IRig["resolve"]>>>,
  id: string,
  site?: string,
): IAutoMovieResult<Frame, IAutoMovieCompilerFinding, null> {
  if (id === rig.skeleton?.id) {
    if (site === undefined)
      return { success: true, value: structuredClone(root) };
    const local = rigSite(rig, posed, site);
    if (local)
      return { success: true, value: Rigid.prepareCompose(root)(local) };
  }
  return motionFailure(
    "motion.trunk",
    "reference",
    site ?? id,
    "a fixed target",
    "Missing target frame.",
  );
}
