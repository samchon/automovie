import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanLimb,
  AutoMovieHumanoidBone,
  IAutoMovieCompilerFinding,
  IAutoMovieHumanLimbGoal,
  IAutoMovieMinimumJerk,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { BODY_LIMBS } from "../body-solve/BODY_LIMBS";
import type { IBodyPin } from "../body-solve/IBodyPin";
import type { ILimbHold } from "../human-support/ILimbHold";
import type { IStanceLive } from "../human-support/IStanceLive";
import type { ISupportInput } from "../human-support/ISupportInput";
import type { ISupportTrack } from "../human-support/ISupportTrack";
import { prepareLimbWays } from "../human-support/prepareLimbWays";
import { swingOver } from "../human-support/swingOver";
import type { ITravelPose } from "../human-travel/ITravelPose";
import { motionFailure } from "../motion/motionFailure";
import type { IFloorPosture } from "./IFloorPosture";
import type { IFloorScript } from "./IFloorScript";
import type { IFloorSpan } from "./IFloorSpan";
import type { IFloorStage } from "./IFloorStage";
import type { IFloorWindow } from "./IFloorWindow";
import { bearsWeight } from "./bearsWeight";
import { floorSite } from "./floorSite";
import { floorWindows } from "./floorWindows";
import { holdFloorLimb } from "./holdFloorLimb";
import { joinStages } from "./joinStages";
import { pinShin } from "./pinShin";
import { placeStages } from "./placeStages";
import { prepareFloorHang } from "./prepareFloorHang";
import { prepareFloorPostures } from "./prepareFloorPostures";
import { turnBetween } from "./turnBetween";

/** The whole body at one instant. */
interface ILive extends IStanceLive {
  posture: IFloorPosture & IStanceLive["posture"];
}

/**
 * Lead a body over the floor through postures and their bearings.
 *
 * The attitude and the joints go from rest to rest along the smoothest way
 * (Flash and Hogan 1985, J. Neurosci. 5:1688). The root hangs on the parts that
 * bear through. Hands and feet are goals, and trunk and shins are pins. No limb
 * is fitted, and neither reach nor balance is judged: the solve of the whole body
 * does both.
 *
 * @returns A refusal where the rig lacks a bearing part or the clock is not ordered.
 */
