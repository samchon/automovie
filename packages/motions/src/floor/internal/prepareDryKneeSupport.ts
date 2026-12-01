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

import { carryHumanPosture } from "../../posture/internal/carryHumanPosture";
import { poseBones } from "../../posture/internal/poseBones";
import { prepareHumanSampledTrajectory } from "../../posture/internal/prepareHumanSampledTrajectory";
import { resolveHumanPosture } from "../../posture/internal/resolveHumanPosture";
import { HUMAN_FOOT_BEARING } from "../../posture/internal/HUMAN_FOOT_BEARING";
import type { IHumanMaterialContactFace } from "../../posture/internal/IHumanMaterialContactFace";
import type { IHumanMaterialContactSite } from "../../posture/internal/IHumanMaterialContactSite";
import { HUMAN_MATERIAL_CONTACT_NORMAL } from "../../posture/internal/HUMAN_MATERIAL_CONTACT_NORMAL";
import { humanMaterialContactPrepare } from "../../posture/internal/humanMaterialContactPrepare";
import { humanMaterialContactWorld } from "../../posture/internal/humanMaterialContactWorld";
import { humanMaterialContactPreparePosture } from "../../posture/internal/humanMaterialContactPreparePosture";
import { humanMaterialContactPrepareFloor } from "../../posture/internal/humanMaterialContactPrepareFloor";
import type { IHumanMaterialContactInterval } from "../../posture/internal/IHumanMaterialContactInterval";
import { humanMaterialContactIntervals } from "../../posture/internal/humanMaterialContactIntervals";

