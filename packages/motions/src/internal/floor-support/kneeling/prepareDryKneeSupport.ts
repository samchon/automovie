import {
  AutoMovieCoreBoneIndex,
  AutoMovieCoreMath,
  AutoMovieCoreMotionSampling,
  AutoMovieCoreQuaternion,
  AutoMovieCoreVector3,
} from "@automovie/core";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  AutoMovieHumanoidRegion,
  AutoMovieMotionHumanChannel,
  IAutoMovieMotionError,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieResolvedBones,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { readPreparedHumanPlan } from "../../action-preparation/readPreparedHumanPlan";
import type { IHumanPoseBones } from "../../body-kinematics/IHumanPoseBones";
import { prepareAssembleHumanPosture } from "../../body-kinematics/prepareAssembleHumanPosture";
import { prepareCarryHumanPosture } from "../../body-kinematics/prepareCarryHumanPosture";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareResolveHumanPosture } from "../../body-kinematics/prepareResolveHumanPosture";
import { readSupportObservation } from "../../carrier-support/readSupportObservation";
import { HUMAN_FOOT_BEARING } from "../../foot-support/HUMAN_FOOT_BEARING";
import { readHumanPropBinding } from "../../human-performance-reading/readHumanPropBinding";
import { refuseHumanMotion } from "../../human-refusal-diagnostics/refuseHumanMotion";
import { toHumanMotionError } from "../../human-refusal-diagnostics/toHumanMotionError";
import { HUMAN_MATERIAL_CONTACT_NORMAL } from "../../material-contact/geometry/HUMAN_MATERIAL_CONTACT_NORMAL";
import type { IHumanMaterialContactFace } from "../../material-contact/geometry/IHumanMaterialContactFace";
import type { IHumanMaterialContactSite } from "../../material-contact/geometry/IHumanMaterialContactSite";
import { prepareHumanMaterialContactBody } from "../../material-contact/geometry/prepareHumanMaterialContactBody";
import { prepareHumanMaterialContactFloorBones } from "../../material-contact/geometry/prepareHumanMaterialContactFloorBones";
import { prepareHumanMaterialContactWorld } from "../../material-contact/geometry/prepareHumanMaterialContactWorld";
import type { IHumanPreparedMaterialContactSite } from "../../material-contact/site/IHumanPreparedMaterialContactSite";
import {
  prepareHumanMaterialContact,
} from "../../material-contact/site/prepareHumanMaterialContact";
import type { IHumanMaterialContactInterval } from "../../material-contact/timing/IHumanMaterialContactInterval";
import { withContactWarnings } from "../../partner-contact/withContactWarnings";
import { inspectHumanContactIntervals } from "../../prepared-motion-travel/inspectHumanContactIntervals";
import { prepareStrikingTrunkBones } from "../../striking-body/prepareStrikingTrunkBones";
import { prepareDirectLegIk } from "../../support-contacts/prepareDirectLegIk";
import { CHANNELS } from "./prepare-dry-knee-support/CHANNELS";
import type { Context } from "./prepare-dry-knee-support/Context";
import type { IContact } from "./prepare-dry-knee-support/IContact";
import type { Measure } from "./prepare-dry-knee-support/Measure";
import { translate } from "./prepare-dry-knee-support/translate";
import { prepareKneeOffsetCurve } from "./prepareKneeOffsetCurve";

/**
 * Measure the held knee/shin exterior at the nominal landing, stance and
 * release of a kneel or crawl. Prepare a small pelvis correction where an
 * actual surface receives it, leaving toe and hand IK goals on their existing
 * targets. The selected surface follows its material frame.
 */
