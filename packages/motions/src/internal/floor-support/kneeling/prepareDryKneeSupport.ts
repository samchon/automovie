import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { HUMAN_FOOT_BEARING } from "../../foot-support/HUMAN_FOOT_BEARING";
import { HUMAN_MATERIAL_CONTACT_NORMAL } from "../../material-contact/geometry/HUMAN_MATERIAL_CONTACT_NORMAL";
import type { IHumanMaterialContactFace } from "../../material-contact/geometry/IHumanMaterialContactFace";
import type { IHumanMaterialContactInterval } from "../../material-contact/timing/IHumanMaterialContactInterval";
import type { IHumanMaterialContactSite } from "../../material-contact/geometry/IHumanMaterialContactSite";
import type { IHumanPoseBones } from "../../body-kinematics/IHumanPoseBones";
import { prepareCarryHumanPosture } from "../../body-kinematics/prepareCarryHumanPosture";
import {
  prepareHumanMaterialContact,
} from "../../material-contact/site/prepareHumanMaterialContact";
import { prepareHumanMaterialContactBody } from "../../material-contact/geometry/prepareHumanMaterialContactBody";
import { prepareHumanMaterialContactFloorBones } from "../../material-contact/geometry/prepareHumanMaterialContactFloorBones";
import { prepareHumanMaterialContactIntervals } from "../../material-contact/timing/prepareHumanMaterialContactIntervals";
import { prepareHumanMaterialContactWorld } from "../../material-contact/geometry/prepareHumanMaterialContactWorld";
import { prepareHumanSampledTrajectory } from "../../posture-curves/sampling/prepareHumanSampledTrajectory";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";

/**
 * Measure the held knee/shin exterior at the nominal landing, stance and
 * release of a kneel or crawl. Prepare a small pelvis correction where an
 * actual surface receives it, leaving toe and hand IK goals on their existing
 * targets. The selected surface follows its material frame.
 */
