import {
  AutoMovieEngineBoneIndex,
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieAffordance,
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanActionPlan,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanContactWindow,
  IAutoMovieMotionHumanLieDown,
  IAutoMovieMotionHumanPosture,
  IAutoMovieMotionHumanSkydive,
  IAutoMovieVector3,
} from "@automovie/interface";

import { LIE_DOWN_POSES } from "../../../floor-support/recovery/LIE_DOWN_POSES";
import { prepareStandPosture } from "../../../locomotion/prepareStandPosture";
import { AutoMovieMotionHumanRefusal } from "../../../../law/AutoMovieMotionHumanRefusal";
import { preparePoseBones } from "../../../body-kinematics/preparePoseBones";
import {
  prepareStuntFallOffset,
} from "./prepareStuntFallOffset";
import {
  prepareStuntFallLowest,
} from "./prepareStuntFallLowest";
import {
  prepareStuntFallRest,
} from "./prepareStuntFallRest";
import {
  prepareStuntFallFeet,
} from "./prepareStuntFallFeet";
import {
  prepareStuntFallPlant,
} from "./prepareStuntFallPlant";
import {
  prepareStuntFallBlend,
} from "./prepareStuntFallBlend";
import {
  prepareStuntFallLiveBlend,
} from "./prepareStuntFallLiveBlend";
import type {
  IStuntFallFeet,
} from "./IStuntFallFeet";
import { at as skydivePosesAt } from "../../../airborne/skydive-poses/at";
import { FLARE as SKYDIVE_POSES_FLARE } from "../../../airborne/skydive-poses/FLARE";
import type { IPath as ISkydivePathPath } from "../../../airborne/skydive-path/IPath";
import { prepare as skydivePathPrepare } from "../../../airborne/skydive-path/prepare";
import type { IAt as ISkydivePathAt } from "../../../airborne/skydive-path/IAt";
import { ARCH as SKYDIVE_POSES_ARCH } from "../../../airborne/skydive-poses/ARCH";
import { SPREAD as SKYDIVE_POSES_SPREAD } from "../../../airborne/skydive-poses/SPREAD";
import { HANG as SKYDIVE_POSES_HANG } from "../../../airborne/skydive-poses/HANG";
import type { IKey as ISkydivePosesKey } from "../../../airborne/skydive-poses/IKey";
import { PLF as SKYDIVE_POSES_PLF } from "../../../airborne/skydive-poses/PLF";

/**
 * Plan a parachute jump from a named edge to the ground at the world floor: the
 * hips follow `skydivePath`, and the body turns from the stance at the edge
 * into the arch, opens into the hang, turns the canopy with the toggles (each
 * pulled toggle's arm brought down to the flare's), flares, and lands in the
 * parachute landing fall onto the left side, its four later points of contact
 * each a contact window in order, or on the feet.
 * Parameter context: The action's context, standing at the edge facing out.
 * Returns: The jump.
 * If the edge is missing or the deployment is refused by
 * the path.
 */