export function prepareDryKneeSupport(
  context: Context,
  plan: IAutoMovieMotionHumanActionPlan,
  still?: { start: number; end: number },
): IAutoMovieResult<IAutoMovieMotionHumanActionPlan, IAutoMovieMotionError, null> {
  const warnings: IAutoMovieMotionError[] = [];
  const errors: IAutoMovieMotionError[] = [];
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
      const bound: ReturnType<typeof readHumanPropBinding> = readHumanPropBinding(context, support.subject, start);
      if (!bound.success) {
        errors.push(...bound.errors);
        return undefined;
      }
      const site: IHumanPreparedMaterialContactSite | undefined =
        prepareHumanMaterialContact(
          bound.value,
          support.point,
        )(context.offset);
      if (site === undefined) return undefined;
      const opened: ReturnType<typeof site.opening> = site.opening();
      warnings.push(...(opened.warnings ?? []));
      if (!opened.success) {
        errors.push(...opened.errors);
        return undefined;
      }
      const face: IHumanMaterialContactFace = opened.value;
      const up: number = AutoMovieCoreQuaternion.rotateVectorY(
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
      warnings.push(...(sample.warnings ?? []));
      if (!sample.success) {
        errors.push(...sample.errors);
        return undefined;
      }
      return {
        window,
        side,
        start,
        end,
        up,
        site,
        origin: face.frame,
        bones: preparePoseBones(context.body, names),
        sample: (bones: IAutoMovieResolvedBones): Measure | undefined =>
          sample.value(bones, face.frame),
        world: prepareHumanMaterialContactWorld(face),
      };
    },
  );
  const notices: Pick<ReturnType<typeof prepareDryKneeSupport>, "warnings"> =
    warnings.length === 0 ? {} : { warnings };
  if (errors.length !== 0)
    return { success: false, value: null, errors, ...notices };
  return withContactWarnings(
    correctKnees(context, plan, candidates, still),
    notices,
  );
}