export function prepareDryKneeSupport(
  context: Context,
  plan: IAutoMovieMotionHumanActionPlan,
): IAutoMovieMotionHumanActionPlan {
  // Each declared window's prepared support, beside the window in the plan.
  const candidates: (IContact | undefined)[] = plan.contacts.map(
    (window: IAutoMovieMotionHumanContactWindow): IContact | undefined => {
      if (
        window.kind !== "bear" ||
        (window.part !== "leftLowerLeg" && window.part !== "rightLowerLeg")
      )
        return undefined;
      const side: AutoMovieHumanSide =
        window.part === "leftLowerLeg" ? "left" : "right";
      const bone: AutoMovieHumanoidBone = `${side}LowerLeg`;
      const names: readonly AutoMovieHumanoidBone[] = [bone];
      const start: number = window.start * plan.end;
      const end: number = window.end * plan.end;
      const support: IAutoMovieMotionHumanContactWindow.ISupport =
        window.support;
      if (support.kind === "ground") {
        const height: number = support.height ?? 0;
        const sample: ReturnType<typeof prepareHumanMaterialContactFloorBones> =
          prepareHumanMaterialContactFloorBones(context.body, names);
        return {
          window,
          side,
          start,
          end,
          up: 1,
          bones: preparePoseBones(context.body, names),
          sample: (bones: IAutoMovieResolvedBones): Measure | undefined =>
            sample(bones, height),
          world: (point: IAutoMovieVector3): IAutoMovieVector3 => ({
            ...point,
            y: height,
          }),
        };
      }
      if (support.kind !== "prop" || support.point === undefined)
        return undefined;
      const site: IHumanMaterialContactSite | undefined =
        prepareHumanMaterialContact(
          context.prop(support.subject),
          support.point,
        )(context.offset);
      if (site === undefined) return undefined;
      const face: IHumanMaterialContactFace = site.at(context.offset);
      const up: number = AutoMovieEngineQuaternion.rotateVectorY(
        face.frame.rotation,
        HUMAN_MATERIAL_CONTACT_NORMAL,
      );
      if (up <= 0) return undefined;
      const sample: ReturnType<typeof prepareHumanMaterialContactBody> =
        prepareHumanMaterialContactBody(
          context.body,
          names,
          site.prepareContact(),
        );
      return {
        window,
        side,
        start,
        end,
        up,
        site,
        bones: preparePoseBones(context.body, names),
        sample: (bones: IAutoMovieResolvedBones): Measure | undefined =>
          sample(bones, face.frame),
        world: prepareHumanMaterialContactWorld(face),
      };
    },
  );
  const contacts: IContact[] = candidates.filter(
    (contact: IContact | undefined): contact is IContact =>
      contact !== undefined,
  );
  if (contacts.length === 0) return plan;

  const first: number = Math.min(
    ...contacts.map((contact: IContact): number => contact.start),
  );
  const last: number = Math.max(
    ...contacts.map((contact: IContact): number => contact.end),
  );
  const approach: number = Math.min(0.1, first);
  const release: number = Math.min(0.1, plan.end - last);
  const ending: readonly IContact[] = contacts.filter(
    (contact: IContact): boolean => contact.end === last,
  );
  const knees: IAutoMovieMotionHumanActionPlan.Read =
    plan.preparePosture?.(CHANNELS) ?? plan.posture;
  const resolve = prepareResolveHumanPosture(context.body);
  let pair: IHumanPoseBones | undefined;
  const ease = AutoMovieEngineMotionSampling.prepareMinimumJerk().share;
  const height: (t: number) => number[] = prepareHumanSampledTrajectory({
    start: first - approach,
    end: last + release,
    marks: contacts.flatMap((contact: IContact): number[] => [
      contact.start,
      contact.end,
    ]),
    sample: (t: number): readonly number[] => {
      const clamped: number = Math.min(last, Math.max(first, t));
      // After the last window, fade from its closing correction.
      const active: readonly IContact[] = clamped === last
        ? ending
        : contacts.filter(
            (contact: IContact): boolean =>
              contact.start <= clamped && clamped < contact.end,
          );
      const raw: IAutoMovieMotionHumanPosture = knees(clamped);
      let offset: number = 0;
      for (let i: number = 0; i < 3; ++i) {
        if (active.length === 0) break;
        const moved: IAutoMovieMotionHumanPosture = translate(raw, offset);
        // Both bearings inspect one posed skeleton. Reuse their parent frames
        // in its prepared demand, as ozz LocalToModelJob (744eb9d9) does.
        const place: IHumanPoseBones =
          active.length === 1
            ? active[0]!.bones
            : (pair ??= preparePoseBones(context.body, [
                "leftLowerLeg",
                "rightLowerLeg",
              ]));
        const bones: IAutoMovieResolvedBones = place(resolve(moved).pose);
        const clearances: number[] = active.flatMap(
          (contact: IContact): number[] => {
            const result: Measure | undefined = contact.sample(bones);
            return result === undefined ? [] : [result.clearance / contact.up];
          },
        );
        if (clearances.length === 0) break;
        const delta: number = Math.min(...clearances);
        if (Math.abs(delta) < HUMAN_FOOT_BEARING / 4) break;
        offset -= delta;
        if (Math.abs(offset) > context.body.measure.shankRadius) return [0];
      }
      const fade: number =
        approach === 0
          ? 1
          : ease((t - first + approach) / approach);
      const end: number =
        release === 0
          ? 1
          : 1 - ease((t - last) / release);
      return [offset * fade * end];
    },
    tolerance: { kind: "absolute", absolute: HUMAN_FOOT_BEARING / 4 },
    step: 1 / 60,
  });
  function posed(t: number): IAutoMovieMotionHumanPosture {
    return translate(knees(t), height(t)[0]!);
  }
  const bearingFrames: Partial<Record<AutoMovieHumanSide, IHumanPoseBones>> = {};
  const windows: IAutoMovieMotionHumanContactWindow[] = plan.contacts.flatMap(
    (
      window: IAutoMovieMotionHumanContactWindow,
      index: number,
    ): IAutoMovieMotionHumanContactWindow[] => {
      const contact: IContact | undefined = candidates[index];
      if (contact === undefined) return [window];
      return prepareHumanMaterialContactIntervals(
        contact.start,
        contact.end,
      )(
        (t: number): number => {
          const bones: IAutoMovieResolvedBones = contact.bones(
            resolve(posed(t)).pose,
          );
          const candidate: Measure | undefined = contact.sample(bones);
          return candidate === undefined
            ? 1
            : Math.abs(candidate.clearance) - HUMAN_FOOT_BEARING;
        },
      ).map(
        ({
          start,
          end,
        }: IHumanMaterialContactInterval): IAutoMovieMotionHumanContactWindow => {
          const kneeBone: AutoMovieHumanoidBone = `${contact.side}LowerLeg`;
          const ankleBone: AutoMovieHumanoidBone = `${contact.side}Foot`;
          const place: IHumanPoseBones = (bearingFrames[contact.side] ??=
            preparePoseBones(context.body, [kneeBone, ankleBone]));
          const posture: IAutoMovieMotionHumanPosture = posed((start + end) / 2);
          const bones: IAutoMovieResolvedBones = place(resolve(posture).pose);
          const bearing: Measure = contact.sample(bones)!;
          const knee: IAutoMovieVector3 =
            bones[AutoMovieEngineBoneIndex[kneeBone]]!.worldPosition;
          const ankle: IAutoMovieVector3 =
            bones[AutoMovieEngineBoneIndex[ankleBone]]!.worldPosition;
          const point: IAutoMovieVector3 = contact.world(bearing.point);
          const onShin: boolean =
            AutoMovieEngineVector3.dot(
              AutoMovieEngineVector3.subtract(point, knee),
              AutoMovieEngineVector3.normalize(
                AutoMovieEngineVector3.subtract(ankle, knee),
              ),
            ) > context.body.measure.shankRadius;
          const region: AutoMovieHumanoidRegion =
            contact.side === "left"
              ? onShin
                ? "shinLeft"
                : "kneeLeft"
              : onShin
                ? "shinRight"
                : "kneeRight";
          return {
            ...window,
            start: start / plan.end,
            end: end / plan.end,
            region,
            material: bearing,
          };
        },
      );
    },
  );
  const carrier: IHumanMaterialContactSite | undefined = contacts[0]?.site;
  const origin: IAutoMovieRigidTransform | undefined = carrier?.at(
    context.offset,
  ).frame;
  const carry = origin === undefined
    ? undefined
    : prepareCarryHumanPosture(origin);
  function prepareCorrected(
    read: IAutoMovieMotionHumanActionPlan.Read,
  ): IAutoMovieMotionHumanActionPlan.Read {
    return (t, projection, evaluation): IAutoMovieMotionHumanPosture => {
      const posture: IAutoMovieMotionHumanPosture = translate(
        read(t, projection, evaluation),
        height(t)[0]!,
      );
      return carrier === undefined || carry === undefined
        ? posture
        : carry(posture)(carrier.at(context.offset + t).frame);
    };
  }
  return {
    ...plan,
    contacts: windows,
    posture: prepareCorrected(plan.posture),
    ...(plan.preparePosture === undefined
      ? {}
      : {
          preparePosture: (channels: readonly AutoMovieMotionHumanChannel[]) =>
            prepareCorrected(plan.preparePosture!(channels)),
        }),
  };
}

