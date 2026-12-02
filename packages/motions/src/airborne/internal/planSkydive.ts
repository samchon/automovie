import { AutoMovieEngineKeyframeSearch, AutoMovieEngineMotionSampling, AutoMovieEngineVector3, AutoMovieEngineBoneIndex } from "@automovie/engine";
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
import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";
import { poseBones } from "../../posture/internal/poseBones";
import { prepareHumanShapeBlend } from "../../posture/internal/prepareHumanShapeBlend";
import { stuntFallPose } from "../../reaction/internal/stuntFallPose";
import { skydivePath } from "./skydivePath";
import { skydivePoses } from "./skydivePoses";
import { standPosture } from "../../compose/locomotion/stand";
import { LIE_DOWN_POSES_POSES } from "../../compose/floor/lieDownPoses";

/*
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
  const hips0: IAutoMovieVector3 = poseBones(body, context.entry.pose)[
    AutoMovieEngineBoneIndex.hips
  ]!.worldPosition;
  const ground: number = 0;
  function posed(
    pose: IAutoMovieMotionHumanLieDown.IPose,
  ): IAutoMovieMotionHumanPosture {
    return skydivePoses.at(pose, yaw, false);
  }
  const flarePose: IAutoMovieMotionHumanPosture = posed(skydivePoses.FLARE);
  const flareOffset: IAutoMovieVector3 = stuntFallPose.offset(body, flarePose);
  // The flight ends with the flare's lowest bone, its feet, on the ground.
  const flareLow: number = stuntFallPose.lowest(body, flarePose);
  const path: skydivePath.IPath = skydivePath.prepare(
    p,
    hips0,
    yaw,
    ground + flareOffset.y - flareLow,
  );
  const landing: IAutoMovieMotionHumanSkydive.Landing = p.landing ?? "plf";
  const touchdown: number = path.touchdown;
  const duration: number = touchdown + (landing === "plf" ? PLF : ABSORB);

  const entry: IAutoMovieMotionHumanPosture = {
    ...context.entry.posture,
    limbs: {},
  };
  const entryOffset: IAutoMovieVector3 = stuntFallPose.offset(body, entry);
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
  const preparePlace = (
    pose: IAutoMovieMotionHumanPosture,
    offset: IAutoMovieVector3 = stuntFallPose.offset(body, pose),
  ): ((
    hips: IAutoMovieVector3,
    heading: number,
  ) => IAutoMovieMotionHumanPosture) => {
    const turned: ReturnType<typeof prepareTurned> = prepareTurned(offset);
    return (
      hips: IAutoMovieVector3,
      heading: number,
    ): IAutoMovieMotionHumanPosture =>
      stuntFallPose.at({ ...pose, yaw: heading }, hips, turned(heading));
  };
  const entryTurned: ReturnType<typeof prepareTurned> =
    prepareTurned(entryOffset);
  const arch: ReturnType<typeof preparePlace> = preparePlace(
    posed(skydivePoses.ARCH),
  );
  const spread: ReturnType<typeof preparePlace> = preparePlace(
    posed(skydivePoses.SPREAD),
  );
  const hanging: ReturnType<typeof preparePlace> = preparePlace(
    posed(skydivePoses.HANG),
  );
  const flare: ReturnType<typeof preparePlace> = preparePlace(
    flarePose,
    flareOffset,
  );
  const exitBlend: ReturnType<typeof prepareHumanShapeBlend> =
    prepareHumanShapeBlend(entry.joints, skydivePoses.ARCH.joints);
  const openingBlend: ReturnType<typeof prepareHumanShapeBlend> =
    prepareHumanShapeBlend(
      skydivePoses.ARCH.joints,
      skydivePoses.SPREAD.joints,
    );
  const spreadBlend: ReturnType<typeof prepareHumanShapeBlend> =
    prepareHumanShapeBlend(
      skydivePoses.SPREAD.joints,
      skydivePoses.HANG.joints,
    );
  const flareBlend: ReturnType<typeof prepareHumanShapeBlend> =
    prepareHumanShapeBlend(skydivePoses.HANG.joints, skydivePoses.FLARE.joints);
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
          for (const { start, end } of pulls)
            if (start <= t && t < end)
              w = Math.max(
                w,
                Math.min(1, (t - start) / PULL, (end - t) / PULL),
              );
          return AutoMovieEngineMotionSampling.minimumJerkShare(w);
        },
        joints: ([`${side}UpperArm`, `${side}LowerArm`] as const).map(
          (bone) => ({
            bone,
            from: skydivePoses.HANG.joints[bone]!,
            to: skydivePoses.FLARE.joints[bone]!,
          }),
        ),
      };
    },
  );
  const lying: IAutoMovieMotionHumanLieDown.IPose = LIE_DOWN_POSES_POSES.lateralLeft;
  const keys: skydivePoses.IKey[] = [
    { at: 0, pose: skydivePoses.FLARE },
    ...skydivePoses.PLF,
    { at: 1, pose: lying },
  ];
  const touched: skydivePath.IAt = path.at(touchdown);
  const rest: IAutoMovieMotionHumanPosture = {
    ...standPosture(body, { ...touched.hips, y: ground }, touched.heading),
    limbs: {},
  };
  const flared: IAutoMovieMotionHumanPosture = skydivePoses.at(
    skydivePoses.FLARE,
    touched.heading,
    false,
  );
  const braceBlend: ReturnType<typeof prepareHumanShapeBlend> =
    prepareHumanShapeBlend(flared.joints, rest.joints);
  const floor: ReturnType<typeof stuntFallPose.prepareRest> =
    stuntFallPose.prepareRest(body);
  const landingKeys: IAutoMovieMotionHumanPosture[] = keys.map(({ pose }) =>
    skydivePoses.at(pose, touched.heading, false),
  );
  const landingBlends: ReturnType<typeof prepareHumanShapeBlend>[] = landingKeys
    .slice(0, -1)
    .map((a, i) =>
      prepareHumanShapeBlend(a.joints, landingKeys[i + 1]!.joints),
    );
  function keyEnd(i: number): number {
    return keys[i + 1]!.at;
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
  const planted: stuntFallPose.IFeet | undefined =
    landing === "standUp"
      ? stuntFallPose.feet(
          body,
          floor(flared, {
            x: touched.hips.x,
            y: ground,
            z: touched.hips.z,
          }),
        )
      : undefined;
  const absorb: ReturnType<typeof stuntFallPose.preparePlant> | undefined =
    planted === undefined
      ? undefined
      : stuntFallPose.preparePlant(body, planted, ground);

  // The posture at a time inside the jump.
  function inside(t: number): IAutoMovieMotionHumanPosture {
    if (t >= touchdown) {
      const s: number = t - touchdown;
      if (absorb !== undefined) {
        // The flare's bent knees straighten into the stand on the feet
        // planted where they touched down.
        const w: number = AutoMovieEngineMotionSampling.minimumJerkShare(
          s / ABSORB,
        );
        return absorb(stuntFallPose.blend(flared, rest, w, braceBlend(w)));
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
      const a: skydivePoses.IKey = keys[k]!;
      const b: skydivePoses.IKey = keys[k + 1]!;
      const w: number = AutoMovieEngineMotionSampling.minimumJerkShare(
        (u - a.at) / (b.at - a.at),
      );
      // The blend rests its own lowest bone on the ground.
      return floor(
        stuntFallPose.blend(
          landingKeys[k]!,
          landingKeys[k + 1]!,
          w,
          landingBlends[k]!(w),
        ),
        { x: along.x, y: ground, z: along.z },
      );
    }
    const at: skydivePath.IAt = path.at(t);
    switch (at.phase) {
      case "freefall": {
        const w: number = AutoMovieEngineMotionSampling.minimumJerkShare(
          Math.min(1, t / EXIT_TURN),
        );
        const from: IAutoMovieMotionHumanPosture = stuntFallPose.at(
          { ...entry, yaw: at.heading },
          at.hips,
          entryTurned(at.heading),
        );
        return stuntFallPose.blend(
          from,
          arch(at.hips, at.heading),
          w,
          exitBlend(w),
        );
      }
      case "opening": {
        // The arms spread out first, then rise to the risers, wide of the head.
        const w: number = AutoMovieEngineMotionSampling.minimumJerkShare(
          at.share < 0.5 ? at.share * 2 : at.share * 2 - 1,
        );
        return at.share < 0.5
          ? stuntFallPose.blend(
              arch(at.hips, at.heading),
              spread(at.hips, at.heading),
              w,
              openingBlend(w),
            )
          : stuntFallPose.blend(
              spread(at.hips, at.heading),
              hanging(at.hips, at.heading),
              w,
              spreadBlend(w),
            );
      }
      case "canopy": {
        const hang: IAutoMovieMotionHumanPosture = hanging(at.hips, at.heading);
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
        const w: number = AutoMovieEngineMotionSampling.minimumJerkShare(
          at.share,
        );
        return stuntFallPose.blend(
          hanging(at.hips, at.heading),
          flare(at.hips, at.heading),
          w,
          flareBlend(w),
        );
      }
    }
  }
  // Read clamped to the jump.
  const posture: IAutoMovieMotionHumanActionPlan["posture"] = (
    t: number,
  ): IAutoMovieMotionHumanPosture =>
    inside(Math.max(0, Math.min(duration, t)));

  const ratio = (t: number): number => t / duration;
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
    end: duration,
    events: [
      { name: "exit", ratio: 0 },
      { name: "deploy", ratio: ratio(path.deploy) },
      { name: "open", ratio: ratio(path.open) },
      { name: "flare", ratio: ratio(path.flare) },
      { name: "touchdown", ratio: ratio(touchdown) },
      ...(landing === "plf"
        ? POINTS.map((name: string, i: number) => ({
            name,
            share: ratio(touchdown + skydivePoses.PLF[i]!.at * PLF),
          }))
        : []),
    ],
    contacts,
    base: { kind: landing === "plf" ? "lying" : "standing" },
    posture,
    yields: [],
  };
}

/*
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

/*
 * Seconds the exit takes to turn from standing into the arch (provisional).
 */
const EXIT_TURN: number = 1;

/*
 * Seconds a toggle takes to come down or go back up (provisional).
 */
const PULL: number = 0.3;

/*
 * Seconds of the parachute landing fall (provisional).
 */
const PLF: number = 1.2;

/*
 * Seconds a stand-up landing takes to absorb (provisional).
 */
const ABSORB: number = 0.5;

/*
 * The landing fall's events in order.
 */
const POINTS: readonly string[] = ["calf", "thigh", "buttock", "pushUp"];
