import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryMotionSampling as Sampling,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import { AutoMovieHumanoidRestFrame } from "@automovie/human";
import type {
  AutoMovieHumanoidBone as Bone,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieResolvedBones,
  IAutoMovieJointPose as Joint,
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { prepareSupportBalanceModel } from "../human-support/prepareSupportBalanceModel";
import type { ITravelPose } from "../human-travel/ITravelPose";
import { rigSite, type IRig } from "../performance/retainedRigs";
import type { IFloorPalm } from "./IFloorPalm";
import type { IFloorSegment } from "./IFloorSegment";
import type { IFloorStage } from "./IFloorStage";
import type { IFloorState } from "./IFloorState";
import { prepareFloorLanding } from "./prepareFloorLanding";
import { prepareFloorPalm } from "./prepareFloorPalm";
import { prepareFloorTransfer } from "./prepareFloorTransfer";
import { settleFloorRest } from "./settleFloorRest";

const UP: Vector = { x: 0, y: 1, z: 0 };
const AHEAD: Vector = { x: 1, y: 0, z: 0 };

/**
 * Fold or unfold a body from one rest to the next over what touches the floor.
 *
 * The attitude and the joints go from rest to rest. The knees, or the feet of a body
 * that does not kneel, keep their mean place and the lowest surface stays on the
 * floor, so the legs decide how high the pelvis is. A body that sits or lies keeps
 * its pelvis over its spot. A palm that the stage names lands beside the body before
 * the trunk does.
 *
 * @todo Waits for the engine's solve of one body held by several floor contacts, which
 *   keeps the centre of mass over them at every instant. Then each knee and shank keeps
 *   its own place while it folds, where only the mean of both knees does now, and the
 *   balance is held on the way, where only the arrival is measured now.
 *
 * @param props.base The joints that no rest of the route states.
 * @param props.arrival The solved pose of the rest, for a rest on the hands. The rest settles in closed form when absent.
 * @returns The way, or the reason why the body has none.
 */
export function prepareFloorFold(props: {
  performer: string;
  action: string;
  rig: IRig;
  floor: number;
  heading: number;
  from: IFloorState;
  stage: IFloorStage;
  base: readonly Joint[];
  arrival?: Pick<IFloorState, "root" | "joints">;
}): IFloorSegment | string {
  const { performer, action, rig, floor, from, stage, base } = props;
  const { rest, palms } = stage;
  const kneels: boolean = rest.bearings.every(({ part }): boolean =>
    /LowerLeg|Foot|Hand/.test(part),
  );
  const borne: boolean = from.bearings.every(({ part }): boolean =>
    /LowerLeg|Foot|Hand/.test(part),
  );
  function pose(joints: readonly Joint[]): IAutoMovieResolvedBones {
    return rig.resolve!({
      skeleton: rig.skeleton!.id,
      root: null,
      joints: [...joints],
    });
  }

  const rotation = Q.multiply(
    Q.multiply(
      Q.prepareAxisAngle(UP)(props.heading),
      Q.prepareAxisAngle(AHEAD)(rest.pitch),
    ),
    Q.prepareAxisAngle(UP)(rest.turn),
  );
  const settled = props.arrival ??
    settleFloorRest({ rig, rotation, joints: complete(), floor, kneels, borne: palms,
      lies: rest.bearings.every(({ kind }): boolean => kind === "lie") });
  if (!settled) return "The rest requires the measured solids of the body.";

  // What bears before the body leaves it is what the way turns about.
  const knees: readonly string[] = from.bearings.flatMap(({ part }): string[] =>
    part.endsWith("LowerLeg") ? [part] : [],
  );
  const feet: readonly string[] = from.bearings.flatMap(({ part }): string[] =>
    part.endsWith("Foot")
      ? [(kneels ? "ball" : "heel") + (part === "leftFoot" ? "Left" : "Right")]
      : [],
  );
  const anchors: readonly string[] = !borne ? [] : knees.length ? knees : feet;
  function anchor(root: Frame, joints: readonly Joint[]): Vector | undefined {
    const bones: IAutoMovieResolvedBones = pose(joints);
    let sum: Vector = { x: 0, y: 0, z: 0 };
    for (const name of anchors.length ? anchors : ["hips"]) {
      const site: Frame | undefined = rigSite(rig, bones, name);
      if (!site) return undefined;
      sum = V.add(sum, Rigid.preparePoint(root)(site.position));
    }
    return V.horizontal(V.scale(sum, 1 / (anchors.length || 1)));
  }
  const held: Vector | undefined = anchor(from.root, from.joints), free: Vector | undefined = anchor(settled.root, settled.joints);
  const hips: Vector | undefined = rigSite(
    rig,
    pose(settled.joints),
    "hips",
  )?.position;
  if (!held || !free || !hips)
    return "The body has no measured " +
    (anchors.join(" and ") ||
    "hips") +
    ".";
  let root: Frame = {
    rotation: settled.root.rotation,
    position: V.add(settled.root.position, V.subtract(held, free)),
  };
  let landed: Vector = held;
  const balance = stage.free || kneels || !borne
    ? undefined
    : prepareSupportBalanceModel(rig);
  if (balance) {
    const evaluation = balance.evaluate(
      root,
      pose(settled.joints),
      footprint(),
    );
    if (!evaluation) return "The body has no measured centre of mass.";
    if (evaluation.margin < 0) {
      if (!knees.length) return "The centre of mass arrives " + -evaluation.margin + " m outside the feet. " +
        "Kneel first or let the body fall with a free balance.";
      const shift: Vector = V.scale(
        V.horizontal(evaluation.outwardNormal),
        evaluation.margin,
      );
      root = { ...root, position: V.add(root.position, shift) };
      landed = V.add(landed, shift);
    }
  }

  const planted: IFloorPalm[] = [];
  let joints: readonly Joint[] = settled.joints;
  for (const side of palms) {
    const palm: IFloorPalm | undefined = prepareFloorPalm({
      rig,
      side,
      action,
      root,
      joints,
      floor,
      alone: palms.length === 1,
    });
    if (!palm)
      return "The " +
      side +
      " arm cannot bear on the floor beside the rest.";
    planted.push(palm);
    joints = palm.joints;
  }
  const { second: start } = from, { second: end } = stage;
  const transfer = prepareFloorTransfer(
    start,
    end,
    still(from.root, from.joints),
    still(root, joints),
    hips,
    {
      rig,
      floor,
      borneThrough: true,
      borne: new Set(
        [...rig.parents.keys()].filter((bone): boolean =>
          palms.some((side): boolean => descends(bone, `${side}UpperArm`)),
        ),
      ),
    },
  );
  const jerk: Sampling.IMinimumJerk = Sampling.prepareMinimumJerk();
  function path(second: number): ITravelPose {
    const now: ITravelPose = transfer(second);
    if (!anchors.length || second <= start || second >= end) return now;
    const want: Vector = V.addScaled(
      held!,
      V.subtract(landed, held!),
      jerk.share((second - start) / (end - start)),
    );
    const shift: Vector = V.subtract(want, anchor(now.root, now.joints)!);
    return {
      ...now,
      root: { ...now.root, position: V.add(now.root.position, shift) },
    };
  }
  const landings = planted.map((palm) => ({
    palm,
    ...prepareFloorLanding({ start, end, palm, path }),
  }));

  const contacts: Reader.IContact[] = [];
  function touch(part: Reader.IContact["part"], kind: Reader.IContact["kind"], a: number, b: number,
    more: Pick<Reader.IContact, "region" | "socket"> = {}): void {
    contacts.push({
      performer,
      action,
      part,
      kind,
      start: a,
      end: b,
      counterpart: null,
      support: { kind: "ground", height: floor },
      ...more,
    });
  }
  for (const { part, kind, region } of from.bearings) {
    // Hands leave as the way starts. So do the feet of a body on its knees or its trunk.
    if (
      part.endsWith("Hand") ||
      (part.endsWith("Foot") &&
      (knees.length ||
      !borne))
    )
      continue;
    if (part.endsWith("Foot"))
      touch(part, "pivot", start, end, { socket: kneels ? "ball" : "heel" });
    else touch(part, kind, start, end, { region });
  }
  for (const { palm, landing } of landings)
    touch(palm.limb === "leftArm" ? "leftHand" : "rightHand", "bear", landing, end, { region: palm.limb === "leftArm" ? "palmLeft" : "palmRight" });

  return {
    start,
    contacts,
    footfalls: [],
    knots: [start, ...landings.map(({ landing }): number => landing), end],
    state: {
      second: end,
      root,
      bearings: rest.bearings,
      joints: planted.reduce(
        (list, palm): readonly Joint[] => palm.lean(list, palm.settled),
        joints,
      ),
    },
    at: (second: number): ITravelPose =>
      landings.reduce(
        (now, { read }): ITravelPose => read(now, second),
        path(second),
      ),
  };

  /** Every joint that the way moves, so that none of them returns to the entry between two stages. */
  function complete(): readonly Joint[] {
    const names: Set<Bone> = new Set([
      ...from.joints.map(({ bone }): Bone => bone),
      ...Object.keys(rest.joints) as Bone[],
    ]);
    for (const side of palms)
      for (
        let bone: Bone | null = `${side}Hand`;
        bone && bone !== "hips";
        bone = rig.parents.get(bone) ?? null
      )
        names.add(bone);
    const known: ReadonlyMap<Bone, Joint> = new Map(
      base.map((joint): [Bone, Joint] => [joint.bone, joint]),
    );
    return [...names].map((bone): Joint => {
      const stated = rest.joints[bone], neutral = AutoMovieHumanoidRestFrame[bone];
      if (stated)
        return { bone, flexion: stated[0], abduction: stated[1], twist: stated[2] };
      return known.get(bone) ?? { bone, flexion: neutral?.flexion?.neutral ?? 0,
        abduction: neutral?.abduction?.neutral ?? 0, twist: neutral?.twist?.neutral ?? 0 };
    });
  }
  function descends(bone: Bone, from: Bone): boolean {
    for (let id: Bone | null = bone; id; id = rig.parents.get(id) ?? null)
      if (
      id ===
      from
    )
      return true;
    return false;
  }
  function still(frame: Frame, list: readonly Joint[]): ITravelPose {
    return {
      root: frame,
      joints: list,
      limbs: {},
      velocity: null,
      angularVelocity: { x: 0, y: 0, z: 0 },
    };
  }

  /** The points that bear before the trunk does. */
  function footprint(): readonly Vector[] {
    const bones: IAutoMovieResolvedBones = pose(from.joints);
    const suffixes = { leftFoot: "Left", rightFoot: "Right" } as const;
    const names: readonly string[] = from.bearings.flatMap(
      ({ part, site }): readonly string[] =>
        part === "leftFoot" || part === "rightFoot"
          ? ["heel" + suffixes[part], "toe" + suffixes[part]]
          : site
            ? [site]
            : [],
    );
    return names.flatMap((name): Vector[] => {
      const site: Frame | undefined = rigSite(rig, bones, name);
      return site ? [Rigid.preparePoint(from.root)(site.position)] : [];
    });
  }
}
