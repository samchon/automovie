import type {
  IAutoMovieAngleRange,
  IAutoMovieArticulatedRig,
  IAutoMovieArticulatedRigReader,
  IAutoMovieJoint,
  IAutoMovieJointAxes,
  IAutoMovieJointCoupling,
  IAutoMovieJointInterlock,
  IAutoMovieJointLimitClinical,
  IAutoMovieJointLimitRange,
  IAutoMovieJointLimitRotation,
  IAutoMovieJointPose,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import {
  jointToQuaternionOnBasisKinematicsJointRotation,
} from "./jointToQuaternionOnBasisKinematicsJointRotation";
import { normalizeJointAxesKinematics } from "./normalizeJointAxesKinematics";

/*
 * Prepare generic rigid FK over typed joints, without a species or
 * humanoid-bone branch: URDF and MuJoCo joint semantics (fixed, revolute,
 * continuous, prismatic, ball), each link's local frame its rest composed with
 * its joint's motion (Featherstone 2008, ch. 4: joint placement times joint
 * transform), and URDF-mimic couplings resolved before any spatial transform.
 * Parameter rig: A connected rigid tree of typed joints.
 * Returns: An independent prepared reader; later mutation of rig data cannot
 * rewrite it.
 * For a malformed graph, transform, basis, limit or coupling, or when a read
 * names an absent link, gives a value to a link of another joint type, or
 * violates a limit.
 */
export function prepareArticulatedRigKinematics<Bone extends string>(
  rig: IAutoMovieArticulatedRig<Bone>,
): IAutoMovieArticulatedRigReader<Bone> {
  if (rig.bones.length === 0)
    throw new RangeError("An articulated rig needs bones");
  const nodes: Map<Bone, IPrepared<Bone>> = new Map();
  const children: Map<Bone | null, Bone[]> = new Map();
  for (const raw of rig.bones) {
    const bone: Bone = raw.bone;
    if (nodes.has(bone))
      throw new RangeError("Articulated bone names must be unique");
    nodes.set(bone, {
      bone,
      parent: raw.parent,
      rest: rigid(raw.rest),
      joint: prepareJoint(raw.joint, `${rig.id}/${bone}`),
    });
    const siblings: Bone[] = children.get(raw.parent) ?? [];
    siblings.push(bone);
    children.set(raw.parent, siblings);
  }
  const roots: readonly Bone[] = children.get(null) ?? [];
  if (roots.length !== 1)
    throw new RangeError("An articulated rig needs one root");
  for (const node of nodes.values())
    if (node.parent !== null && !nodes.has(node.parent))
      throw new RangeError(`Missing articulated parent ${node.parent}`);
  const queue: Bone[] = [roots[0]!];
  const ordered: IPrepared<Bone>[] = [];
  for (let i: number = 0; i < queue.length; i++) {
    const bone: Bone = queue[i]!;
    ordered.push(nodes.get(bone)!);
    for (const child of children.get(bone) ?? []) queue.push(child);
  }
  if (ordered.length !== nodes.size)
    throw new RangeError("An articulated rig must be connected and acyclic");
  const resolution: readonly IPrepared<Bone>[] = couplingOrder(ordered, nodes);
  // The links a scoped read composes, by its requested set.
  const scopes: WeakMap<ReadonlySet<Bone>, ReadonlySet<Bone>> = new WeakMap();
  // An interlock must name a one-axis joint of the rig to be held by.
  for (const node of resolution) {
    const joint: IJoint = node.joint;
    if (joint.type === "fixed" || joint.type === "spherical") continue;
    if (joint.interlock === null) continue;
    if (!isScalar(nodes.get(joint.interlock.by as Bone)?.joint))
      throw new RangeError(
        `Articulated ${node.bone} is interlocked by ${joint.interlock.by}, no one-axis joint`,
      );
  }
  return {
    bones: ordered.map((node: IPrepared<Bone>): Bone => node.bone),
    read: (
      joints: ReadonlyMap<Bone, Rotation> = new Map(),
      root?: IAutoMovieTransform,
      travels: ReadonlyMap<Bone, number> = new Map(),
      only?: ReadonlySet<Bone>,
    ): ReadonlyMap<Bone, IAutoMovieTransform> => {
      // A read of some links composes them and their ancestors alone, in the
      // same parent-first order by the same expressions, so each frame is the
      // full read's (ozz's LocalToModelJob converts only the joint range its
      // `from` and `to` name; ozz-animation 744eb9d,
      // include/ozz/animation/runtime/local_to_model_job.h:86-99). The set of
      // links composed is kept for the requested set.
      let needed: ReadonlySet<Bone> | undefined;
      if (only !== undefined) {
        needed = scopes.get(only);
        if (needed === undefined) {
          const closure: Set<Bone> = new Set();
          for (const bone of only) {
            if (!nodes.has(bone))
              throw new RangeError(`No articulated bone ${bone}`);
            for (
              let at: Bone | null = bone;
              at !== null && !closure.has(at);
              at = nodes.get(at)!.parent
            )
              closure.add(at);
          }
          scopes.set(only, (needed = closure));
        }
      }
      for (const bone of joints.keys())
        if (nodes.get(bone)?.joint.type !== "spherical")
          throw new RangeError(`No spherical articulated bone ${bone}`);
      for (const bone of travels.keys())
        if (!isScalar(nodes.get(bone)?.joint))
          throw new RangeError(`No one-axis articulated bone ${bone}`);
      const values: Map<Bone, number> = resolveTravels(
        resolution,
        nodes,
        travels,
      );
      const world: Map<Bone, IAutoMovieTransform> = new Map();
      const origin: IAutoMovieTransform =
        root === undefined
          ? {
              translation: { x: 0, y: 0, z: 0 },
              rotation: { x: 0, y: 0, z: 0, w: 1 },
              scale: { x: 1, y: 1, z: 1 },
            }
          : rigid(root);
      for (const node of ordered) {
        if (needed !== undefined && !needed.has(node.bone)) continue;
        const parent: IAutoMovieTransform =
          node.parent === null ? origin : world.get(node.parent)!;
        const rotation: Rotation | undefined = joints.get(node.bone);
        const travel: number | undefined = values.get(node.bone);

        // A link given no rotation and no travel takes the same local frame
        // at every read: kept from its first such read, as Godot's
        // Skeleton3D keeps each bone's local pose until its pose is set
        // (`pose_cache_dirty`, `get_bone_pose`; godot 7c97c29,
        // scene/3d/skeleton_3d.cpp:896-936, 995). A rest motion its limit
        // refuses throws and keeps nothing, so every read refuses it.
        const unmoved: boolean =
          rotation === undefined &&
          (travel === undefined || Object.is(travel, 0));
        let still: ILocal | undefined = unmoved ? node.still : undefined;
        if (still === undefined) {
          const motion: IMotion = jointMotion(node, rotation, travel);
          still = {
            offset: AutoMovieEngineVector3.add(
              node.rest.translation,
              AutoMovieEngineQuaternion.rotateVector(
                node.rest.rotation,
                motion.translation,
              ),
            ),
            local: AutoMovieEngineQuaternion.multiply(
              node.rest.rotation,
              motion.rotation,
            ),
          };
          if (unmoved) node.still = still;
        }
        const offset: IAutoMovieVector3 = still.offset;
        const local: IAutoMovieQuaternion = still.local;

        // Finite operands can overflow during composition. Admit the actual
        // world frame before a descendant or the caller can consume it.
        world.set(
          node.bone,
          rigid({
            translation: AutoMovieEngineVector3.add(
              parent.translation,
              AutoMovieEngineQuaternion.rotateVector(parent.rotation, offset),
            ),
            rotation: AutoMovieEngineQuaternion.multiply(
              parent.rotation,
              local,
            ),
            scale: { x: 1, y: 1, z: 1 },
          }),
        );
      }
      return world;
    },
  };
}

/*
 * The three local degree coordinates, independent of a humanoid bone name.
 */
type Rotation = Pick<IAutoMovieJointPose, "flexion" | "abduction" | "twist">;

/*
 * One admitted owned link in parent-first order.
 */
interface IPrepared<Bone extends string> {
  bone: Bone;
  parent: Bone | null;
  rest: IAutoMovieTransform;
  joint: IJoint;

  /*
   * The link's local frame with no rotation and no travel, once a read has
   * composed it.
   */
  still?: ILocal;
}

/*
 * A link's offset from its parent and local rotation, both in the parent's
 * frame.
 */
interface ILocal {
  offset: IAutoMovieVector3;
  local: IAutoMovieQuaternion;
}

/*
 * An admitted joint: axes normalized, limits and couplings copied.
 */
type IJoint =
  | { type: "fixed" }
  | {
      type: "revolute" | "continuous" | "prismatic";
      axis: IAutoMovieVector3;
      limit: IAutoMovieAngleRange | null;
      coupling: IAutoMovieJointCoupling | null;
      interlock: IAutoMovieJointInterlock | null;
    }
  | {
      type: "spherical";
      axes: IAutoMovieJointAxes;
      limit: IAutoMovieJointLimitRotation;
      locked: readonly ("flexion" | "abduction" | "twist")[];
    };

/*
 * The local motion a joint adds after its rest: a translation and a rotation,
 * both in the link's rest frame.
 */
interface IMotion {
  translation: IAutoMovieVector3;
  rotation: IAutoMovieQuaternion;
}

const STILL: IMotion = {
  translation: { x: 0, y: 0, z: 0 },
  rotation: { x: 0, y: 0, z: 0, w: 1 },
};

function isScalar(joint: IJoint | undefined): boolean {
  return (
    joint !== undefined &&
    (joint.type === "revolute" ||
      joint.type === "continuous" ||
      joint.type === "prismatic")
  );
}

/*
 * Copy and admit a declared joint: unit axes, ordered ranges, coupling tables
 * with strictly increasing leaders and, when reversible, an invertible map.
 */
function prepareJoint(joint: IAutoMovieJoint, label: string): IJoint {
  if (joint.type === "fixed") return { type: "fixed" };
  if (joint.type === "spherical")
    return {
      type: "spherical",
      axes: normalizeJointAxesKinematics(
        {
          flexion: { ...joint.axes.flexion },
          abduction: { ...joint.axes.abduction },
          twist: { ...joint.axes.twist },
          ...(joint.axes.twistPlacement === undefined
            ? {}
            : { twistPlacement: joint.axes.twistPlacement }),
          ...(joint.axes.rotationOrder === undefined
            ? {}
            : { rotationOrder: joint.axes.rotationOrder }),
        },
        `${label}.axes`,
      ),
      limit: rotationLimit(joint.limit),
      locked: [...(joint.locked ?? [])],
    };
  const length: number = AutoMovieEngineVector3.length(joint.axis);
  if (length === 0)
    throw new RangeError(`Articulated ${label} needs a nonzero axis`);
  const coupling: IAutoMovieJointCoupling | null =
    joint.coupling === undefined ? null : copyCoupling(joint.coupling, label);
  return {
    type: joint.type,
    axis: AutoMovieEngineVector3.scale(joint.axis, 1 / length),
    limit: joint.type === "continuous" ? null : range(joint.limit),
    coupling,
    interlock:
      joint.interlock === undefined
        ? null
        : {
            by: joint.interlock.by,
            free: { type: "range", ...range(joint.interlock.free) },
          },
  };
}

function rotationLimit(
  limit: IAutoMovieJointLimitRotation,
): IAutoMovieJointLimitRotation {
  if (limit.type === "free") return { type: "free" };
  if (limit.type === "cone") {
    if (limit.swing < 0 || limit.swing > 180)
      throw new RangeError("A cone limit's swing lies in [0, 180] degrees");
    const twist: IAutoMovieAngleRange = range({
      type: "range",
      ...limit.twist,
    })!;
    return { type: "cone", swing: limit.swing, twist };
  }
  if (limit.type === "swing-twist")
    return {
      type: "swing-twist",
      limit: {
        twist: range({ type: "range", ...limit.limit.twist })!,
        ...(limit.limit.reach === undefined
          ? {}
          : { reach: limit.limit.reach }),
      },
    };
  const c: IAutoMovieJointLimitClinical["constraint"] = limit.constraint;
  return {
    type: "clinical",
    constraint: {
      ...c,
      flexion:
        c.flexion === null ? null : range({ type: "range", ...c.flexion }),
      abduction:
        c.abduction === null ? null : range({ type: "range", ...c.abduction }),
      twist: c.twist === null ? null : range({ type: "range", ...c.twist }),
    },
  };
}

function copyCoupling(
  coupling: IAutoMovieJointCoupling,
  label: string,
): IAutoMovieJointCoupling {
  if (coupling.type === "ratio") {
    if (coupling.reversible === true && coupling.ratio === 0)
      throw new RangeError(`Articulated ${label} reverses a zero ratio`);
    return { ...coupling };
  }
  if (coupling.type === "crankSlider") {
    if (coupling.crank <= 0)
      throw new RangeError(`Articulated ${label} needs a positive crank`);
    if (coupling.rod <= coupling.crank + Math.abs(coupling.offset ?? 0))
      throw new RangeError(
        `Articulated ${label} needs a rod longer than its crank and offset`,
      );
    return { ...coupling };
  }
  if (coupling.points.length < 2)
    throw new RangeError(`Articulated ${label} needs two table points`);
  for (let i: number = 1; i < coupling.points.length; i++) {
    if (coupling.points[i]!.leader <= coupling.points[i - 1]!.leader)
      throw new RangeError(`Articulated ${label} table leaders must increase`);
    if (coupling.reversible === true) {
      const rising: boolean =
        coupling.points[1]!.follower > coupling.points[0]!.follower;
      const step: number =
        coupling.points[i]!.follower - coupling.points[i - 1]!.follower;
      if (step === 0 || step > 0 !== rising)
        throw new RangeError(
          `Articulated ${label} reverses a table that is not strictly monotone`,
        );
    }
  }
  return {
    ...coupling,
    points: coupling.points.map(
      (
        point: IAutoMovieJointCoupling.IPoint,
      ): IAutoMovieJointCoupling.IPoint => ({
        ...point,
      }),
    ),
  };
}

/*
 * The one-axis joints in an order where every leader precedes its followers;
 * ties keep parent-first order. A leader must be a one-axis joint of the rig,
 * and a cycle of couplings is refused.
 */
function couplingOrder<Bone extends string>(
  ordered: readonly IPrepared<Bone>[],
  nodes: ReadonlyMap<Bone, IPrepared<Bone>>,
): IPrepared<Bone>[] {
  const result: IPrepared<Bone>[] = [];
  const state: Map<Bone, "visiting" | "done"> = new Map();
  function visit(node: IPrepared<Bone>): void {
    const mark: "visiting" | "done" | undefined = state.get(node.bone);
    if (mark === "done") return;
    if (mark === "visiting")
      throw new RangeError(`Articulated coupling cycle at ${node.bone}`);
    state.set(node.bone, "visiting");
    if (node.joint.type !== "fixed" && node.joint.type !== "spherical") {
      const coupling: IAutoMovieJointCoupling | null = node.joint.coupling;
      if (coupling !== null) {
        const leader: IPrepared<Bone> | undefined = nodes.get(
          coupling.leader as Bone,
        );
        if (leader === undefined || !isScalar(leader.joint))
          throw new RangeError(
            `Articulated ${node.bone} follows ${coupling.leader}, no one-axis joint`,
          );
        visit(leader);
      }
      result.push(node);
    }
    state.set(node.bone, "done");
  }
  for (const node of ordered) visit(node);
  return result;
}

/*
 * Every one-axis joint's value: given travels first, reversible followers
 * turned into their leaders' values, then couplings in dependency order, and
 * every value checked against its limit. A follower named without a reversible
 * coupling, or a leader given two different values, is refused.
 */
function resolveTravels<Bone extends string>(
  resolution: readonly IPrepared<Bone>[],
  nodes: ReadonlyMap<Bone, IPrepared<Bone>>,
  travels: ReadonlyMap<Bone, number>,
): Map<Bone, number> {
  const given: Map<Bone, number> = new Map(travels);
  for (const [bone, value] of travels) {
    const joint: IJoint = nodes.get(bone)!.joint;
    if (joint.type === "fixed" || joint.type === "spherical") continue;
    if (joint.coupling === null) continue;
    if (joint.coupling.reversible !== true)
      throw new RangeError(
        `Articulated ${bone} is coupled and cannot be set directly`,
      );
    const leader: Bone = joint.coupling.leader as Bone;
    const derived: number = invert(joint.coupling, value);
    const known: number | undefined = given.get(leader);
    if (known !== undefined && known !== derived && travels.has(leader))
      throw new RangeError(
        `Articulated ${bone} and its leader ${leader} conflict`,
      );
    given.set(leader, derived);
  }
  const values: Map<Bone, number> = new Map();
  for (const node of resolution) {
    const joint: IJoint = node.joint;
    if (joint.type === "fixed" || joint.type === "spherical") continue;
    const value: number =
      joint.coupling === null
        ? (given.get(node.bone) ?? 0)
        : apply(joint.coupling, values.get(joint.coupling.leader as Bone)!);
    if (
      joint.limit !== null &&
      (value < joint.limit.min || value > joint.limit.max)
    )
      throw new RangeError(
        `Articulated ${node.bone} value ${value} violates its declared range`,
      );
    values.set(node.bone, value);
  }
  // An interlocked joint moves only while its holder lies in its free range.
  for (const node of resolution) {
    const joint: IJoint = node.joint;
    if (joint.type === "fixed" || joint.type === "spherical") continue;
    if (joint.interlock === null || values.get(node.bone) === 0) continue;
    const held: number = values.get(joint.interlock.by as Bone) ?? 0;
    if (held < joint.interlock.free.min || held > joint.interlock.free.max)
      throw new RangeError(
        `Articulated ${node.bone} is locked: ${joint.interlock.by} at ${held} lies outside its free range`,
      );
  }
  return values;
}

/*
 * A follower's value from its leader's: the ratio with its offset, or the
 * table's linear interpolation, holding the end points beyond the table.
 */
function apply(coupling: IAutoMovieJointCoupling, leader: number): number {
  if (coupling.type === "ratio")
    return coupling.ratio * leader + (coupling.offset ?? 0);
  if (coupling.type === "crankSlider")
    return crankSliderTravel(
      coupling.crank,
      coupling.rod,
      coupling.offset ?? 0,
      (leader - (coupling.dead ?? 0)) * AutoMovieEngineQuaternion.DEG2RAD,
    );
  return interpolate(
    coupling.points.map(
      (p: IAutoMovieJointCoupling.IPoint): number => p.leader,
    ),
    coupling.points.map(
      (p: IAutoMovieJointCoupling.IPoint): number => p.follower,
    ),
    leader,
  );
}

/*
 * A crank-slider's slider, metres from its farthest place, with the crank
 * turned `turn` radians past its dead centre; r is the crank's throw, l the
 * rod's length and e the slider line's offset from the crank's axis.
 *
 * The slider's pin lies where the rod reaches the slider's line from the
 * crank pin, so with the crank at φ from that line it sits at
 * `x(φ) = r cos φ + sqrt(l² − (r sin φ − e)²)` (MuJoCo da8449a,
 * `model/slider_crank/slider_crank.xml`, Apache-2.0, closes this loop by its
 * equality constraint). It is farthest, `sqrt((l + r)² − e²)`, where crank and
 * rod are collinear, at φ0 = asin(e / (l + r)), the dead centre.
 */
function crankSliderTravel(
  r: number,
  l: number,
  e: number,
  turn: number,
): number {
  const phi: number = turn + Math.asin(e / (l + r));
  const lift: number = r * Math.sin(phi) - e;
  return (
    r * Math.cos(phi) +
    Math.sqrt(l * l - lift * lift) -
    Math.sqrt((l + r) * (l + r) - e * e)
  );
}

/*
 * A crank-slider's crank, radians past its dead centre, from its slider, on
 * the half turn from the farthest place to the nearest. The crank pin is where
 * the crank's circle about the axis meets the rod's circle about the slider's
 * pin S = (x, e): with d = |S| and α its angle,
 * cos(φ − α) = (r² + d² − l²) / (2 r d), and that half turn takes φ − α in
 * [0, π].
 */
function crankSliderTurn(
  r: number,
  l: number,
  e: number,
  slider: number,
): number {
  const far: number = Math.sqrt((l + r) * (l + r) - e * e);
  const x: number = slider + far;
  const d: number = Math.hypot(x, e);
  const cosine: number = (r * r + d * d - l * l) / (2 * r * d);
  // A slider within its stroke gives a cosine within ±1 in exact arithmetic.
  // The expression's few roundings can carry a dead centre's ±1 a few units
  // of the last place past it, so only a cosine beyond that rounding lies
  // outside the stroke.
  if (Math.abs(cosine) - 1 > 8 * Number.EPSILON)
    throw new RangeError(
      `Crank-slider value ${slider} lies outside its stroke [${
        Math.sqrt((l - r) * (l - r) - e * e) - far
      }, 0]`,
    );
  return (
    Math.atan2(e, x) +
    Math.acos(Math.min(1, Math.max(-1, cosine))) -
    Math.asin(e / (l + r))
  );
}

/*
 * The leader's value from a reversible follower's: the inverse ratio, or the
 * table read backward along its strictly monotone outputs.
 */
function invert(coupling: IAutoMovieJointCoupling, follower: number): number {
  if (coupling.type === "ratio")
    return (follower - (coupling.offset ?? 0)) / coupling.ratio;
  if (coupling.type === "crankSlider")
    return (
      crankSliderTurn(
        coupling.crank,
        coupling.rod,
        coupling.offset ?? 0,
        follower,
      ) /
        AutoMovieEngineQuaternion.DEG2RAD +
      (coupling.dead ?? 0)
    );
  const leaders: number[] = coupling.points.map(
    (p: IAutoMovieJointCoupling.IPoint): number => p.leader,
  );
  const followers: number[] = coupling.points.map(
    (p: IAutoMovieJointCoupling.IPoint): number => p.follower,
  );
  // A decreasing table reads as an increasing one with both columns reversed.
  return followers[0]! < followers[followers.length - 1]!
    ? interpolate(followers, leaders, follower)
    : interpolate([...followers].reverse(), [...leaders].reverse(), follower);
}

/*
 * Piecewise-linear interpolation over strictly increasing abscissae, holding
 * the first and last ordinates outside them.
 */
function interpolate(xs: number[], ys: number[], x: number): number {
  if (x <= xs[0]!) return ys[0]!;
  const last: number = xs.length - 1;
  if (x >= xs[last]!) return ys[last]!;
  let i: number = 1;
  while (xs[i]! < x) i++;
  const share: number = (x - xs[i - 1]!) / (xs[i]! - xs[i - 1]!);
  return ys[i - 1]! + (ys[i]! - ys[i - 1]!) * share;
}

/*
 * A non-root link's joint motion from its inputs, after checking a spherical
 * joint's limit and locks.
 */
function jointMotion<Bone extends string>(
  node: IPrepared<Bone>,
  rotation: Rotation | undefined,
  travel: number | undefined,
): IMotion {
  const joint: IJoint = node.joint;
  if (joint.type === "fixed") return STILL;
  if (joint.type === "spherical") {
    const angles: Rotation =
      rotation === undefined
        ? { flexion: null, abduction: null, twist: null }
        : {
            flexion: rotation.flexion,
            abduction: rotation.abduction,
            twist: rotation.twist,
          };
    for (const axis of joint.locked)
      if ((angles[axis] ?? 0) !== 0)
        throw new RangeError(`Articulated ${node.bone}.${axis} is locked`);
    const turn: IAutoMovieQuaternion = jointToQuaternionOnBasisKinematicsJointRotation.run(
      angles,
      joint.axes,
    );
    admitRotation(node.bone, joint.limit, joint.axes, angles, turn);
    return { translation: STILL.translation, rotation: turn };
  }
  const value: number = travel ?? 0;
  if (joint.type === "prismatic")
    return {
      translation: AutoMovieEngineVector3.scale(joint.axis, value),
      rotation: STILL.rotation,
    };
  return {
    translation: STILL.translation,
    rotation: AutoMovieEngineQuaternion.fromAxisAngle(joint.axis, value),
  };
}

/*
 * A spherical joint's limit. Clinical: each box holds its axis (a null box
 * makes the axis immobile) and, when declared, the combined swing cap
 * 2·acos(cos(f/2)·cos(a/2)). Cone and swing-twist: the swing-twist
 * decomposition about the joint's twist axis (Dobrowolski 2015), the swing
 * angle within the cone or reach and the twist within its interval.
 */
function admitRotation(
  bone: string,
  limit: IAutoMovieJointLimitRotation,
  axes: IAutoMovieJointAxes,
  angles: Rotation,
  turn: IAutoMovieQuaternion,
): void {
  if (limit.type === "free") return;
  if (limit.type === "clinical") {
    const c: IAutoMovieJointLimitClinical["constraint"] = limit.constraint;
    for (const axis of ["flexion", "abduction", "twist"] as const) {
      const value: number = angles[axis] ?? 0;
      const allowed: IAutoMovieAngleRange | null = c[axis];
      if (
        allowed === null
          ? value !== 0
          : value < allowed.min || value > allowed.max
      )
        throw new RangeError(
          `Articulated ${bone}.${axis} violates its declared range`,
        );
    }
    if (c.swingDeg !== undefined && c.swingDeg !== null) {
      const half: number = Math.PI / 360;
      const swing: number =
        (2 *
          Math.acos(
            Math.min(
              1,
              Math.cos((angles.flexion ?? 0) * half) *
                Math.cos((angles.abduction ?? 0) * half),
            ),
          ) *
          180) /
        Math.PI;
      if (swing > c.swingDeg)
        throw new RangeError(`Articulated ${bone} swings past its cap`);
    }
    return;
  }
  const { swing, twist } = swingTwist(turn, axes.twist);
  const reach: number =
    limit.type === "cone" ? limit.swing : (limit.limit.reach ?? 180);
  const interval: IAutoMovieAngleRange =
    limit.type === "cone" ? limit.twist : limit.limit.twist;
  if (swing > reach)
    throw new RangeError(`Articulated ${bone} swings past its limit`);
  if (twist < interval.min || twist > interval.max)
    throw new RangeError(`Articulated ${bone} twists past its limit`);
}

/*
 * Swing and twist angles, degrees, of a rotation about a unit twist axis: the
 * twist is the rotation's projection onto the axis, the swing what remains.
 */
function swingTwist(
  q: IAutoMovieQuaternion,
  axis: IAutoMovieVector3,
): { swing: number; twist: number } {
  const along: number = q.x * axis.x + q.y * axis.y + q.z * axis.z;
  const norm: number = Math.hypot(along, q.w);
  if (norm === 0) return { swing: 180, twist: 0 };
  const tw: number = q.w / norm;
  const ta: number = along / norm;
  // The swing's scalar part is the scalar part of q · twist⁻¹.
  const swingW: number = q.w * tw + along * ta;
  let twist: number = (2 * Math.atan2(ta, tw) * 180) / Math.PI;
  if (twist > 180) twist -= 360;
  if (twist <= -180) twist += 360;
  return {
    swing: (2 * Math.acos(Math.min(1, Math.abs(swingW))) * 180) / Math.PI,
    twist,
  };
}

/*
 * Admit source or composed rigid data before normalizing its nonzero
 * quaternion.
 */
function rigid(raw: IAutoMovieTransform): IAutoMovieTransform {
  const point: IAutoMovieTransform["translation"] = raw.translation;
  const turn: IAutoMovieQuaternion = raw.rotation;
  const translation: IAutoMovieTransform["translation"] = {
    x: point.x,
    y: point.y,
    z: point.z,
  };
  const rotation: IAutoMovieQuaternion = {
    x: turn.x,
    y: turn.y,
    z: turn.z,
    w: turn.w,
  };
  for (const axis of ["x", "y", "z"] as const)
    if (raw.scale[axis] !== 1)
      throw new RangeError("Articulated transforms need unit scale");
  if (
    Math.max(
      Math.abs(rotation.x),
      Math.abs(rotation.y),
      Math.abs(rotation.z),
      Math.abs(rotation.w),
    ) === 0
  )
    throw new RangeError("Articulated rotations need a nonzero quaternion");
  return {
    translation,
    rotation: AutoMovieEngineQuaternion.normalize(rotation),
    scale: { x: 1, y: 1, z: 1 },
  };
}

/*
 * Copy an ordered interval; either end may be infinite.
 */
function range(raw: IAutoMovieJointLimitRange): IAutoMovieAngleRange {
  if (raw.min > raw.max)
    throw new RangeError("Articulated limits need ordered endpoints");
  return { min: raw.min, max: raw.max };
}