/*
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
      const start: number = window.from * plan.duration;
      const end: number = window.to * plan.duration;
      const support: IAutoMovieMotionHumanContactWindow.ISupport =
        window.support;
      if (support.kind === "ground") {
        const height: number = support.height ?? 0;
        const sample: ReturnType<typeof humanMaterialContactPrepareFloor> =
          humanMaterialContactPrepareFloor(context.body, names);
        return {
          window,
          side,
          start,
          end,
          up: 1,
          sample: (
            posture: IAutoMovieMotionHumanPosture,
          ): Measure | undefined => sample(posture, height),
          world: (point: IAutoMovieVector3): IAutoMovieVector3 => ({
            ...point,
            y: height,
          }),
        };
      }
      if (support.kind !== "prop" || support.point === undefined)
        return undefined;
      const site: IHumanMaterialContactSite | undefined =
        humanMaterialContactPrepare(
          context.prop(support.subject),
          support.point,
          context.start,
        );
      if (site === undefined) return undefined;
      const face: IHumanMaterialContactFace = site.at(context.start);
      const up: number = AutoMovieEngineQuaternion.rotateVectorY(
        face.frame.rotation,
        HUMAN_MATERIAL_CONTACT_NORMAL,
      );
      if (up <= 0) return undefined;
      const sample: ReturnType<typeof humanMaterialContactPreparePosture> =
        humanMaterialContactPreparePosture(context.body, names);
      return {
        window,
        side,
        start,
        end,
        up,
        site,
        sample: (
          posture: IAutoMovieMotionHumanPosture,
        ): Measure | undefined => sample(posture, face),
        world: (point: IAutoMovieVector3): IAutoMovieVector3 =>
          humanMaterialContactWorld(face, point),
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
  const release: number = Math.min(0.1, plan.duration - last);
  const height: (t: number) => number[] = prepareHumanSampledTrajectory({
    from: first - approach,
    to: last + release,
    marks: contacts.flatMap((contact: IContact): number[] => [
      contact.start,
      contact.end,
    ]),
    sample: (t: number): readonly number[] => {
      const clamped: number = Math.min(last, Math.max(first, t));
      const active: IContact[] = contacts.filter(
        (contact: IContact): boolean =>
          contact.start <= clamped && clamped <= contact.end,
      );
      const raw: IAutoMovieMotionHumanPosture = plan.posture(
        clamped,
        CHANNELS,
      );
      let offset: number = 0;
      for (let i: number = 0; i < 3; ++i) {
        const moved: IAutoMovieMotionHumanPosture = translate(raw, offset);
        const clearances: number[] = active.flatMap(
          (contact: IContact): number[] => {
            const result: Measure | undefined = contact.sample(moved);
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
          : AutoMovieEngineMotionSampling.minimumJerkShare(
              (t - first + approach) / approach,
            );
      const end: number =
        release === 0
          ? 1
          : 1 -
            AutoMovieEngineMotionSampling.minimumJerkShare(
              (t - last) / release,
            );
      return [offset * fade * end];
    },
    tolerance: { kind: "absolute", absolute: HUMAN_FOOT_BEARING / 4 },
    step: 1 / 60,
  });
  function posed(t: number): IAutoMovieMotionHumanPosture {
    return translate(plan.posture(t, CHANNELS), height(t)[0]!);
  }
  const windows: IAutoMovieMotionHumanContactWindow[] = plan.contacts.flatMap(
    (
      window: IAutoMovieMotionHumanContactWindow,
      index: number,
    ): IAutoMovieMotionHumanContactWindow[] => {
      const contact: IContact | undefined = candidates[index];
      if (contact === undefined) return [window];
      return humanMaterialContactIntervals(
        contact.start,
        contact.end,
        (t: number): number => {
          const candidate: Measure | undefined = contact.sample(posed(t));
          return candidate === undefined
            ? 1
            : Math.abs(candidate.clearance) - HUMAN_FOOT_BEARING;
        },
      ).map(
        ({
          from,
          to,
        }: IHumanMaterialContactInterval): IAutoMovieMotionHumanContactWindow => {
          const posture: IAutoMovieMotionHumanPosture = posed((from + to) / 2);
          const bearing: Measure = contact.sample(posture)!;
          const bones: IAutoMovieResolvedBones = poseBones(
            context.body,
            resolveHumanPosture(context.body, posture).pose,
          );
          const knee: IAutoMovieVector3 =
            bones[AutoMovieEngineBoneIndex[`${contact.side}LowerLeg`]]!
              .worldPosition;
          const ankle: IAutoMovieVector3 =
            bones[AutoMovieEngineBoneIndex[`${contact.side}Foot`]]!
              .worldPosition;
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
            from: from / plan.duration,
            to: to / plan.duration,
            region,
            material: bearing,
          };
        },
      );
    },
  );
  const carrier: IHumanMaterialContactSite | undefined = contacts[0]?.site;
  const origin: IAutoMovieRigidTransform | undefined = carrier?.at(
    context.start,
  ).frame;
  return {
    ...plan,
    contacts: windows,
    posture: (
      ...args: Parameters<IAutoMovieMotionHumanActionPlan["posture"]>
    ): IAutoMovieMotionHumanPosture => {
      const t: number = args[0];
      const posture: IAutoMovieMotionHumanPosture = translate(
        plan.posture(...args),
        height(t)[0]!,
      );
      return carrier === undefined || origin === undefined
        ? posture
        : carryHumanPosture(
            posture,
            origin,
            carrier.at(context.start + t).frame,
          );
    },
  };
}

/*
 * A fixed body and its articulated support snapshot at the action's start.
 */
type Context = Pick<
  IAutoMovieMotionHumanActionContext,
  "body" | "prop" | "start"
>;

/*
 * A potential point of bearing measured on the knee/shin exterior.
 */
type Measure = NonNullable<IAutoMovieMotionHumanContactWindow["material"]>;

/*
 * Displayed channels needed by the actual knee and shin.
 */
const CHANNELS: readonly AutoMovieMotionHumanChannel[] = [
  "root",
  "trunk",
  "leftLeg",
  "rightLeg",
];

/*
 * One declared window, prepared to measure its displayed support.
 */
interface IContact {
  /*
   * The admitted support's frame.
   */
  window: IAutoMovieMotionHumanContactWindow;
  /*
   * The side bearing.
   */
  side: AutoMovieHumanSide;
  /*
   * Window bounds on the action clock.
   */
  start: number;
  end: number;
  /*
   * Read the displayed clearance in the prepared support frame.
   */
  sample(posture: IAutoMovieMotionHumanPosture): Measure | undefined;
  /*
   * Return the copied point in world metres.
   */
  world(point: IAutoMovieVector3): IAutoMovieVector3;
  /*
   * World-Y normal component used by the pelvis correction.
   */
  up: number;
  /*
   * Optional moving finite support.
   */
  site?: IHumanMaterialContactSite;
}

/*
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