/** Reuse admitted faces when the source plan binds its final posture. */
function correctKnees(
  context: Context,
  plan: IAutoMovieMotionHumanActionPlan,
  candidates: readonly (IContact | undefined)[],
  still: { start: number; end: number } | undefined,
): ReturnType<typeof prepareDryKneeSupport> {
  const contacts: IContact[] = candidates.filter(
    (contact: IContact | undefined): contact is IContact =>
      contact !== undefined,
  );
  if (contacts.length === 0) return { success: true, value: plan };

  const first: number = Math.min(
    ...contacts.map((contact: IContact): number => contact.start),
  );
  const last: number = Math.max(
    ...contacts.map((contact: IContact): number => contact.end),
  );
  const approach: number = Math.min(0.1, first);
  const release: number = Math.min(0.1, plan.end - last);
  const knees: IAutoMovieMotionHumanActionPlan.Read =
    plan.preparePosture?.(CHANNELS) ?? plan.posture;
  const trunkBones = prepareStrikingTrunkBones(context.body, [
    "hips",
    "leftUpperLeg",
    "leftLowerLeg",
    "rightUpperLeg",
    "rightLowerLeg",
  ]);
  const directLeg = prepareDirectLegIk(context.body);
  const assemble = prepareAssembleHumanPosture(context.body);
  let resolve: ReturnType<typeof prepareResolveHumanPosture> | undefined;
  function resolveLegsPose(posture: IAutoMovieMotionHumanPosture) {
    const limbs = posture.limbs;
    if (limbs.leftLeg === undefined && limbs.rightLeg === undefined)
      return assemble(posture).pose;
    const bones = trunkBones({ ...posture, limbs: {} });
    const joints: IAutoMovieMotionHumanPosture["joints"] = {
      ...posture.joints,
    };
    let fallback: boolean = false;
    const remaining: IAutoMovieMotionHumanPosture["limbs"] = {};
    for (const side of ["left", "right"] as const) {
      const key = side === "left" ? "leftLeg" : "rightLeg";
      const goal = limbs[key];
      if (goal === undefined) continue;
      if (
        goal.rotation === undefined ||
        goal.bend === undefined ||
        !directLeg(side, bones, goal.point, goal.rotation, goal.bend, joints)
      ) {
        remaining[key] = goal;
        fallback = true;
      }
    }
    if (!fallback) return assemble({ ...posture, joints, limbs: {} }).pose;
    return (resolve ??= prepareResolveHumanPosture(context.body, [
      "leftLowerLeg",
      "leftFoot",
      "rightLowerLeg",
      "rightFoot",
    ]))({ ...posture, joints, limbs: remaining }).pose;
  }
  /** Keep only the active bearing leg goal(s) so unused limbs never run IK. */
  function activeLegsOnly(
    posture: IAutoMovieMotionHumanPosture,
    sides: readonly IContact[],
  ): IAutoMovieMotionHumanPosture {
    let wantLeft: boolean = false;
    let wantRight: boolean = false;
    for (let i: number = 0; i < sides.length; ++i) {
      if (sides[i]!.side === "left") wantLeft = true;
      else wantRight = true;
    }
    const limbs: IAutoMovieMotionHumanPosture["limbs"] = {};
    if (wantLeft && posture.limbs.leftLeg !== undefined)
      limbs.leftLeg = posture.limbs.leftLeg;
    if (wantRight && posture.limbs.rightLeg !== undefined)
      limbs.rightLeg = posture.limbs.rightLeg;
    return { ...posture, limbs };
  }
  function sideLegOnly(
    posture: IAutoMovieMotionHumanPosture,
    side: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanPosture {
    const leg = posture.limbs[`${side}Leg`];
    return {
      ...posture,
      limbs: leg === undefined ? {} : { [`${side}Leg`]: leg },
    };
  }
  // Windows that overlap in time inspect one posed skeleton for both shins.
  // Bind that demand once here, only when such an overlap exists, and reuse
  // its parent frames as ozz LocalToModelJob (744eb9d9) does.
  const overlapping: boolean = contacts.some(
    (contact: IContact, index: number): boolean =>
      contacts
        .slice(index + 1)
        .some(
          (other: IContact): boolean =>
            other.side !== contact.side &&
            other.start <= contact.end && contact.start <= other.end,
        ),
  );
  const pair: IHumanPoseBones | undefined = overlapping
    ? preparePoseBones(context.body, ["leftLowerLeg", "rightLowerLeg"])
    : undefined;
  // The classifier reads only each bearing side's knee and ankle (#4680).
  const bearingFrames: ReadonlyMap<AutoMovieHumanSide, IHumanPoseBones> =
    new Map(
      [...new Set(contacts.map((contact: IContact) => contact.side))].map(
        (side: AutoMovieHumanSide): [AutoMovieHumanSide, IHumanPoseBones] => [
          side,
          preparePoseBones(context.body, [`${side}LowerLeg`, `${side}Foot`]),
        ],
      ),
    );
  const ease = AutoMovieCoreMotionSampling.prepareMinimumJerk().share;
  const failures: IAutoMovieMotionError[] = [];
  const warnings: IAutoMovieMotionError[] = [];
  const measured = new Map<number, number>();
  function settle(clamped: number, active: readonly IContact[]): number {
    if (failures.length > 0) return 0;
    const cached: number | undefined = measured.get(clamped);
    if (cached !== undefined) return cached;
    const raw: IAutoMovieMotionHumanPosture = activeLegsOnly(
      knees(clamped),
      active,
    );
    let offset: number = 0;
    const radius: number = context.body.measure.shankRadius;
    let low: number = -radius;
    let high: number = radius;
    // Use the contact normal for the first proposal, then maintain a
    // bracket as the fixed ankle changes the actual shin displacement.
    for (;;) {
      const moved: IAutoMovieMotionHumanPosture = translate(raw, offset);
      const place: IHumanPoseBones =
        active.length === 1 || pair === undefined ? active[0]!.bones : pair;
      const bones: IAutoMovieResolvedBones = place(resolveLegsPose(moved));
      const clearances: number[] = active.flatMap(
        (contact: IContact): number[] => {
          const result: Measure | undefined = contact.sample(bones);
          return result === undefined ? [] : [result.clearance / contact.up];
        },
      );
      if (clearances.length === 0) break;
      const delta: number = Math.min(...clearances);
      if (Math.abs(delta) < HUMAN_FOOT_BEARING / 4) break;
      if (delta < 0) low = offset;
      else high = offset;
      const proposal: number = offset - delta;
      const next: number = proposal > low && proposal < high &&
        (offset === 0 || Math.abs(proposal - offset) >= (high - low) / 8)
        ? proposal
        : (low + high) / 2;
      if (!(low < next &&
        next < high) || high - low <= Number.EPSILON * radius) {
        failures.push(...refuseHumanMotion({
          kind: "reach", axis: "knees", value: { offset, delta, radius },
          reason: "the shin surface cannot settle within the pelvis correction range",
          fix: "bring the knee support closer to the planted foot",
        }, context.offset + clamped, raw.root).errors);
        return 0;
      }
      offset = next;
    }
    measured.set(clamped, offset);
    return offset;
  }
  function sampleOffset(t: number): number {
    const active: IContact[] = contacts.filter(
      (contact: IContact): boolean => contact.start <= t && t <= contact.end,
    );
    if (active.length > 0) return settle(t, active);
    // A gap has no bearing constraint. Carry each adjacent correction
    // through its release or approach instead of dropping it at the edge.
    let before: number = -Infinity;
    let after: number = Infinity;
    for (const contact of contacts) {
      if (contact.end < t) before = Math.max(before, contact.end);
      if (contact.start > t) after = Math.min(after, contact.start);
    }
    const duration: number = Math.min(0.1, after - before);
    const fall: number = after === Infinity ? release : duration;
    const rise: number = before === -Infinity ? approach : duration;
    return (t - before < fall ? sampleOffset(before) * (1 - ease((t - before) / fall)) : 0) +
      (after - t < rise ? sampleOffset(after) * (1 - ease((after - t) / rise)) : 0);
  }
  // The source action and contact changes set the knots independently of frame rate.
  const startSpan: number = first - approach;
  const endSpan: number = last + release;
  const markSet: Set<number> = new Set([startSpan, endSpan]);
  for (const contact of contacts) {
    if (contact.start >= startSpan && contact.start <= endSpan)
      markSet.add(contact.start);
    if (contact.end >= startSpan && contact.end <= endSpan)
      markSet.add(contact.end);
  }
  const boundaries: number[] = [...markSet].sort((a, b) => a - b);
  for (let i: number = 1; i < boundaries.length; ++i) {
    const a: number = boundaries[i - 1]!;
    const b: number = boundaries[i]!;
    if (b - a <= 0.1 || contacts.some((c) => c.start < b && c.end > a))
      continue;
    markSet.add(a + 0.1);
    markSet.add(b - 0.1);
  }
  if (still !== undefined) {
    if (still.start > startSpan && still.start < endSpan)
      markSet.add(still.start);
    if (still.end > startSpan && still.end < endSpan) markSet.add(still.end);
  }
  for (const event of plan.events ?? [])
    if (event.time > startSpan && event.time < endSpan) markSet.add(event.time);
  const sortedMarks: number[] = [...markSet].sort((a, b) => a - b);
  const offsets = prepareKneeOffsetCurve(
    sortedMarks,
    sampleOffset,
    context.offset,
  );
  if (failures.length > 0)
    return { success: false, value: null, errors: failures };
  if (!offsets.success) return offsets;
  const { heightAt, knots } = offsets.value;
  function posedSide(
    t: number,
    side: AutoMovieHumanSide,
  ): IAutoMovieMotionHumanPosture {
    return translate(sideLegOnly(knees(t), side), heightAt(t));
  }
  // Only a proved constant pose and correction have zero relative travel.
  // A moving, opaque IK input retains sampled observations with a warning.
  function findKneeIntervals(
    start: number,
    end: number,
    gap: (t: number) => number,
  ): IHumanMaterialContactInterval[] {
    if (end <= start) return [];
    const cuts: number[] = [
      start,
      ...knots.filter((t: number): boolean => start < t && t < end),
      end,
    ];
    const spans: IHumanMaterialContactInterval[] = [];
    let sampled: boolean = false;
    for (let i: number = 1; i < cuts.length; ++i) {
      const a: number = cuts[i - 1]!;
      const b: number = cuts[i]!;
      const fixed: boolean = still !== undefined && still.start <= a && b <= still.end &&
        heightAt(a) === heightAt(b);
      let found: IHumanMaterialContactInterval[];
      if (fixed) {
        const result = inspectHumanContactIntervals(a, b, gap, () => 0, 1e-6);
        if (result.uncertain !== undefined) {
          failures.push(...refuseHumanMotion({
            kind: "reach", axis: "knees", value: result.uncertain,
            reason: "the held shin has no certified contact interval",
            fix: "provide a continuous knee support",
          }, context.offset + result.uncertain.start).errors);
          return [];
        }
        found = result.intervals;
      } else {
        sampled = true;
        found = sampleKneeIntervals(a, b, gap);
      }
      for (const span of found) {
        const tail = spans[spans.length - 1];
        if (tail !== undefined && tail.end === span.start)
          spans[spans.length - 1] = { start: tail.start, end: span.end };
        else spans.push(span);
      }
    }
    if (sampled)
      warnings.push(toHumanMotionError({
        kind: "reach", axis: "knees", value: { start, end },
        reason: "the moving shin contact was sampled without a post-IK travel bound",
        fix: "verify clearance between samples before relying on continuous support",
      }, context.offset + start, undefined, "warning"));
    return spans;
  }
  function sampleKneeIntervals(
    start: number,
    end: number,
    gap: (t: number) => number,
  ): IHumanMaterialContactInterval[] {
    if (end <= start) return [];
    const count: number = Math.max(4, Math.ceil((end - start) * 12));
    let low: number = start;
    let before: number = gap(low);
    let open: number | undefined = before <= 0 ? start : undefined;
    const found: IHumanMaterialContactInterval[] = [];
    for (let k: number = 1; k <= count; ++k) {
      const high: number = k === count
        ? end
        : start + ((end - start) * k) / count;
      const after: number = gap(high);
      const entering: boolean = after <= 0;
      if ((before <= 0) !== entering) {
        const at = AutoMovieCoreMath.bracketedCrossing({
          f: gap,
          low,
          high,
          known: { low: before, high: after },
          past: (clearance: number): boolean => (clearance <= 0) === entering,
          tolerance: 1e-6,
        });
        if (entering) open = at.high;
        else if (open !== undefined) {
          if (at.low > open) found.push({ start: open, end: at.low });
          open = undefined;
        }
      }
      low = high;
      before = after;
    }
    if (open !== undefined && end > open) found.push({ start: open, end });
    return found;
  }
  const windows: IAutoMovieMotionHumanContactWindow[] = plan.contacts.flatMap(
    (
      window: IAutoMovieMotionHumanContactWindow,
      index: number,
    ): IAutoMovieMotionHumanContactWindow[] => {
      const contact: IContact | undefined = candidates[index];
      if (contact === undefined) return [window];
      return findKneeIntervals(
        contact.start,
        contact.end,
        (t: number): number => {
          const bones: IAutoMovieResolvedBones = contact.bones(
            resolveLegsPose(posedSide(t, contact.side)),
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
          const place: IHumanPoseBones = bearingFrames.get(contact.side)!;
          const posture: IAutoMovieMotionHumanPosture = posedSide((start + end) / 2, contact.side);
          const bones: IAutoMovieResolvedBones = place(resolveLegsPose(posture));
          const bearing: Measure = contact.sample(bones)!;
          const knee: IAutoMovieVector3 =
            bones[AutoMovieCoreBoneIndex[kneeBone]]!.worldPosition;
          const ankle: IAutoMovieVector3 =
            bones[AutoMovieCoreBoneIndex[ankleBone]]!.worldPosition;
          const point: IAutoMovieVector3 = contact.world(bearing.point);
          const onShin: boolean =
            AutoMovieCoreVector3.dot(
              AutoMovieCoreVector3.subtract(point, knee),
              AutoMovieCoreVector3.normalize(
                AutoMovieCoreVector3.subtract(ankle, knee),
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
  if (failures.length > 0)
    return { success: false, value: null, errors: failures, warnings };
  const carrier: IHumanMaterialContactSite | undefined = contacts[0]?.site;
  const origin: IAutoMovieRigidTransform | undefined = contacts[0]?.origin;
  const carry: ReturnType<typeof prepareCarryHumanPosture> | undefined = origin === undefined
    ? undefined
    : prepareCarryHumanPosture(origin);
  function prepareCorrected(
    read: IAutoMovieMotionHumanActionPlan.Read,
  ): IAutoMovieMotionHumanActionPlan.Read {
    return (t, projection, evaluation): IAutoMovieMotionHumanPosture => {
      const posture: IAutoMovieMotionHumanPosture = translate(
        read(t, projection, evaluation),
        heightAt(t),
      );
      if (carrier === undefined || carry === undefined) return posture;
      const frame: IAutoMovieRigidTransform | undefined = t === 0 ? origin :
        readSupportObservation(context, carrier.at(context.offset + t))?.frame;
      return frame === undefined ? posture : carry(posture)(frame);
    };
  }
  const value: IAutoMovieMotionHumanActionPlan = {
    ...plan,
    contacts: windows,
    ...(plan.prepare === undefined ? {} : {
      prepare: (): ReturnType<typeof readPreparedHumanPlan> => {
        const settled: ReturnType<typeof readPreparedHumanPlan> = readPreparedHumanPlan(plan);
        return settled.success
          ? withContactWarnings(correctKnees(context, settled.value, candidates, still), settled)
          : settled;
      },
    }),
    posture: prepareCorrected(plan.posture),
    ...(plan.preparePosture === undefined
      ? {}
      : {
          preparePosture: (channels: readonly AutoMovieMotionHumanChannel[]) =>
            prepareCorrected(plan.preparePosture!(channels)),
        }),
  };
  return {
    success: true,
    value,
    ...(warnings.length === 0 ? {} : { warnings }),
  };
}
