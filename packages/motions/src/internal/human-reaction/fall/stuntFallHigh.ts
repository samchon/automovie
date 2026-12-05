import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineGravity,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanPropReader,
  IAutoMovieMotionHumanStuntFall,
  IAutoMovieMotionHumanStuntFallHigh,
  IAutoMovieResolvedBones,
  IAutoMovieVector3,
} from "@automovie/interface";
import { LIE_DOWN_POSES } from "../../floor-support/recovery/LIE_DOWN_POSES";
import { prepareStandPosture } from "../../locomotion/prepareStandPosture";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import {
  HUMAN_MATERIAL_CONTACT_NORMAL,
} from "../../material-contact/geometry/HUMAN_MATERIAL_CONTACT_NORMAL";
import type {
  IHumanMaterialContactSite,
} from "../../material-contact/geometry/IHumanMaterialContactSite";
import { humanFrameForward } from "../../floor-support/crawl/humanFrameForward";
import {
  prepareHumanMaterialContact,
} from "../../material-contact/site/prepareHumanMaterialContact";
import {
  prepareHumanMaterialContactArrival,
} from "../../material-contact/timing/prepareHumanMaterialContactArrival";
import {
  prepareHumanMaterialContactPosture,
} from "../../material-contact/posture/prepareHumanMaterialContactPosture";
import {
  prepareHumanMaterialContactStill,
} from "../../material-contact/site/prepareHumanMaterialContactStill";
import {
  prepareHumanSampledTrajectory,
} from "../../posture-curves/sampling/prepareHumanSampledTrajectory";
import { preparePoseBones } from "../../body-kinematics/preparePoseBones";
import { prepareStuntFallOffset } from "./stunt-fall-pose/prepareStuntFallOffset";
import { placeStuntFallAt } from "./stunt-fall-pose/placeStuntFallAt";
import { prepareStuntFallBlend } from "./stunt-fall-pose/prepareStuntFallBlend";
import { prepareStuntFallBlendAt } from "./stunt-fall-pose/prepareStuntFallBlendAt";

/**
 * Fall from a ledge: the hips leave with the take-off's velocity and follow the
 * drag-free projectile while the body turns from standing to lying on its back,
 * reaching the flat by the first contact. A named pad's top takes that contact
 * and yields `YIELD` under it; without a pad the body lands on the ground in a
 * collapse. A descender instead holds the body upright and caps its descent at
 * the authored speed, landing standing.
 * Parameter context: The action's context, standing on the ledge.
 * Parameter p: The high fall.
 * Returns: The fall, ending lying on the pad or ground, or standing after a
 * descender.
 * If the pad has no top, or the flight's first contact
 * misses the pad's top.
 */