export function planSkydive(
  context: IAutoMovieMotionHumanActionContext<IAutoMovieMotionHumanSkydive.IParams>,
): IAutoMovieMotionHumanActionPlan {
  const p: IAutoMovieMotionHumanSkydive.IParams = context.params;
  const body: IAutoMovieMotionHumanBody = context.body;
  const edge: IAutoMovieAffordance | undefined = context
    .prop(p.from)
    .prop.affordances?.find(
      (item: IAutoMovieAffordance): boolean =>
        item.id === p.edge && item.kind === "ledge",
    );
  if (edge === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "edge",
      value: p.edge,
      reason: `${p.from} has no ledge ${p.edge} to jump from`,
      fix: "name a ledge of the prop the performer stands at",
    });
  const yaw: number = context.entry.posture.yaw;
  const hips0: IAutoMovieVector3 = preparePoseBones(body)(context.entry.pose)[
    AutoMovieEngineBoneIndex.hips
  ]!.worldPosition;
  const ground: number = 0;
  const { share }: ReturnType<
    typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
  > = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const offsetOf: ReturnType<typeof prepareStuntFallOffset> =
    prepareStuntFallOffset(body);
  function posed(
    pose: IAutoMovieMotionHumanLieDown.IPose,
  ): IAutoMovieMotionHumanPosture {
    return skydivePosesAt(pose, yaw, false);
  }
  const flarePose: IAutoMovieMotionHumanPosture = posed(SKYDIVE_POSES_FLARE);
  const flareOffset: IAutoMovieVector3 = offsetOf(flarePose);
  // The flight ends with the flare's lowest bone, its feet, on the ground.
  const flareLow: number = prepareStuntFallLowest(body)(flarePose);
  const path: ISkydivePathPath = skydivePathPrepare(
    p,
    hips0,
    yaw,
    ground + flareOffset.y - flareLow,
  );
  const landing: IAutoMovieMotionHumanSkydive.Landing = p.landing ?? "plf";
  const touchdown: number = path.touchdown;
  const end: number = touchdown + (landing === "plf" ? PLF : ABSORB);

  const entry: IAutoMovieMotionHumanPosture = {
    ...context.entry.posture,
    limbs: {},
  };
  const entryOffset: IAutoMovieVector3 = offsetOf(entry);
  // An offset read at the exit's yaw, turned about +Y to a heading.
  function prepareTurned(
    offset: IAutoMovieVector3,
  ): (heading: number) => IAutoMovieVector3 {
    return (heading: number): IAutoMovieVector3 => {
      const d: number = ((heading - yaw) * Math.PI) / 180;
      return {
        x: offset.x * Math.cos(d) + offset.z * Math.sin(d),
        y: offset.y,
        z: -offset.x * Math.sin(d) + offset.z * Math.cos(d),
      };
    };
  }
  // The airborne poses are known before playback. Only their heading and
  // hip placement change, so bind their offsets before the first read.
  function preparePlace(
    pose: IAutoMovieMotionHumanPosture,
    offset: IAutoMovieVector3 = offsetOf(pose),
  ): IAirbornePose {
    const turned: ReturnType<typeof prepareTurned> = prepareTurned(offset);
    return {
      pose,
      root: (at): IAutoMovieVector3 =>
        AutoMovieEngineVector3.subtract(at.hips, turned(at.heading)),
    };
  }
  function prepareAirborneBlend(
    from: IAirbornePose,
    to: IAirbornePose,
  ): ReturnType<typeof prepareStuntFallLiveBlend<ISkydivePathAt>> {
    return prepareStuntFallLiveBlend<ISkydivePathAt>(from.pose, to.pose, {
      fromRoot: from.root,
      toRoot: to.root,
      heading: (at): number => at.heading,
    });
  }
  const arch: IAirbornePose = preparePlace(posed(SKYDIVE_POSES_ARCH));
  const spread: IAirbornePose = preparePlace(posed(SKYDIVE_POSES_SPREAD));
  const hanging: IAirbornePose = preparePlace(posed(SKYDIVE_POSES_HANG));
  const flare: IAirbornePose = preparePlace(flarePose, flareOffset);
  const exitBlend: ReturnType<typeof prepareAirborneBlend> = prepareAirborneBlend(
    preparePlace(entry, entryOffset),
    arch,
  );
  const openingBlend: ReturnType<typeof prepareAirborneBlend> =
    prepareAirborneBlend(arch, spread);
  const spreadBlend: ReturnType<typeof prepareAirborneBlend> =
    prepareAirborneBlend(spread, hanging);
  const flareBlend: ReturnType<typeof prepareAirborneBlend> =
    prepareAirborneBlend(hanging, flare);
  // Each arm: its toggles' pulls, and the joints its pull brings from the hang
  // to the flare.
  const arms: IArm[] = (["left", "right"] as const).map(
    (side: AutoMovieHumanSide): IArm => {
      const pulls: { start: number; end: number }[] = [];
      for (const toggle of p.toggles ?? []) {
        if (toggle.side !== side) continue;
        const start: number = path.open + toggle.time;
        pulls.push({ start, end: start + toggle.hold });
      }
      return {
        pulled: (t: number): number => {
          let w: number = 0;
          for (const pull of pulls)
            if (pull.start <= t && t < pull.end)
              w = Math.max(
                w,
                Math.min(1, (t - pull.start) / PULL, (pull.end - t) / PULL),
              );
          return share(w);
        },
        joints: ARM_BONES[side].map(
          (bone) => ({
            bone,
            from: SKYDIVE_POSES_HANG.joints[bone]!,
            to: SKYDIVE_POSES_FLARE.joints[bone]!,
          }),
        ),
      };
    },
  );
  const lying: IAutoMovieMotionHumanLieDown.IPose = LIE_DOWN_POSES.lateralLeft;
  const keys: ISkydivePosesKey[] = [
    { ratio: 0, pose: SKYDIVE_POSES_FLARE },
    ...SKYDIVE_POSES_PLF,
    { ratio: 1, pose: lying },
  ];
  const touched: ISkydivePathAt = path.at(touchdown);
  const rest: IAutoMovieMotionHumanPosture = {
    ...prepareStandPosture(body)(
      { ...touched.hips, y: ground },
      touched.heading,
    ),
    limbs: {},
  };
  const flared: IAutoMovieMotionHumanPosture = skydivePosesAt(
    SKYDIVE_POSES_FLARE,
    touched.heading,
    false,
  );
  const braceBlend: ReturnType<typeof prepareStuntFallBlend> =
    prepareStuntFallBlend(flared, rest);
  const floor: ReturnType<typeof prepareStuntFallRest> =
    prepareStuntFallRest(body);
  const landingKeys: IAutoMovieMotionHumanPosture[] = keys.map(({ pose }) =>
    skydivePosesAt(pose, touched.heading, false),
  );
  const landingBlends: ReturnType<typeof prepareStuntFallBlend>[] =
    landingKeys
      .slice(0, -1)
      .map((a, i) => prepareStuntFallBlend(a, landingKeys[i + 1]!));
  function keyEnd(i: number): number {
    return keys[i + 1]!.ratio;
  }
  const landingKey: ReturnType<
    typeof AutoMovieEngineKeyframeSearch.prepareFirstAfter
  > = AutoMovieEngineKeyframeSearch.prepareFirstAfter(keys.length - 2, keyEnd);
  const landingDirection: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    path.landing,
  );
  const landingDrift: number =
    AutoMovieEngineVector3.length(path.landing) * 0.25 * PLF;
  // The feet stand where the flare touched them down.
  const planted: IStuntFallFeet | undefined =
    landing === "standUp"
      ? prepareStuntFallFeet(body)(
          floor(flared, {
            x: touched.hips.x,
            y: ground,
            z: touched.hips.z,
          }),
        )
      : undefined;
  const absorb: ReturnType<typeof prepareStuntFallPlant> | undefined =
    planted === undefined
      ? undefined
      : prepareStuntFallPlant(body, planted, ground);

  // The posture at a time inside the jump.
  function inside(t: number): IAutoMovieMotionHumanPosture {
    if (t >= touchdown) {
      const s: number = t - touchdown;
      if (absorb !== undefined) {
        // The flare's bent knees straighten into the stand on the feet
        // planted where they touched down.
        return absorb(braceBlend(share(s / ABSORB)));
      }
      const u: number = s / PLF;
      // The forward speed is spent while the feet still bear, over the first
      // quarter; the body then rolls where it came down.
      const v: number = Math.min(1, u / 0.25);
      const drift: number =
        landingDrift * (v - (2.5 * v ** 4 - 3 * v ** 5 + v ** 6));
      const along: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        touched.hips,
        AutoMovieEngineVector3.scale(landingDirection, drift),
      );
      const k: number = landingKey(u);
      const a: ISkydivePosesKey = keys[k]!;
      const b: ISkydivePosesKey = keys[k + 1]!;
      const w: number = share((u - a.ratio) / (b.ratio - a.ratio));
      // The blend rests its own lowest bone on the ground.
      return floor(landingBlends[k]!(w), {
        x: along.x,
        y: ground,
        z: along.z,
      });
    }
    const at: ISkydivePathAt = path.at(t);
    switch (at.phase) {
      case "freefall": {
        const w: number = share(Math.min(1, t / EXIT_TURN));
        return exitBlend(w, at);
      }
      case "opening": {
        // The arms spread out first, then rise to the risers, wide of the head.
        const w: number = share(
          at.ratio < 0.5 ? at.ratio * 2 : at.ratio * 2 - 1,
        );
        return at.ratio < 0.5 ? openingBlend(w, at) : spreadBlend(w, at);
      }
      case "canopy": {
        const hang: IAutoMovieMotionHumanPosture = {
          ...hanging.pose,
          yaw: at.heading,
          root: hanging.root(at),
        };
        const joints: IAutoMovieMotionHumanPosture["joints"] = {
          ...hang.joints,
        };
        for (const arm of arms) {
          const w: number = arm.pulled(t);
          if (w === 0) continue;
          for (const { bone, from, to } of arm.joints)
            joints[bone] = [
              from[0] + (to[0] - from[0]) * w,
              from[1] + (to[1] - from[1]) * w,
              from[2] + (to[2] - from[2]) * w,
            ];
        }
        return { ...hang, joints };
      }
      case "flare": {
        const w: number = share(at.ratio);
        return flareBlend(w, at);
      }
    }
  }
  // Read clamped to the jump.
  const posture: IAutoMovieMotionHumanActionPlan["posture"] = (
    t: number,
  ): IAutoMovieMotionHumanPosture =>
    inside(Math.max(0, Math.min(end, t)));

  const ratio = (t: number): number => t / end;
  const contacts: IAutoMovieMotionHumanContactWindow[] =
    landing === "standUp"
      ? [
          {
            part: "leftFoot",
            kind: "plant",
            support: { kind: "ground" },
            start: ratio(touchdown),
            end: 1,
          },
          {
            part: "rightFoot",
            kind: "plant",
            support: { kind: "ground" },
            start: ratio(touchdown),
            end: 1,
          },
        ]
      : [
          {
            part: "leftFoot",
            kind: "bear",
            support: { kind: "ground" },
            start: ratio(touchdown),
            end: ratio(touchdown + 0.5 * PLF),
          },
          {
            part: "rightFoot",
            kind: "bear",
            support: { kind: "ground" },
            start: ratio(touchdown),
            end: ratio(touchdown + 0.5 * PLF),
          },
          {
            part: "leftLowerLeg",
            kind: "bear",
            support: { kind: "ground" },
            start: ratio(touchdown + 0.15 * PLF),
            end: ratio(touchdown + 0.4 * PLF),
          },
          {
            part: "leftUpperLeg",
            kind: "bear",
            support: { kind: "ground" },
            start: ratio(touchdown + 0.35 * PLF),
            end: ratio(touchdown + 0.6 * PLF),
          },
          {
            part: "seat",
            kind: "seat",
            support: { kind: "ground" },
            start: ratio(touchdown + 0.55 * PLF),
            end: ratio(touchdown + 0.8 * PLF),
          },
          {
            part: "back",
            kind: "lie",
            support: { kind: "ground" },
            start: ratio(touchdown + 0.75 * PLF),
            end: 1,
          },
        ];
  return {
    end,
    events: [
      { name: "exit", time: 0 },
      { name: "deploy", time: path.deploy },
      { name: "open", time: path.open },
      { name: "flare", time: path.flare },
      { name: "touchdown", time: touchdown },
      ...(landing === "plf"
        ? POINTS.map((name: string, i: number) => ({
            name,
            time: touchdown + SKYDIVE_POSES_PLF[i]!.ratio * PLF,
          }))
        : []),
    ],
    contacts,
    base: { kind: landing === "plf" ? "lying" : "standing" },
    posture,
    yields: [],
  };
}