/**
 * A fixed body and its articulated support snapshot at the action's start.
 */
type Context = Pick<
  IAutoMovieMotionHumanActionContext,
  "body" | "prop" | "offset"
>;

/**
 * A potential point of bearing measured on the knee/shin exterior.
 */
type Measure = NonNullable<IAutoMovieMotionHumanContactWindow["material"]>;

/**
 * Displayed channels needed by the actual knee and shin.
 */
const CHANNELS: readonly AutoMovieMotionHumanChannel[] = [
  "root",
  "trunk",
  "leftLeg",
  "rightLeg",
];

/**
 * One declared window, prepared to measure its displayed support.
 */
interface IContact {
  /**
   * The admitted support's frame.
   */
  window: IAutoMovieMotionHumanContactWindow;
  /**
   * The side bearing.
   */
  side: AutoMovieHumanSide;
  /**
   * Window bounds on the action clock.
   */
  start: number;
  end: number;
  /** Place this shin on the caller's resolved pose. */
  bones: IHumanPoseBones;
  /** Read the displayed clearance in the prepared support frame. */
  sample(bones: IAutoMovieResolvedBones): Measure | undefined;
  /**
   * Return the copied point in world metres.
   */
  world(point: IAutoMovieVector3): IAutoMovieVector3;
  /**
   * World-Y normal component used by the pelvis correction.
   */
  up: number;
  /**
   * Optional moving finite support.
   */
  site?: IHumanMaterialContactSite;
}

/**
 * Translate the pelvis vertically without reauthoring any world IK targets.
 */
function translate(
  posture: IAutoMovieMotionHumanPosture,
  offset: number,
): IAutoMovieMotionHumanPosture {
  return offset === 0
    ? posture
    : { ...posture, root: { ...posture.root, y: posture.root.y + offset } };
}
