import {
  AutoMovieEngineFilmTolerance,
  AutoMovieEngineMath,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanJacobian,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSupport,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { prepareHumanBodyFitMerit } from "../../posture/internal/prepareHumanBodyFitMerit";
import { HumanFitPairs } from "../../posture/internal/HumanFitPairs";
import { preparePoseBones } from "../../posture/internal/preparePoseBones";
import { prepareResolveHumanPosture } from "../../posture/internal/prepareResolveHumanPosture";
import { admittedSupportPosture } from "./admittedSupportPosture";
import { prepareBilateralSupport } from "./prepareBilateralSupport";
import { preparePairedFloorSupport } from "./preparePairedFloorSupport";
import { prepareRaisedKneeSupport } from "./prepareRaisedKneeSupport";
import { prepareSupportContactForm } from "./prepareSupportContactForm";
import { prepareSupportSeed } from "./prepareSupportSeed";
import { supportContactOnFloor } from "./supportContactOnFloor";
import {
  type ISupportKeyHeelsPlaced,
  prepareSupportKeyHeels,
} from "./supportKeyHeels";
import {
  prepareSupportContactPoints,
  type ISupportContactForm,
  type ISupportContactPlaced,
  type SupportContactForm,
  type SupportContactPlace,
} from "./supportContact";
import { prepareBlendHumanJointBetween } from "../../posture/internal/prepareBlendHumanJointBetween";
import { prepareBlendHumanJoint } from "../../posture/internal/prepareBlendHumanJoint";
import type { IHumanBodyFitMeritEvaluation } from "../../posture/internal/IHumanBodyFitMeritEvaluation";
import type { IHumanBodyFitMeritMerit } from "../../posture/internal/IHumanBodyFitMeritMerit";
import { prepareHumanCollidersLowest } from "../../posture/internal/prepareHumanCollidersLowest";
import { prepareHumanFitVariablesVector } from "../../posture/internal/prepareHumanFitVariablesVector";
import { HUMAN_FIT_VARIABLES_BODY } from "../../posture/internal/HUMAN_FIT_VARIABLES_BODY";
import { HUMAN_BODY_FIT_PRICE } from "../../posture/internal/HUMAN_BODY_FIT_PRICE";
import { prepareHumanBodyFitFit } from "../../posture/internal/prepareHumanBodyFitFit";

/*
 * A support planner's key postures (`support`): one solved on a stance's
 * contacts by the whole-body fit, and the trajectory between two of them.
 */

/*
 * The whole-body variables of a plan whose hands brace on a rigid aid frame:
 * every body variable but the root's roll. Unbraced, a lift key raises the
 * swing foot most cheaply by rolling the whole body about the stance foot
 * (7 degrees at the stock walker's lifts), which swings a shoulder 0.14 m
 * off the frame's rail. Walker users instead load and steady the trunk
 * through both arms on the frame (Bachschmidt, Harris and Simoneau 2001,
 * IEEE Trans Neural Syst Rehabil Eng 9:96), so a braced key lifts the foot
 * by the legs and keeps the trunk level.
 */
export const SUPPORT_KEY_BRACED: readonly IAutoMovieMotionHumanJacobian.IVariable[] =
  HUMAN_FIT_VARIABLES_BODY.filter(
    (v: IAutoMovieMotionHumanJacobian.IVariable): boolean =>
      !(v.kind === "heading" && v.axis === "roll"),
  );

/*
 * The solver's measured miss of one target.
 */
export type SupportKeyResidual =
  IAutoMovieMotionHumanBodyFitTypes.IResult["residuals"][number];

/*
 * A joint's clinical angles, degrees.
 */
type JointAngles = readonly [number, number, number];

/*
 * A posture's joint and its angles.
 */
type Joint = [AutoMovieHumanoidBone, JointAngles | undefined];

/*
 * One fixed union joint; absent tuples keep their original fresh-zero rule.
 */
export interface ISupportKeyBlendPair {
  /*
   * The canonical joint name in original union order.
   */
  bone: AutoMovieHumanoidBone;

  /*
   * The joint's fixed-endpoint reader, an absent endpoint at clinical zero.
   */
  read: (ratio: number) => readonly [number, number, number];
}

/*
 * A contact with no authored or previously laid world position yet.
 */
type ContactPoint = IAutoMovieVector3 | null;

interface IPreferredAnchorsItem {
  contact: IAutoMovieMotionHumanSupport.IContact;
  at: IAutoMovieVector3;
}

/*
 * The key posture on a set of contacts, refused where a contact misses.
 * Parameter body: The body.
 * Parameter miss: How far a contact may miss its target, millimetres.
 * Parameter form: The contact frames for the plan's unchanged body, including its
 * measured quiet-foot normals.
 * Parameter braced: Whether both hands brace on a rigid aid frame through the
 * plan, so the fit keeps the preferred posture's roll (`BRACED`).
 * Parameter fixedStation: A contact whose authored point must remain fixed.
 * Returns: The solver of one key.
 */
export function prepareSupportKeySolved(
  body: IAutoMovieMotionHumanBody,
  miss: number,
  form: SupportContactForm = prepareSupportContactForm(body),
  braced: boolean = false,
  fixedStation?: (contact: ISupportContactPlaced) => boolean,
): SupportKeySolve {
  const heels: ReturnType<typeof prepareSupportKeyHeels> =
    prepareSupportKeyHeels(body, miss);
  const variables: readonly IAutoMovieMotionHumanJacobian.IVariable[] = braced
    ? SUPPORT_KEY_BRACED
    : HUMAN_FIT_VARIABLES_BODY;
  const pairs: ReturnType<typeof HumanFitPairs> = HumanFitPairs(body);
  const vector: ReturnType<typeof prepareHumanFitVariablesVector> =
    prepareHumanFitVariablesVector(variables);
  const pairedFloor: ReturnType<typeof preparePairedFloorSupport> =
    preparePairedFloorSupport(body);
  const raisedKnee: ReturnType<typeof prepareRaisedKneeSupport> =
    prepareRaisedKneeSupport(body);
  const seedOf: ReturnType<typeof prepareSupportSeed> =
    prepareSupportSeed(body);
  const bilateral: ReturnType<typeof prepareBilateralSupport> =
    prepareBilateralSupport(body);
  const fit: ReturnType<typeof prepareHumanBodyFitFit> =
    prepareHumanBodyFitFit({
      body,
      // An unbraced fit keeps the default variable set, unchanged.
      ...(braced ? { variables } : {}),
    });
  return (
    preferred: IAutoMovieMotionHumanPosture,
    from: IAutoMovieMotionHumanPosture,
    contacts: readonly ISupportContactPlaced[],
    at: SupportContactPlace,
    label: string,
    swings: readonly IAutoMovieMotionHumanBodyFitTypes.ITarget[] = [],
    held: boolean = false,
    stancePrefer: boolean = false,
  ): IAutoMovieMotionHumanPosture => {
    const points: ContactPoint[] = contacts.map(at);
    const forms: ISupportContactForm[] = contacts.map(
      (c: ISupportContactPlaced, k: number): ISupportContactForm =>
        form(c)(points[k]!),
    );
    const bearing: RegExp[] = forms.flatMap((f: ISupportContactForm): RegExp[] =>
      f.bearing === undefined ? [] : [f.bearing],
    );
    const holding: IAutoMovieMotionHumanBodyFitTypes.ITarget[] = [
      ...forms.map(
        (f: ISupportContactForm): IAutoMovieMotionHumanBodyFitTypes.ITarget =>
          f.target,
      ),
      ...heels(
        from,
        preferred,
        contacts.map(
          (contact: ISupportContactPlaced, k: number): ISupportKeyHeelsPlaced => ({
            contact,
            point: points[k]!,
          }),
        ),
        stancePrefer,
      ),
    ];
    const targets: IAutoMovieMotionHumanBodyFitTypes.ITarget[] = [
      ...holding,
      ...swings,
    ];
    // Select the less violated of the previous solution and the geometrically
    // placed preference before the one SQP solve. This is a seed selection,
    // not a retry: both candidates are measured on the same full merit rows.
    const merit: IHumanBodyFitMeritMerit = prepareHumanBodyFitMerit({
      body,
      posture: preferred,
      variables,
      targets,
      angles: [],
      bearing,
      pairs,
      key: vector(preferred),
      price: HUMAN_BODY_FIT_PRICE,
    });
    const stated: IHumanBodyFitMeritEvaluation = merit.evaluate(
      vector(preferred),
    );
    if (merit.holds(stated.misses))
      return admittedSupportPosture(preferred, stated.r.written);
    if (swings.length === 0) {
      const paired: ReturnType<typeof pairedFloor> = pairedFloor(
        preferred,
        from,
        contacts,
        targets,
        bearing,
        merit,
      );
      if (paired !== undefined) return paired;
    }
    const previous: IHumanBodyFitMeritEvaluation =
      preferred === from ? stated : merit.evaluate(vector(from));
    if (held && merit.holds(previous.misses))
      return admittedSupportPosture(from, previous.r.written);
    let start: IAutoMovieMotionHumanPosture =
      stated.violation < previous.violation ? preferred : from;
    if (!merit.holds(previous.misses)) {
      if (swings.length === 0) {
        const closed: ReturnType<typeof raisedKnee> = raisedKnee(
          preferred,
          from,
          contacts,
          holding,
          bearing,
          merit,
        );
        if (closed !== undefined) return closed;
      }
      const aligned: ReturnType<typeof seedOf> = seedOf(
        preferred,
        contacts,
        holding,
      );
      if (aligned !== undefined) {
        const corrected: IHumanBodyFitMeritEvaluation = merit.evaluate(
          vector(aligned),
        );
        if (merit.holds(corrected.misses))
          return admittedSupportPosture(aligned, corrected.r.written);
        if (corrected.violation < Math.min(stated.violation, previous.violation))
          start = aligned;
      }
    }
    function fitted(
      on: IAutoMovieMotionHumanBodyFitTypes.ITarget[],
      seed: IAutoMovieMotionHumanPosture = start,
    ): IAutoMovieMotionHumanBodyFitTypes.IResult {
      return fit({
        posture: preferred,
        start: seed,
        targets: on,
        bearing,
      });
    }
    function misses(r: IAutoMovieMotionHumanBodyFitTypes.IResult): boolean {
      return r.residuals.some(
        (residual: SupportKeyResidual, k: number): boolean =>
          k < contacts.length && points[k] !== null && residual.point > miss,
      );
    }
    // A stepping part's swing is an aim of the step, never one of what
    // bears: where its top cannot be reached with every contact kept (a
    // large body's leg brought forward from the hands and knees), the key
    // is the supports' posture without it, and a contact that misses there
    // is refused.
    let result: IAutoMovieMotionHumanBodyFitTypes.IResult = fitted(targets);
    if (swings.length > 0 && misses(result)) result = fitted(holding);
    // The preceding support can leave a limb against its range boundary.
    // The authored stance supplies its own articulation on the other side
    // of that boundary, even when its initial aggregate error is larger.
    if (start !== preferred && misses(result)) {
      const statedFit: IAutoMovieMotionHumanBodyFitTypes.IResult = fitted(
        holding,
        preferred,
      );
      if (!misses(statedFit)) result = statedFit;
    }
    // A three-support predecessor may be closer in aggregate while its
    // fourth limb is on the wrong side of a joint limit. A fully bilateral
    // support has a second physical branch from the already placed side.
    if (misses(result)) {
      const symmetric: ReturnType<typeof bilateral> = bilateral(
        from,
        contacts,
        forms.map(
          (form: ISupportContactForm): typeof form.target => form.target,
        ),
      );
      if (symmetric !== undefined) {
        const paired: IAutoMovieMotionHumanBodyFitTypes.IResult = fitted(
          holding,
          symmetric,
        );
        if (!misses(paired)) result = paired;
      }
    }
    const stations: readonly boolean[] | undefined =
      fixedStation === undefined ? undefined : contacts.map(fixedStation);
    const stationMiss: number = (1000 * AutoMovieEngineFilmTolerance.SITE) / 2;
    if (
      stations?.some((fixed, k) =>
        fixed && result.residuals[k]!.point > stationMiss,
      ) === true
    ) {
      // Get close with the ordinary support fit first. Then refine only when
      // it left a material station outside the slip budget. Contact angles
      // keep their ordinary soft preference.
      const angles: IAutoMovieMotionHumanBodyFitTypes.ITarget[] = [];
      const locked = holding.map(
        (target, k): IAutoMovieMotionHumanBodyFitTypes.ITarget => {
          if (stations[k] !== true) return target;
          const { normal, rotation, ...point } = target;
          if (normal !== undefined || rotation !== undefined)
            angles.push({ ...target, axes: [] });
          return { ...point, required: true };
        },
      );
      result = fitted([...locked, ...angles], result.posture);
    }
    result.residuals.forEach((r: SupportKeyResidual, k: number): void => {
      const limit: number = stations?.[k] === true ? stationMiss : miss;
      if (k < contacts.length && points[k] !== null && r.point > limit)
        throw new AutoMovieMotionHumanRefusal({
          kind: "reach",
          axis: "stances",
          value: r.point,
          reason: `the ${contacts[k]!.part} misses its target by ${r.point.toFixed(1)} mm at ${label}, past the ${limit} mm a contact may miss by`,
          fix: "move the target nearer the stance's other contacts, or add a stance between",
        });
    });
    return result.posture;
  };
}

/*
 * The solver of one key.
 * Parameter preferred: The posture kept nearest.
 * Parameter from: The key before, the seed.
 * Parameter contacts: The contacts.
 * Parameter at: Each contact's target point.
 * Parameter label: The key's name, for the refusal.
 * Parameter swings: The targets of the parts stepping, which bear on nothing;
 * none when absent.
 * Parameter held: Whether the preceding transfer already established this
 * stance's preference and exact contact set.
 * Parameter stancePrefer: Whether `preferred` is the stance's own stated
 * posture (`prefer`), placed and turned for this stance; a foot set down
 * anew then takes its heading (`prepareSupportKeyHeels`).
 * Returns: The posture.
 * A `reach` refusal on `stances` when a placed contact
 * misses by more than `miss`.
 */
export type SupportKeySolve = (
  preferred: IAutoMovieMotionHumanPosture,
  from: IAutoMovieMotionHumanPosture,
  contacts: readonly ISupportContactPlaced[],
  at: SupportContactPlace,
  label: string,
  swings?: readonly IAutoMovieMotionHumanBodyFitTypes.ITarget[],
  held?: boolean,
  stancePrefer?: boolean,
) => IAutoMovieMotionHumanPosture;

/*
 * A stance's preferred posture: its stated posture (`prefer`) over the key
 * before it, turned by the stance's turn and rested on the floor by its
 * lowest collider and moved across the floor so its contacts that already
 * have a place lie over them, a seed the fit then places by what bears; the
 * posture the body entered with when the stance states none.
 * Parameter body: The body.
 * Parameter base: The posture the body entered with, by its joint angles.
 * Parameter stance: The stance.
 * Returns: The reader, of the key before and of each contact's place, world
 * metres, or null for one without, none placed when absent: the posture.
 */
export function prepareSupportKeyPreferred(
  body: IAutoMovieMotionHumanBody,
  base: IAutoMovieMotionHumanPosture,
  stance: IAutoMovieMotionHumanSupport.IStance,
): (
  from: IAutoMovieMotionHumanPosture,
  place?: (
    c: IAutoMovieMotionHumanSupport.IContact,
  ) => IAutoMovieVector3 | null,
) => IAutoMovieMotionHumanPosture {
  const preferred: IAutoMovieMotionHumanSupport.IStance["prefer"] =
    stance.prefer;
  if (preferred === undefined) return (): IAutoMovieMotionHumanPosture => base;
  const bonesOf: ReturnType<typeof preparePoseBones> = preparePoseBones(body);
  const resolve: ReturnType<typeof prepareResolveHumanPosture> =
    prepareResolveHumanPosture(body);
  const lowest: ReturnType<typeof prepareHumanCollidersLowest> =
    prepareHumanCollidersLowest(body);
  const shape: Omit<IAutoMovieMotionHumanPosture, "root"> = {
    yaw: base.yaw + (stance.turn ?? 0),
    pitch: preferred.pitch,
    roll: preferred.roll,
    // A stated posture is a whole one: what it leaves unstated hangs as the
    // body's relaxed arms (`stand.relaxed`), not as the entry held it.
    joints: {
      ...base.joints,
      ...body.relaxed,
      ...preferred.joints,
    },
    limbs: {},
  };
  return (
    from: IAutoMovieMotionHumanPosture,
    place: (
      c: IAutoMovieMotionHumanSupport.IContact,
    ) => IAutoMovieVector3 | null = (): null => null,
  ): IAutoMovieMotionHumanPosture => {
    const anchors: IPreferredAnchorsItem[] = stance.contacts.flatMap(
      (c: IAutoMovieMotionHumanSupport.IContact): IPreferredAnchorsItem[] => {
        const at: IAutoMovieVector3 | null = place(c);
        return at === null ? [] : [{ contact: c, at }];
      },
    );
    const turned: IAutoMovieMotionHumanPosture = { ...shape, root: from.root };
    let dx: number = 0;
    let dy: number = 0;
    let dz: number = 0;
    prepareSupportContactPoints(body, anchors)(turned).forEach(
      (now: IAutoMovieVector3, i: number): void => {
        const { at }: IPreferredAnchorsItem = anchors[i]!;
        dx += (at.x - now.x) / anchors.length;
        if (at.y > 0) dy += (at.y - now.y) / anchors.length;
        dz += (at.z - now.z) / anchors.length;
      },
    );
    const keyed: IAutoMovieMotionHumanPosture = {
      ...turned,
      root: {
        x: turned.root.x + dx,
        y: turned.root.y + dy,
        z: turned.root.z + dz,
      },
    };
    const low: number = lowest(bonesOf(resolve(keyed).pose));
    const grounded: boolean = stance.contacts.some(
      (c: IAutoMovieMotionHumanSupport.IContact): boolean =>
        supportContactOnFloor(place(c)),
    );
    return {
      ...keyed,
      root: {
        ...keyed.root,
        y: keyed.root.y - (grounded ? low : Math.min(0, low)),
      },
    };
  };
}

/*
 * Prepare interpolation between two joint-space support keys the caller holds
 * unchanged: each joint on its own range (`blendHumanJoint`), the root
 * linearly and the heading the shorter way. Reads take the share unclipped;
 * outputs carry no limb goals.
 * Parameter body: The unchanged body and its canonical axes/ranges.
 * Parameter a: The fixed key at zero progress, in world metres and degrees.
 * Parameter b: The fixed key at full progress in the same frame.
 * Returns: A reader of the share, with a fresh posture and joint map.
 */
export function prepareSupportKeyBlended(
  body: IAutoMovieMotionHumanBody,
  a: IAutoMovieMotionHumanPosture,
  b: IAutoMovieMotionHumanPosture,
): (ratio: number) => IAutoMovieMotionHumanPosture {
  const blend: ReturnType<typeof prepareBlendHumanJoint> =
    prepareBlendHumanJoint(body);
  const pairs: ISupportKeyBlendPair[] = [];
  for (const [bone, from] of Object.entries(a.joints) as Joint[]) {
    const to: JointAngles | undefined = b.joints[bone];
    pairs.push({
      bone,
      read:
        from !== undefined && to !== undefined
          ? prepareBlendHumanJointBetween(body, bone)(from, to)
          : blend(bone)(from ?? [0, 0, 0], to ?? [0, 0, 0]),
    });
  }
  // The second key's own joints leave their rest.
  for (const [bone, to] of Object.entries(b.joints) as Joint[])
    if (a.joints[bone] === undefined)
      pairs.push({ bone, read: blend(bone)([0, 0, 0], to ?? [0, 0, 0]) });
  const root: (u: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(a.root, b.root);
  const yaw: number = AutoMovieEngineMath.wrapDegrees(b.yaw - a.yaw);
  const pitch: number = b.pitch - a.pitch;
  const roll: number = b.roll - a.roll;
  return (ratio: number): IAutoMovieMotionHumanPosture => {
    const joints: IAutoMovieMotionHumanPosture["joints"] = {};
    for (const pair of pairs) joints[pair.bone] = pair.read(ratio);
    return {
      root: root(ratio),
      yaw: a.yaw + yaw * ratio,
      pitch: a.pitch + pitch * ratio,
      roll: a.roll + roll * ratio,
      joints,
      limbs: {},
    };
  };
}