export function stuntFallHigh(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanStuntFall.IParams>,
  p: IAutoMovieMotionHumanStuntFallHigh,
): IAutoMovieMotionHumanActionPlan {
  const body: IAutoMovieMotionHumanBody = context.body;
  const g: number = AutoMovieEngineGravity.STANDARD;
  const yaw: number = context.entry.posture.yaw;
  const forward: IAutoMovieVector3 = humanFrameForward(yaw);
  const entry: IAutoMovieResolvedBones = preparePoseBones(body)(
    context.entry.pose,
  );
  const hips0: IAutoMovieVector3 =
    entry[AutoMovieEngineBoneIndex.hips]!.worldPosition;
  const exit: IAutoMovieMotionHumanStuntFall.Exit = p.exit ?? "step";
  const v0: IAutoMovieVector3 =
    exit === "tip"
      ? AutoMovieEngineVector3.scale(forward, -TIP)
      : AutoMovieEngineVector3.scale(forward, exit === "thrown" ? THROW : STEP);

  // The landing: a pad's top or the ground, and the hips' height on it.
  const top: string = p.top ?? "surface";
  const reader: IAutoMovieMotionHumanPropReader | undefined =
    p.pad === undefined ? undefined : context.prop(p.pad);
  const pad: IHumanMaterialContactSite | undefined =
    reader === undefined
      ? undefined
      : prepareHumanMaterialContact(reader, top)(context.offset);
  if (p.pad !== undefined && pad === undefined)
    throw refusal("top", top, `${p.pad} has no dimensioned top ${top}`);
  if (
    pad !== undefined &&
    AutoMovieEngineQuaternion.rotateVectorY(
      pad.at(context.offset).frame.rotation,
      HUMAN_MATERIAL_CONTACT_NORMAL,
    ) <
      1 - 1e-12
  )
    throw refusal("top", top, "the stunt pad needs a level receiving face");
  const base: number = pad?.at(context.offset).frame.position.y ?? 0;
  const descend: boolean = p.descender !== undefined;
  const target: number = base + (descend ? body.measure.hipHeight : FLAT);
  const drop: number = hips0.y - target;
  if (drop <= 0)
    throw refusal(
      "pad",
      p.pad ?? "ground",
      "the landing is not below the ledge",
    );

  // Free fall, or a descent capped at the descender's speed.
  const cap: number = p.descender ?? Infinity;
  const free: number = Math.min(drop, (cap * cap) / (2 * g));
  const nominal: number = Math.sqrt((2 * free) / g) + (drop - free) / cap;
  const capTime: number = cap / g;
  // The hips' height where the free fall reaches the cap.
  const capHeight: number = hips0.y - (cap * cap) / (2 * g);
  function heightAt(t: number): number {
    return t <= capTime
      ? hips0.y - 0.5 * g * t * t
      : capHeight - cap * (t - capTime);
  }
  function hipsAt(t: number): IAutoMovieVector3 {
    return {
      ...AutoMovieEngineVector3.add(hips0, AutoMovieEngineVector3.scale(v0, t)),
      y: heightAt(t),
    };
  }
  const lying: IAutoMovieMotionHumanPosture = {
    root: { x: 0, y: 0, z: 0 },
    yaw,
    pitch: LIE_DOWN_POSES.supine.pitch,
    roll: LIE_DOWN_POSES.supine.roll,
    joints: LIE_DOWN_POSES.supine.joints,
    limbs: {},
  };
  const offsetOf: ReturnType<typeof prepareStuntFallOffset> =
    prepareStuntFallOffset(body);
  const flatOffset: IAutoMovieVector3 = offsetOf(lying);
  const upright: IAutoMovieMotionHumanPosture = {
    ...context.entry.posture,
    limbs: {},
  };
  const uprightOffset: IAutoMovieVector3 = offsetOf(upright);

  const minimumJerk: ReturnType<
    typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
  > = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const flightBlend:
    | ReturnType<typeof prepareStuntFallBlendAt>
    | undefined = descend
      ? undefined
      : prepareStuntFallBlendAt(upright, lying, uprightOffset, flatOffset);
  function flying(t: number): IAutoMovieMotionHumanPosture {
    const hips: IAutoMovieVector3 = hipsAt(t);
    return flightBlend === undefined
      ? placeStuntFallAt(upright, hips, uprightOffset)
      : flightBlend(hips, minimumJerk.share(t / nominal));
  }
  const exterior:
    | ReturnType<typeof prepareHumanMaterialContactPosture>
    | undefined = pad === undefined
      ? undefined
      : prepareHumanMaterialContactPosture(body, pad);
  // A pad proven at rest through the settle is read once.
  const landing: IHumanMaterialContactSite | undefined =
    pad === undefined
      ? undefined
      : prepareHumanMaterialContactStill(reader!, pad)(
          context.offset,
          context.offset + nominal + SETTLE,
        );
  function observation(
    shape: IAutoMovieMotionHumanPosture,
    t: number,
  ): IAutoMovieMotionHumanContactWindow.IMaterial | undefined {
    return landing === undefined
      ? undefined
      : exterior!(shape, landing.at(context.offset + t).frame);
  }
  const arrival: ReturnType<
    ReturnType<typeof prepareHumanMaterialContactArrival>
  > =
    pad === undefined
      ? undefined
      : prepareHumanMaterialContactArrival(nominal + SETTLE)(
          (
            t: number,
          ): IAutoMovieMotionHumanContactWindow.IMaterial | undefined =>
            observation(flying(t), t),
        );
  if (pad !== undefined && arrival === undefined)
    throw refusal("pad", p.pad, "the fall's exterior misses the pad's top");
  const flight: number = arrival?.time ?? nominal;
  const end: number = flight + SETTLE;
  const touch: IAutoMovieVector3 = hipsAt(flight);
  const contacted: IAutoMovieMotionHumanPosture = flying(flight);
  const endpoint: IAutoMovieMotionHumanPosture = descend
    ? { ...prepareStandPosture(body)({ ...touch, y: base }, yaw), limbs: {} }
    : placeStuntFallAt(lying, touch, flatOffset);
  // The settle's blend from the contact to the endpoint, by the eased ratio.
  const settled: ReturnType<typeof prepareStuntFallBlend> =
    prepareStuntFallBlend(contacted, endpoint);
  const fit: ((t: number) => number[]) | undefined =
    pad === undefined
      ? undefined
      : prepareHumanSampledTrajectory({
          start: 0,
          end: SETTLE,
          sample: (t: number): readonly number[] => {
            const raw: IAutoMovieMotionHumanPosture = settled(
              minimumJerk.share(t / SETTLE),
            );
            const fit:
              | IAutoMovieMotionHumanContactWindow.IMaterial
              | undefined = observation(raw, flight + t);
            if (fit === undefined)
              throw refusal(
                "pad",
                p.pad,
                "the body leaves the pad while settling",
              );
            return [fit.clearance];
          },
          tolerance: { kind: "absolute", absolute: 0.0005 },
          step: 1 / 120,
        });
  const posture: IAutoMovieMotionHumanActionPlan["posture"] = (
    t: number,
  ): IAutoMovieMotionHumanPosture => {
    const clamped: number = Math.max(0, Math.min(end, t));
    if (clamped <= flight) return flying(clamped);
    const settling: number = clamped - flight;
    const ratio: number = minimumJerk.share(settling / SETTLE);
    const shown: IAutoMovieMotionHumanPosture = settled(ratio);
    if (fit === undefined) return shown;
    const sink: number = descend ? 0 : YIELD * Math.sin(Math.PI * ratio);
    shown.root.y -= fit(settling)[0]! + sink;
    return shown;
  };
  const lands: IAutoMovieMotionHumanContactWindow["support"] = pad?.support ?? {
    kind: "ground",
  };
  return {
    end,
    events: [
      { name: "takeoff", time: 0 },
      { name: "touchdown", time: flight },
    ],
    contacts: descend
      ? [
          {
            part: "leftFoot",
            kind: "bear",
            support: lands,
            start: flight / end,
            end: 1,
          },
          {
            part: "rightFoot",
            kind: "bear",
            support: lands,
            start: flight / end,
            end: 1,
          },
        ]
      : [
          {
            part: "back",
            kind: "lie",
            support: lands,
            ...(arrival === undefined ? {} : { material: arrival.material }),
            start: flight / end,
            end: 1,
          },
        ],
    base: { kind: descend ? "standing" : "lying" },
    posture,
    yields: [],
  };
}

/**
 * Take-off speed along the heading for a step, metres per second (provisional).
 */
const STEP: number = 0.8;

/**
 * Take-off speed against the heading for a tip, metres per second
 * (provisional).
 */
const TIP: number = 0.6;

/**
 * Take-off speed along the heading for a throw, metres per second
 * (provisional).
 */
const THROW: number = 2.4;

/**
 * The hips' height above a surface the body lies flat on, metres (provisional:
 * the trunk's half depth).
 */
const FLAT: number = 0.12;

/**
 * How far a pad yields under the landing, metres (provisional: a stunt airbag's
 * give).
 */
const YIELD: number = 0.15;

/**
 * Seconds the landing takes to settle (provisional).
 */
const SETTLE: number = 0.4;

/**
 * The high fall's refusal.
 */
function refusal(
  axis: string,
  value: unknown,
  reason: string,
): AutoMovieMotionHumanRefusal {
  return new AutoMovieMotionHumanRefusal({
    kind: "reach",
    axis,
    value,
    reason,
    fix: "stage the pad under the fall's path or change the take-off",
  });
}
