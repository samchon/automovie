import {
  AutoMovieGeometryFilmToleranceOperations as Film,
  AutoMovieGeometryBoneIndex as Index,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometryJointRomOperations as Rom,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidBone as Bone,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieHumanLimbGoal,
  IAutoMovieQuaternion,
  IAutoMovieResolvedBones,
  IAutoMovieJointPose as Joint,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { prepareLimbFit } from "../human-action/prepareLimbFit";
import type { IRig } from "../performance/retainedRigs";
import type { IFloorPalm } from "./IFloorPalm";

const UP: Vector = { x: 0, y: 1, z: 0 };
const DOWN: Vector = { x: 0, y: -1, z: 0 };

/**
 * Plant a palm on the floor beside a body at rest.
 *
 * The hand lies flat with its fingers away from the trunk, as far out as a nearly
 * straight arm holds it. Where the shoulder is too high for the arm or the wrist,
 * the trunk leans over the hand, by the least share of its sideways range that
 * lets the arm bear. The rest then keeps half of the lean that the landing may
 * use beyond that, so the arm bends a little as the body settles onto it.
 *
 * @param props.root The root of the rest.
 * @param props.joints The joints of the rest, with the free arm.
 * @param props.alone Whether no other palm bears. The trunk leans over one hand only.
 * @returns `undefined` where no admitted lean lets the arm bear.
 */
export function prepareFloorPalm(props: {
  rig: IRig;
  side: AutoMovieHumanSide;
  action: string;
  root: Frame;
  joints: readonly Joint[];
  floor: number;
  alone: boolean;
}): IFloorPalm | undefined {
  const { rig, side, action, root, joints, floor, alone } = props;
  const limb = side === "left" ? "leftArm" as const : "rightArm" as const;
  const [upper, lower, hand] = [
    `${side}UpperArm`,
    `${side}LowerArm`,
    `${side}Hand`,
  ] as const;
  const other: Bone = side === "left" ? "rightUpperArm" : "leftUpperArm";
  const { skeleton, resolve } = rig;
  const palm = rig.sites.get(side === "left" ? "palmLeft" : "palmRight");
  const solve = prepareLimbFit(rig, limb);
  if (!skeleton || !resolve || !solve || palm?.bone !== hand) return undefined;
  const contact: Vector = palm.frame.position;
  function pose(list: readonly Joint[]): IAutoMovieResolvedBones {
    return resolve!({ skeleton: skeleton!.id, root: null, joints: [...list] });
  }

  /** Degrees from the rest to the end of each trunk joint's sideways range. */
  function ranges(end: "min" | "max"): ReadonlyMap<Bone, number> {
    const found: Map<Bone, number> = new Map();
    for (
      let bone: Bone | null = rig.parents.get(upper) ??
      null;
      bone && bone !== "hips";
      bone = rig.parents.get(bone) ?? null
    ) {
      const row = bone.startsWith(side)
        ? undefined
        : skeleton!.bones.find((item): boolean => item.bone === bone);
      const range = row &&
        Rom.readJointRomConstraint(row.bone, row.constraint)?.abduction;
      if (range)
        found.set(bone, range[end] - (joints.find((joint): boolean => joint.bone === bone)?.abduction ?? 0));
    }
    return found;
  }
  function add(
    list: readonly Joint[],
    degrees: ReadonlyMap<Bone, number>,
    share: number,
  ): readonly Joint[] {
    if (share === 0) return list;
    return list.map((joint): Joint => {
      const range: number | undefined = degrees.get(joint.bone);
      return range === undefined
        ? joint
        : { ...joint, abduction: (joint.abduction ?? 0) + share * range };
    });
  }
  function shoulderHeight(degrees: ReadonlyMap<Bone, number>): number {
    const bone = pose(add(joints, degrees, 1))[Index[upper]];
    return bone ? Rigid.preparePoint(root)(bone.worldPosition).y : Infinity;
  }
  const [low, high] = [ranges("min"), ranges("max")];
  const degrees: ReadonlyMap<Bone, number> = shoulderHeight(low) < shoulderHeight(high)
    ? low
    : high;
  function lean(list: readonly Joint[], share: number): readonly Joint[] {
    return add(list, degrees, share);
  }

  /** Aim the arm at the farthest place that it holds from a lean. */
  function station(share: number): IAutoMovieHumanLimbGoal | undefined {
    const bones = pose(lean(joints, share));
    const world = Rigid.preparePoint(root);
    const [a, b, c, d] = [
      bones[Index[upper]],
      bones[Index[lower]],
      bones[Index[hand]],
      bones[Index[other]],
    ];
    if (!a || !b || !c || !d) return undefined;
    const shoulder: Vector = world(a.worldPosition), elbow: Vector = world(b.worldPosition);
    const outward: Vector = V.normalize(
      V.horizontal(V.subtract(shoulder, world(d.worldPosition))),
    );
    const first: number = V.distance(a.worldPosition, b.worldPosition);
    const length: number = EXTENDED *
      (first +
      V.distance(b.worldPosition, c.worldPosition));
    const rotation: IAutoMovieQuaternion = layPalm(
      Q.multiply(root.rotation, c.worldRotation),
      palm!.frame,
      outward,
    );
    const height: number = floor - Q.rotateVector(rotation, contact).y;
    const drop: number = shoulder.y - height;
    if (!(V.length(outward) > 0 && Math.abs(drop) < length)) return undefined;
    const point: Vector = {
      ...V.addScaled(shoulder, outward, Math.sqrt(length * length - drop * drop)),
      y: height,
    };
    // An elbow bends behind the arm.
    const bend: Vector = V.add(
      elbow,
      Q.rotateVector(root.rotation, { x: 0, y: 0, z: -first }),
    );
    return { point, bend, rotation, contact, reach: "exact", planted: true };
  }
  function reach(
    goal: IAutoMovieHumanLimbGoal,
    frame: Frame,
    list: readonly Joint[],
  ): readonly Joint[] | undefined {
    const solved = solve!(
      frame,
      { skeleton: skeleton!.id, root: null, joints: [...list] },
      pose(list),
      goal,
      action,
    );
    return solved.success ? solved.value.pose.joints : undefined;
  }
  function holds(share: number): IAutoMovieHumanLimbGoal | undefined {
    const goal: IAutoMovieHumanLimbGoal | undefined = station(share);
    return goal && reach(goal, root, lean(joints, share)) ? goal : undefined;
  }

  let least: number = 0;
  let goal: IAutoMovieHumanLimbGoal | undefined = holds(0);
  if (!goal && alone && degrees.size) {
    goal = holds(1);
    if (!goal) return undefined;
    const span: number = [...degrees.values()].reduce(
      (sum, value): number => sum + Math.abs(value),
      0,
    );
    let near: number = 0;
    least = 1;
    while ((least - near) * span > Film.FILM_REFINEMENT_ANGLE) {
      const middle: number = (near + least) / 2;
      const found: IAutoMovieHumanLimbGoal | undefined = holds(middle);
      if (found) {
        goal = found;
        least = middle;
      } else near = middle;
    }
  }
  if (!goal) return undefined;
  const planted: IAutoMovieHumanLimbGoal = goal;
  const allowed: number = !alone || !degrees.size
    ? 0
    : least < HALFWAY
      ? HALFWAY
      : 1;
  const share: number = (least + allowed) / 2;
  const settled: number = reach(planted, root, lean(joints, share))
    ? share
    : least;
  const arm: ReadonlyMap<Bone, Joint> = new Map(reach(planted, root, lean(joints, settled))!
    .filter(({ bone }): boolean => bone === upper || bone === lower || bone === hand)
    .map((joint): [Bone, Joint] => [joint.bone, joint]));
  return {
    limb,
    goal: planted,
    reach: allowed,
    settled,
    lean,
    joints: joints.map((joint): Joint => arm.get(joint.bone) ?? joint),
    fit: (frame: Frame, list: readonly Joint[]): readonly Joint[] | undefined =>
      reach(planted, frame, list),
  };
}

/** The share of a chain's length that keeps a regular bend, as in `prepareKneelStep`. */
const EXTENDED = 0.98;

/** The middle of the trunk's sideways range, which a landing palm may use. */
const HALFWAY = 0.5;

/**
 * Turn a hand the shortest way until its palm faces the floor, then point its
 * fingers along a level direction.
 *
 * @param palm The palm's site in the hand, +Y out of the body.
 */
function layPalm(
  rotation: IAutoMovieQuaternion,
  palm: Frame,
  along: Vector,
): IAutoMovieQuaternion {
  const out: Vector = Q.rotateVector(
    rotation,
    Q.rotateVector(palm.rotation, UP),
  );
  const across: Vector = V.cross(out, DOWN);
  const sine: number = V.length(across);
  // A palm that looks straight up turns about the hand's own side.
  const axis: Vector = sine > 0
    ? V.scale(across, 1 / sine)
    : Q.rotateVector(rotation, { x: 1, y: 0, z: 0 });
  const flat: IAutoMovieQuaternion = Q.multiply(
    Q.prepareAxisAngle(axis)(Math.atan2(sine, V.dot(out, DOWN)) / Q.DEG2RAD),
    rotation,
  );
  const fingers: Vector = V.horizontal(Q.rotateVector(flat, palm.position));
  // A palm below its own wrist has no level finger direction.
  if (V.length(fingers) <= Film.FILM_REFINEMENT) return Q.normalize(flat);
  return Q.normalize(
    Q.multiply(
      Q.prepareAxisAngle(UP)(V.heading(along) - V.heading(fingers)),
      flat,
    ),
  );
}
