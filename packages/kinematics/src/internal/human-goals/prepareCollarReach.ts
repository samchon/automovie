import {
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryRigidTransform as Rigid,
} from "@automovie/geometry";
import {
  AutoMovieHumanoidRestFrame,
  AutoMovieHumanDefaultHumanoidRom as Range,
} from "@automovie/human";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone,
  IAutoMovieCompilerFinding,
  IAutoMovieResult,
} from "@automovie/interface";

import { motionFailure } from "../motion/motionFailure";
import type { IGoalContext } from "./IGoalContext";
import type { IGoalTrack } from "./IGoalTrack";
import { solveArmSwivelConstraint } from "./solveArmSwivelConstraint";

/** Prefer the entered shoulder girdle, then recruit clavicle elevation,
 * depression, protraction or retraction coupled with arm swivel via projected
 * LM only when a fixed arm goal cannot be reached from the entered base alone.
 */
export function prepareCollarReach(
  context: IGoalContext, track: IGoalTrack, side: AutoMovieHumanSide, arrival: number, release: number,
  contactBone?: string,
  /** Whether the other arm is free to hang while the trunk tilts. */
  idle: boolean = false,
): IAutoMovieResult<IGoalTrack, IAutoMovieCompilerFinding, null> {
  const { performer, action } = track;
  const instant = { filmSecond: arrival };
  const actor = context.base(performer, instant);
  const rig = context.rigs.get(performer);
  const resolve = rig?.resolve;
  const collar = `${side}Shoulder` as const;
  const joint = rig?.skeleton?.bones.find((item) => item.bone === collar);
  const range = joint?.constraint ?? Range[collar];
  if (
    !actor?.bones ||
    !resolve ||
    !rig?.skeleton ||
    !joint ||
    !range?.flexion ||
    !range.abduction
  )
    return motionFailure("motion.reach", "reference", side, "a shoulder girdle and a measured arm",
      "The clavicle-assisted reach needs a complete arm.", [action, side],
      { termination: "missingEvidence", witness: { filmSecond: arrival, task: `collarReach:${side}` } });
  const target = track.at(instant, actor);
  if (!target.success) return { ...target, value: null };
  if (!target.value) return motionFailure("motion.reach", "reference", performer, "a reachable arm goal",
    "The reach has no target at arrival.", [action, side],
    { termination: "missingEvidence", witness: { filmSecond: arrival, task: `collarReach:${side}` } });
  const goal = target.value;
  const skeletonId = rig.skeleton.id;
  const basePose = actor.motion?.pose ??
    { skeleton: skeletonId, root: null, joints: [] };
  const { flexion, abduction } = range;
  const clamp = (v: number, lo: number, hi: number): number => Math.max(
    lo,
    Math.min(hi, v),
  );
  const wristFrame = {
    position: goal.point,
    ...(goal.rotation !== undefined ? { rotation: goal.rotation } : {}),
  };

  const reachRow = {
    performer,
    action,
    program: action,
    occurrence: { root: action, path: [], iterations: [] },
    role: null,
    overlay: null,
    entry: track.start,
    interval: { start: track.start, end: track.end },
    entryBase: "standing" as const,
    exitBase: "standing" as const,
    defaults: [],
    variations: [],
    requested: undefined,
    decisive: arrival,
    events: [],
    instants: [],
  };
  const keys = [
    {
      instant,
      owner: actor,
      wrist: () => ({ success: true as const, value: wristFrame }),
      contact: goal.contact,
      limits: goal.limits,
    },
  ];

  let solved = solveArmSwivelConstraint({
    rig,
    row: reachRow,
    side,
    keys,
    ...(contactBone ? { contactBone } : {}),
    extra: {
      seed: [0, 0],
      project: ([protract, lift]) => [
        clamp(protract!, flexion.min, flexion.max),
        clamp(lift!, abduction.min, abduction.max),
      ],
      applyPose: (owner, [protract, lift]) => {
        const pose = owner.motion?.pose ?? { skeleton: skeletonId, root: null, joints: [] };
        if (protract === 0 && lift === 0 && owner.bones) {
          return { pose, bones: owner.bones };
        }
        const adjusted = {
          ...pose,
          joints: [
            ...pose.joints.filter((item) => item.bone !== collar),
            { bone: collar, flexion: protract!, abduction: lift!, twist: 0 },
          ],
        };
        return { pose: adjusted, bones: resolve(adjusted) };
      },
    },
  });
  let usedTrunk = false;
  if (!solved.success) {
    const spineC = rig.skeleton.bones.find((item) => item.bone === "spine")?.constraint ??
      Range.spine;
    const chestC = rig.skeleton.bones.find((item) => item.bone === "chest")?.constraint ??
      Range.chest;
    const upperC = rig.skeleton.bones.find((item) => item.bone === "upperChest")?.constraint ??
      Range.upperChest;
    const spineRange = spineC?.twist;
    const chestRange = chestC?.twist;
    const upperRange = upperC?.twist;
    const spineBend = spineC?.abduction;
    const chestBend = chestC?.abduction;
    if (spineRange && chestRange) {
      const minTwist = spineRange.min + chestRange.min + (upperRange?.min ?? 0);
      const maxTwist = spineRange.max + chestRange.max + (upperRange?.max ?? 0);
      const maxLateral = spineBend && chestBend
        ? Math.min(
            18,
            Math.abs(spineBend.min) + Math.abs(chestBend.min),
            spineBend.max + chestBend.max,
          )
        : 0;
      const other = side === "left" ? "right" as const : "left" as const;
      const hanging = `${other}UpperArm` as const;
      const raise = idle
        ? (rig.skeleton.bones.find((item) => item.bone === hanging)?.constraint ?? Range[hanging])?.abduction?.max
        : undefined;
      const applyTrunkPose = (
        owner: typeof actor,
        protract: number,
        lift: number,
        trunkTwist: number,
        trunkBend: number,
      ) => {
        const pose = owner.motion?.pose ??
          { skeleton: skeletonId, root: null, joints: [] };
        if (
          protract === 0 &&
          lift === 0 &&
          trunkTwist === 0 &&
          trunkBend === 0 &&
          owner.bones
        ) {
          return { pose, bones: owner.bones };
        }
        const spineBase = pose.joints.find((item) => item.bone === "spine");
        const chestBase = pose.joints.find((item) => item.bone === "chest");
        const upperBase = upperRange
          ? pose.joints.find((item) => item.bone === "upperChest")
          : undefined;
        const shareSpine = upperRange ? 0.4 : 0.5;
        const shareChest = upperRange ? 0.35 : 0.5;
        const spineTwist = clamp(
          (spineBase?.twist ?? 0) + trunkTwist * shareSpine,
          spineRange.min,
          spineRange.max,
        );
        const rem1 = trunkTwist - (spineTwist - (spineBase?.twist ?? 0));
        const chestTarget = upperRange ? trunkTwist * shareChest : rem1;
        const chestTwist = clamp(
          (chestBase?.twist ?? 0) + chestTarget,
          chestRange.min,
          chestRange.max,
        );
        const rem2 = rem1 - (chestTwist - (chestBase?.twist ?? 0));
        const upperTwist = upperRange
          ? clamp(
              (upperBase?.twist ?? 0) + rem2,
              upperRange.min,
              upperRange.max,
            )
          : 0;
        const spineAbd = spineBend
          ? clamp(
              (spineBase?.abduction ?? 0) + trunkBend * 0.5,
              spineBend.min,
              spineBend.max,
            )
          : (spineBase?.abduction ?? 0);
        const chestAbd = chestBend
          ? clamp(
              (chestBase?.abduction ?? 0) + (trunkBend - (spineAbd - (spineBase?.abduction ?? 0))),
              chestBend.min,
              chestBend.max,
            )
          : (chestBase?.abduction ?? 0);
        // An idle arm is a pendulum about its shoulder. On the side the trunk
        // tilts to it leaves the ribs and stays plumb; on the other the ribs
        // carry it.
        const plumb = raise !== undefined &&
          (other === "right" ? trunkBend : -trunkBend) > 0;
        const arm = pose.joints.find((item) => item.bone === hanging);
        const neutral = AutoMovieHumanoidRestFrame[hanging];
        const adjusted = {
          ...pose,
          joints: [
            ...pose.joints.filter((item) =>
              (!plumb || item.bone !== hanging) &&
              item.bone !== collar && item.bone !== "spine" && item.bone !== "chest" &&
              (!upperRange || item.bone !== "upperChest")),
            { bone: collar, flexion: protract, abduction: lift, twist: 0 },
            ...(plumb ? [{ bone: hanging, flexion: arm?.flexion ?? neutral?.flexion?.neutral ?? 0,
              twist: arm?.twist ?? neutral?.twist?.neutral ?? 0,
              abduction: Math.min(raise, (arm?.abduction ?? neutral?.abduction?.neutral ?? 0) + Math.abs(trunkBend)) }] : []),
            {
              bone: "spine" as const,
              flexion: spineBase?.flexion ?? 0,
              abduction: spineAbd,
              twist: spineTwist,
            },
            {
              bone: "chest" as const,
              flexion: chestBase?.flexion ?? 0,
              abduction: chestAbd,
              twist: chestTwist,
            },
            ...(upperRange ? [{
              bone: "upperChest" as const,
              flexion: upperBase?.flexion ?? 0,
              abduction: upperBase?.abduction ?? 0,
              twist: upperTwist,
            }] : []),
          ],
        };
        return { pose: adjusted, bones: resolve(adjusted) };
      };
      const trunkSolved = solveArmSwivelConstraint({
        rig,
        row: reachRow,
        side,
        keys,
        ...(contactBone ? { contactBone } : {}),
        extra: {
          seed: [0, 0, 0, 0],
          project: ([protract, lift, trunkTwist, trunkBend]) => [
            clamp(protract!, flexion.min, flexion.max),
            clamp(lift!, abduction.min, abduction.max),
            clamp(trunkTwist!, minTwist, maxTwist),
            clamp(trunkBend!, -maxLateral, maxLateral),
          ],
          applyPose: (owner, [protract, lift, trunkTwist, trunkBend]) =>
            applyTrunkPose(owner, protract!, lift!, trunkTwist!, trunkBend!),
        },
      });
      if (trunkSolved.success) {
        solved = trunkSolved;
        usedTrunk = true;
      }
    }
  }
  if (!solved.success) return solved;

  const hasUpperChest = rig.skeleton.bones.some(
    (item) => item.bone === "upperChest",
  );
  const trunkBoneList: AutoMovieHumanoidBone[] = usedTrunk
    ? [...(hasUpperChest ? ["spine", "chest", "upperChest"] as const : ["spine", "chest"] as const),
      ...(idle ? [`${side === "left" ? "right" : "left"}UpperArm` as const] : [])]
    : [];
  const chain = new Set<string>([
    collar,
    ...trunkBoneList,
    `${side}UpperArm`,
    `${side}LowerArm`,
    `${side}Hand`,
  ]);
  const held = solved.value.keyPoses[0]!.pose.joints.filter((item) =>
    chain.has(item.bone),
  );
  const lowerIndex = Index[`${side}LowerArm`];
  const trunkBones: ReadonlySet<AutoMovieHumanoidBone> | undefined = usedTrunk
    ? new Set<AutoMovieHumanoidBone>(trunkBoneList)
    : undefined;
  return {
    success: true,
    value: {
      ...track,
      bearing: true,
      freeArm: {
        arrival,
        release,
        collar: true,
        ...(trunkBones ? { digits: trunkBones } : {}),
        base: (time) => context.base(performer, time),
      },
      at(time, owner) {
        if (time.filmSecond < arrival || time.filmSecond > release)
          return track.at(time, owner);
        const base = owner.motion?.pose ?? basePose;
        const placed = {
          ...base,
          joints: [
            ...base.joints.filter((item) => !chain.has(item.bone)),
            ...held,
          ],
        };
        const resolvedBones = resolve(placed);
        const elbowBone = resolvedBones[lowerIndex];
        const bend = elbowBone
          ? Rigid.preparePoint(owner.root)(elbowBone.worldPosition)
          : goal.bend;
        return {
          success: true,
          value: {
            ...goal,
            bend,
            fitted: { pose: placed, bones: resolvedBones },
          },
        };
      },
    },
  };
}