export function prepareFloorTrack(
  { row, rig, joints }: Pick<ISupportInput, "row" | "rig" | "joints">, script: IFloorScript,
): IAutoMovieResult<ISupportTrack, IAutoMovieCompilerFinding, null> {
  const { stages, floor, support, counterpart, lift, unbalanced } = script;
  function fail(reason: string): IAutoMovieResult<ISupportTrack, IAutoMovieCompilerFinding, null> {
    return motionFailure("motion.floor", "contact", row.action, "ordered postures of a measured body on the floor", reason);
  }
  if (!rig.skeleton || !rig.resolve || !floorSite(rig, "hips")) return fail("The body has no measured skeleton.");
  if (stages.length < 2 || !stages[0]!.root) return fail("The body needs an entry and a posture to reach.");
  if (stages.some(({ second }: IFloorStage, i: number): boolean => i > 0 && !(second > stages[i - 1]!.second)))
    return fail("The postures must follow each other in time.");
  for (const { bearings } of stages) for (const { site } of bearings)
    if (!floorSite(rig, site)) return fail("The body has no bearing site " + site + ".");

  const jerk: Sampling.IMinimumJerk = Sampling.prepareMinimumJerk();
  const read = prepareFloorPostures({ skeleton: rig.skeleton.id, resolve: rig.resolve, joints, stages });
  const postures: readonly IFloorPosture[] = stages.map((_: IFloorStage, i: number): IFloorPosture => i ? read(i - 1, 1) : read(0, 0));
  const spans: readonly IFloorSpan[] = stages.slice(1).map((to: IFloorStage, k: number): IFloorSpan => joinStages(stages[k]!, to));
  const hangs = spans.map(({ through, lead, turning }: IFloorSpan) => prepareFloorHang({ rig, lead, bearings: through, turning }));
  const { bearing, balanced } = placeStages({ rig, stages, postures, spans, hangs, floor });
  const windows: readonly IFloorWindow[] = floorWindows({ rig, stages, postures, spans, roots: bearing, floor });
  const turns: readonly IAutoMovieVector3[] = spans.map((_: IFloorSpan, k: number): IAutoMovieVector3 =>
    turnBetween(stages[k]!.rotation, stages[k + 1]!.rotation));
  // What the hanging root lacks at both ends of a span is made up over it.
  const rests = spans.map((_: IFloorSpan, k: number): ((share: number) => IAutoMovieVector3) => V.prepareLerp(
    V.subtract(balanced[k]!, hangs[k]!(postures[k]!)), V.subtract(balanced[k + 1]!, hangs[k]!(postures[k + 1]!))));

  function live(second: number, left: boolean): ILive {
    let k: number = 0;
    while (k < spans.length - 1 && (stages[k + 1]!.second < second || (!left && stages[k + 1]!.second === second))) ++k;
    const from: number = stages[k]!.second, seconds: number = stages[k + 1]!.second - from;
    const time: number = Math.max(0, Math.min(1, (second - from) / seconds));
    const { s, ds }: IAutoMovieMinimumJerk.IProfile = jerk.profile(time);
    const posture: IFloorPosture = s === 0 ? postures[k]! : s === 1 ? postures[k + 1]! : read(k, s);
    const position: IAutoMovieVector3 = s === 0 ? balanced[k]! : s === 1 ? balanced[k + 1]! : V.add(hangs[k]!(posture), rests[k]!(s));
    return {
      second, left, velocity: null, bones: posture.bones, root: { position, rotation: posture.rotation },
      posture: { ...posture, heading: 0, turning: 0, spin: V.scale(turns[k]!, ds / seconds) },
    };
  }

  const start: number = stages[0]!.second, end: number = stages.at(-1)!.second;
  const knots: readonly number[] = stages.map(({ second }: IFloorStage): number => second);
  const ways = (Object.keys(BODY_LIMBS) as AutoMovieHumanLimb[]).flatMap((limb: AutoMovieHumanLimb) => {
    const tip: AutoMovieHumanoidBone = BODY_LIMBS[limb][2];
    if (!BODY_LIMBS[limb].every((bone: AutoMovieHumanoidBone): boolean => rig.parents.has(bone))) return [];
    const holds: ILimbHold[] = windows.filter((window: IFloorWindow): boolean => window.bearing.part === tip)
      .map((window: IFloorWindow): ILimbHold => holdFloorLimb(rig, tip, window, postures[window.stage]!))
      .sort((a: ILimbHold, b: ILimbHold): number => a.start - b.start);
    function carry(before: ILimbHold, after: ILimbHold): ((now: IStanceLive) => IAutoMovieRigidTransform) | undefined {
      if (lift === undefined) return undefined;
      return (now: IStanceLive): IAutoMovieRigidTransform =>
        swingOver(before.at(now), after.at(now), lift, (now.second - before.end) / (after.start - before.end));
    }
    return holds.length ? [{ limb, way: prepareLimbWays({ limb, holds, knots, start, end, driven: false, carry }) }] : [];
  });

  const weighted: readonly IFloorWindow[] = windows.filter(({ bearing: { part } }: IFloorWindow): boolean => bearsWeight(part));
  const borne: readonly IBodyPin[] = weighted.map(({ bearing: { site }, start: a, kept, place }: IFloorWindow): IBodyPin => {
      const { bone, frame } = floorSite(rig, site)!;
      return {
        performer: row.performer, action: row.action, bone, local: frame, start: a, end: kept,
        at({ filmSecond, side }: Reader.IInstant): IBodyPin.IPlace | null {
          if (filmSecond < a || filmSecond > kept) return null;
          const now: ILive = live(filmSecond, side === "left");
          // The flesh around the site bears, so its height follows the posture.
          const { y }: IAutoMovieVector3 = Rigid.prepareCompose(now.root)(
            Rigid.prepareCompose(Rigid.bone(now.bones[Index[bone]]!))(frame)).position;
          return { position: { ...place, y }, rotation: null, reach: "exact", terms: null };
        },
      };
    });

  const pins: IBodyPin[] = borne.filter(({ start: a, end: b }: IBodyPin): boolean => a < b);
  // A shin may land and lift at the same rest, and still swings from there.
  if (lift !== undefined) for (const [i, before] of weighted.entries()) {
    const j: number = weighted.findIndex(({ bearing: { part }, start: next }: IFloorWindow, k: number): boolean =>
      k > i && part === before.bearing.part && next > before.end);
    if (before.bearing.part.endsWith("LowerLeg") && j > 0) pins.push(pinShin(borne[i]!, before, borne[j]!, weighted[j]!, lift));
  }

  const contacts: Reader.IContact[] = [];
  const footfalls: Reader.IFootfall[] = [];
  for (const { bearing: { part, kind, region, support: own }, start: a, end: b, place, stage } of windows) {
    if (a > row.interval.end) continue;
    contacts.push({ performer: row.performer, action: row.action, part, kind, region, support: own ?? support, counterpart: counterpart ?? null,
      start: a, end: Math.min(b, row.interval.end) });
    const stood: boolean = stage > 0 && spans[stage - 1]!.through.some((item): boolean => item.part === part);
    if ((part === "leftFoot" || part === "rightFoot") && stage > 0 && !stood) footfalls.push({
      performer: row.performer, foot: part, filmSecond: a, point: place, velocity: { x: 0, y: 0, z: 0 },
      id: [row.performer, row.action, ...row.occurrence.path, ...row.occurrence.iterations, part, a].join("/"),
    });
  }
  function at(second: number, left: boolean): ITravelPose {
    const now: ILive = live(second, left);
    const limbs: Partial<Record<AutoMovieHumanLimb, IAutoMovieHumanLimbGoal>> = {};
    for (const { limb, way } of ways) {
      const goal: IAutoMovieHumanLimbGoal | undefined = way.read(now);
      if (goal) limbs[limb] = goal;
    }
    return { root: now.root, velocity: null, angularVelocity: now.posture.spin, joints: now.posture.joints, limbs };
  }
  return { success: true, value: {
    contacts, footfalls, pins, unbalanced, at,
    knots: [...new Set([...knots, ...ways.flatMap(({ way }): readonly number[] => way.knots)])].sort((a, b): number => a - b),
  } };
}