/**
 * An airborne shape and its root under the current heading and hip placement.
 */
interface IAirbornePose {
  pose: IAutoMovieMotionHumanPosture;
  root: (at: ISkydivePathAt) => IAutoMovieVector3;
}

/**
 * An arm's pull at a time, and the joints the pull brings from the hang to the
 * flare.
 */
interface IArm {
  pulled: (t: number) => number;
  joints: {
    bone: AutoMovieHumanoidBone;
    from: readonly [number, number, number];
    to: readonly [number, number, number];
  }[];
}

/**
 * Each arm's upper and lower bones, by side.
 */
const ARM_BONES: Record<
  AutoMovieHumanSide,
  readonly [AutoMovieHumanoidBone, AutoMovieHumanoidBone]
> = {
  left: ["leftUpperArm", "leftLowerArm"],
  right: ["rightUpperArm", "rightLowerArm"],
};

/**
 * Seconds the exit takes to turn from standing into the arch (provisional).
 */
const EXIT_TURN: number = 1;

/**
 * Seconds a toggle takes to come down or go back up (provisional).
 */
const PULL: number = 0.3;

/**
 * Seconds of the parachute landing fall (provisional).
 */
const PLF: number = 1.2;

/**
 * Seconds a stand-up landing takes to absorb (provisional).
 */
const ABSORB: number = 0.5;

/**
 * The landing fall's events in order.
 */
const POINTS: readonly string[] = ["calf", "thigh", "buttock", "pushUp"];
