import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanLimb,
  IAutoMovieRigidTransform as Frame,
  IAutoMoviePose,
  IAutoMovieResolvedBones,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { ApplyGoals } from "../human-action/ApplyGoals";
import type { IHumanAction } from "../human-action/IHumanAction";
import { bearsLoad } from "../human-action/bearsLoad";
import { prepareLimbFit } from "../human-action/prepareLimbFit";
import { prepareSupportBalanceModel } from "../human-support/prepareSupportBalanceModel";
import type { IRig } from "../performance/retainedRigs";
import type { IGoalContext } from "./IGoalContext";
import type { ITouchPull } from "./ITouchPull";
import { readTouchPulls } from "./readTouchPulls";
import { solveHipHinge } from "./solveHipHinge";

const LEGS = [
  ["leftLeg", "left"],
  ["rightLeg", "right"],
] as const satisfies readonly (readonly [AutoMovieHumanLimb, string])[];

/**
 * Let bodies lean at the hips where a touch needs more than their arms.
 *
 * The lean comes before the arms are fitted, so both arms start from the leaned
 * shoulders. The feet stay on the frames that the act gives them. A touch that
 * the arms bring about alone changes nothing.
 *
 * Only a body that its feet alone bear leans. Who is carried, sits, lies or
 * props itself on a hand stays as the act has it.
 *
 * @param context The bodies as their acts alone show them.
 * @param contacts What bears the bodies.
 * @param carried Bodies whose root follows a carrier.
 * @returns The leaned body at an instant, by the performers that a touch pulls.
 */
export function prepareTouchLeans(
  context: IGoalContext,
  actions: readonly IHumanAction[],
  contacts: readonly Reader.IContact[],
  carried: { has(performer: string): boolean },
): ReadonlyMap<string, ApplyGoals> {
  const pulls = new Map<string, ITouchPull[]>();
  for (const pull of readTouchPulls(context, actions)) {
    const { performer, begin, end } = pull;
    if (carried.has(performer) || contacts.some((contact) => contact.performer === performer &&
        contact.start < end && begin < contact.end && !contact.part.endsWith("Foot") && bearsLoad(contact))) continue;
    pulls.set(performer, [...pulls.get(performer) ?? [], pull]);
  }
  const leans = new Map<string, ApplyGoals>();
  for (const [performer, own] of pulls) {
    const lean: ApplyGoals | null = prepareLean(context, performer, own);
    if (lean) leans.set(performer, lean);
  }
  return leans;
}

function prepareLean(
  { rigs, terminal }: IGoalContext,
  performer: string,
  pulls: readonly ITouchPull[],
): ApplyGoals | null {
  const rig: IRig | undefined = rigs.get(performer);
  const legs = rig
    ? LEGS.map(([limb, side]) => ({
        limb,
        side,
        fit: prepareLimbFit(rig, limb),
      }))
    : [];
  if (!rig?.skeleton || !legs.length || legs.some(({ fit }) => !fit))
    return null;
  const skeleton: string = rig.skeleton.id;
  const masses = prepareSupportBalanceModel(rig);
  const { share } = Sampling.prepareMinimumJerk();

  /** How far a touch has its body at an instant, from zero to one. */
  function near(
    { begin, arrival, departure, end }: ITouchPull,
    { filmSecond: time, side }: Reader.IInstant,
  ): number {
    const left: boolean = side === "left" ||
      (side === undefined &&
      time === terminal);
    if (!(left ? begin < time && time <= end : begin <= time && time < end))
      return 0;
    return time < arrival
      ? share((time - begin) / (arrival - begin))
      : time > departure
        ? share((end - time) / (end - departure))
        : 1;
  }
  /** What the pulls ask for by now. A place is come to along a straight line, and a distance is closed evenly. */
  function demandsAt(instant: Reader.IInstant): ITouchPull.IDemand[] {
    return pulls.flatMap((pull) => {
      const part: number = near(pull, instant);
      const asked = part > 0 ? pull.read(instant) : null;
      if (!asked) return [];
      const distance: number = V.distance(asked.from, asked.to);
      if (distance <= asked.within) return [];
      return [
        asked.within > 0
          ? { ...asked, within: distance - (distance - asked.within) * part }
          : { ...asked, to: V.prepareLerp(asked.from, asked.to)(part) },
      ];
    });
  }

  return (instant, owner) => {
    const { bones } = owner;
    const demands = bones ? demandsAt(instant) : [];
    if (!bones || !demands.length) return { success: true, value: owner };
    const world = Rigid.prepareCompose(owner.root);
    const planted = legs.map(({ limb, side, fit }) => {
      const [hip, knee, foot] = (["UpperLeg", "LowerLeg", "Foot"] as const).map(
        (part) => world(Rigid.bone(bones[Index[`${side}${part}`]]!)),
      );
      const toes = bones[Index[`${side}Toes`]];
      return {
        limb,
        fit: fit!,
        hip: hip!.position,
        knee: knee!.position,
        foot: foot!,
        ankle: foot!.position,
        ball: toes ? world(Rigid.bone(toes)).position : foot!.position,
        length: V.distance(hip!.position, knee!.position) + V.distance(knee!.position, foot!.position),
      };
    });
    const pivot: Vector = V.scale(V.add(planted[0]!.hip, planted[1]!.hip), 0.5);

    // The mass stands between the ankle and the ball of the foot, with half of that way on either side.
    const room: number = Math.min(...planted.map(({ ankle, ball }) => V.horizontalDistance(ankle, ball))) /
      2;
    let mass: number = 0;
    let centre: Vector = { x: 0, y: 0, z: 0 };
    for (const segment of masses?.jacobianSegments ?? []) {
      const bone = bones[Index[segment.bone]];
      if (!bone || /(Leg|Foot|Toes)$/.test(segment.bone)) continue;
      mass += segment.mass;
      centre =
        V.addScaled(centre, Rigid.preparePoint(world(Rigid.bone(bone)))(segment.localCenter), segment.mass);
    }
    const { rotation, shift } = solveHipHinge({
      pivot,
      legs: planted,
      demands,
      trunk: masses && mass > 0
        ? {
            centre: V.scale(centre, 1 / mass),
            share: mass / masses.totalMass,
            room,
          }
        : null,
    });
    const root: Frame = {
      position: V.add(
        V.add(pivot, shift),
        Q.rotateVector(rotation, V.subtract(owner.root.position, pivot)),
      ),
      rotation: Q.normalize(Q.multiply(rotation, owner.root.rotation)),
    };

    let pose: IAutoMoviePose = owner.motion?.pose ??
      { skeleton, root: null, joints: [] };
    let posed: IAutoMovieResolvedBones = bones;
    const limbs: Reader.ILimb[] = [...owner.limbs];
    for (const { limb, fit, knee, foot, length } of planted) {
      const index: number = limbs.findIndex((item) => item.limb === limb);
      const stood: Reader.ILimb | undefined = limbs[index];
      // The knee keeps to the side to which the body faces.
      const bend: Vector = V.addScaled(
        knee,
        Q.rotateVector(owner.root.rotation, { x: 0, y: 0, z: 1 }),
        length,
      );
      const fitted = fit(
        root,
        pose,
        posed,
        { point: foot.position, rotation: foot.rotation, bend, reach: "exact" },
        stood?.action ?? "lean",
      );
      if (!fitted.success) return { success: false, value: owner,
        errors: fitted.errors.map((error) => ({ ...error, location: { subject: owner.id, filmTime: instant.filmSecond } })) };
      ({ pose, bones: posed } = fitted.value);
      if (stood)
        limbs[index] =
          { ...fitted.value.observation, contacts: stood.contacts, limits: stood.limits };
    }
    return {
      success: true,
      value: {
        ...owner,
        root,
        bones: posed,
        limbs,
        motion: { pose, expression: owner.motion?.expression ?? null },
        velocity: null,
        angularVelocity: null,
      },
    };
  };
}
