import type {
  AutoMovieSkinHelperBone,
  AutoMovieSkinJoint,
  IAutoMovieHelperBone,
  IAutoMovieHelperFloor,
  IAutoMovieHelperPose,
  IAutoMoviePose,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IJointComposer } from "../kinematics/joint-rotation/IJointComposer";
import { prepareJointToQuaternion } from "../pose-resolution/prepareJointToQuaternion";
import {
  DEG2RAD,
  identity,
  inverse,
  multiply,
  rotateVector,
} from "../rotation/quaternion";
import { RAD2DEG } from "../rotation/quaternion/RAD2DEG";
import { clampHelperAngle } from "./clampHelperAngle";
import { findLastHelperPose } from "./findLastHelperPose";

/**
 * Prepare the stop of a chain of helpers on a floor and under a ceiling.
 *
 * From the first helper on, a joint that slid too low rises along the normal,
 * and a flexion that carries the next joint too low turns back to the angle at
 * which that joint comes to its clearance. The height of the next joint is
 * `A + B cos(flexion) + C sin(flexion)`, so the angle has a closed form.
 *
 * A skinned point blends several joints and can stay lower than they are. A
 * rise `d` of the first helper raises a point by `d` times the share `s` of the
 * helpers in it, so the greatest `deficit / s` over the points clears them all.
 * The remaining share rides the joint that carries the plane and stays at its
 * rest height, which is no deficit, so a small `s` never makes the rise large.
 * A rise keeps the point's place along the plane, so one step also clears a
 * relief.
 *
 * Under a ceiling the helpers move from rest toward their pose, lying on the
 * floor, and halt at the last share of the way at which each point stays clear
 * or no deeper than the joints alone put it. A point that the helpers carry by
 * less than half goes with the joint, and halting them would not hold it. Steps back from the full pose
 * bracket that share and halving narrows it.
 *
 * The floor is continuous in the pose, and the rest pose is unchanged. A halt
 * is continuous while its opening stays the last one on the way.
 *
 * @param helpers The skeleton's helpers, parents before children.
 * @param floor The floor, its ceiling, its chain and its points.
 * @param seatOf Turn and slide of the joint that carries the floor, from its rest
 *   (`prepareFloorSeat`). The ceiling needs it.
 * @returns The stop of a pose's helpers. It returns the array itself when
 *   nothing stops, else a copy.
 * @reference pixiv three-vrm 52e0060 (MIT),
 *   `packages/three-vrm-springbone/src/VRMSpringBoneJoint.ts` `_collision` and
 *   `VRMSpringBoneColliderShapePlane.ts`: from the root on, each joint's far end
 *   leaves the plane by its radius and keeps its bone's length.
 * @reference Jolt Physics v5.2.0 (MIT),
 *   `Jolt/Physics/Collision/Shape/HeightFieldShape.h`: a surface as heights on a
 *   square grid.
 * @reference Box2D v2.4.1 (MIT), `src/collision/b2_time_of_impact.cpp`
 *   `b2TimeOfImpact`: the share of a sweep at which two shapes meet, found by
 *   root finding on their separation.
 */
export function prepareHelperFloor(
  helpers: readonly IAutoMovieHelperBone[],
  floor: IAutoMovieHelperFloor,
  seatOf: (
    placed: readonly IAutoMovieHelperPose[], pose: Pick<IAutoMoviePose, "joints">,
  ) => Pick<IAutoMovieTransform, "rotation" | "translation"> = (): typeof SEATED => SEATED,
): (
  placed: IAutoMovieHelperPose[],
  pose?: Pick<IAutoMoviePose, "joints">,
) => IAutoMovieHelperPose[] {
  const { chain, end, points, ceiling } = floor;
  const normal: IAutoMovieVector3 = unit(floor.normal);
  const under: ISurface = prepareSurface(floor);
  const over: ISurface | null = ceiling === undefined
    ? null
    : prepareSurface(ceiling);

  // The joint that carries the plane has slot 0. Its frame is the frame of
  // every vector here.
  const slots: Map<AutoMovieSkinJoint, number> = new Map();
  const governed: IGoverned[] = [];
  const first: AutoMovieSkinHelperBone = chain[0]!.bone;
  for (const helper of helpers) {
    if (helper.bone === first) slots.set(helper.parent, 0);
    else if (!slots.has(helper.parent) || slots.get(helper.parent) === 0)
      continue;
    governed.push({
      helper,
      parent: slots.get(helper.parent)!,
      compose: prepareJointToQuaternion(helper.axes),
    });
    slots.set(helper.bone, governed.length);
  }
  const heights: Float64Array = new Float64Array(governed.length + 1);
  const ups: IAutoMovieVector3[] = [
    normal,
    ...governed.map((): IAutoMovieVector3 => normal),
  ];
  const frames: IFrame[] = [
    { position: { x: 0, y: 0, z: 0 }, rotation: identity() },
  ];

  /** Frame of a helper on its parent's, with its height and normal. */
  function place(
    slot: number,
    turn: IAutoMovieQuaternion | null,
    slide: IAutoMovieVector3 | null,
  ): void {
    const { helper, parent }: IGoverned = governed[slot - 1]!;
    const { position, rotation }: IFrame = frames[parent]!;
    const rest: IAutoMovieQuaternion = multiply(rotation, helper.rest.rotation);
    const frame: IFrame = {
      position: add(
        position,
        rotateVector(
          rotation,
          slide === null
            ? helper.rest.translation
            : add(helper.rest.translation, slide),
        ),
      ),
      rotation: turn === null ? rest : multiply(rest, turn),
    };
    frames[slot] = frame;
    heights[slot] = dot(normal, frame.position) - floor.offset;
    ups[slot] = rotateVector(inverse(frame.rotation), normal);
  }
  heights[0] = -floor.offset;
  for (let slot = 1; slot <= governed.length; ++slot) place(slot, null, null);

  // A height is read from a joint's own frame and from its parent's. The lower
  // reading at rest bounds the clearance, so rounding never moves a resting joint.
  const links: readonly ILink[] = chain.map(({ bone, clearance }): ILink => {
    const slot: number = slots.get(bone)!;
    const { helper, parent }: IGoverned = governed[slot - 1]!;
    return {
      slot,
      clearance: Math.min(
        clearance,
        heights[slot]!,
        heights[parent]! + dot(ups[parent]!, helper.rest.translation),
      ),
    };
  });
  const last: number = links.at(-1)!.slot;
  const tail: IAutoMovieVector3 = rotateVector(
    inverse(frames[last]!.rotation),
    subtract(end.position, frames[last]!.position),
  );
  const tailClearance: number = Math.min(
    end.clearance,
    heights[last]! + dot(ups[last]!, tail),
  );

  // Each influence keeps the point's place in the joint's frame and its weight.
  const starts: Int32Array = new Int32Array(points.length + 1);
  points.forEach(({ joints }, i): void => {
    starts[i + 1] = starts[i]! + joints.length;
  });
  const carriers: Int32Array = new Int32Array(starts[points.length]!);
  const arms: Float64Array = new Float64Array(4 * carriers.length);
  const limits: Float64Array = new Float64Array(points.length);
  const shares: Float64Array = new Float64Array(points.length);
  points.forEach(({ position, joints, weights }, i): void => {
    joints.forEach((joint, k): void => {
      const slot: number = slots.get(joint)!;
      const at: number = starts[i]! + k;
      const { x, y, z } = rotateVector(
        inverse(frames[slot]!.rotation),
        subtract(position, frames[slot]!.position),
      );
      carriers[at] = slot;
      arms.set([x, y, z, weights[k]!], 4 * at);
      if (slot !== 0) shares[i] = shares[i]! + weights[k]!;
    });
  });
  const places: Float64Array = new Float64Array(3 * points.length);
  skin();
  for (let i = 0; i < points.length; ++i)
    limits[i] = Math.min(0, under(places, 3 * i));
  const resting: Float64Array = places.slice();

  /** Place the points on the joints' frames. */
  function skin(): void {
    const turns: Float64Array[] = frames.map(({ rotation }) =>
      axesOf(rotation),
    );
    for (let i = 0; i < points.length; ++i) {
      let [x, y, z] = [0, 0, 0];
      for (let at = starts[i]!; at < starts[i + 1]!; ++at) {
        const slot: number = carriers[at]!;
        const { position }: IFrame = frames[slot]!;
        const m: Float64Array = turns[slot]!;
        const [a, b, c, weight] = [
          arms[4 * at]!,
          arms[4 * at + 1]!,
          arms[4 * at + 2]!,
          arms[4 * at + 3]!,
        ];
        x += weight * (position.x + m[0]! * a + m[1]! * b + m[2]! * c);
        y += weight * (position.y + m[3]! * a + m[4]! * b + m[5]! * c);
        z += weight * (position.z + m[6]! * a + m[7]! * b + m[8]! * c);
      }
      places[3 * i] = x;
      places[3 * i + 1] = y;
      places[3 * i + 2] = z;
    }
  }

  return (
    placed: IAutoMovieHelperPose[], pose: Pick<IAutoMoviePose, "joints"> = STILL,
  ): IAutoMovieHelperPose[] => {
    const asked: readonly (IAutoMovieHelperPose | undefined)[] = governed.map(
      ({ helper }): IAutoMovieHelperPose | undefined => placed[findLastHelperPose(placed, helper.bone)],
    );
    if (asked.every((helper) => helper === undefined)) return placed;
    const full: ILaid = lie(asked);
    if (over === null) return write(placed, full);

    // The ceiling stands still while the joint turns and slides under it.
    const { rotation, translation: { x: ahead, y: aloft, z: aside } } = seatOf(
      placed,
      pose,
    );
    const turn: Float64Array = axesOf(rotation);
    const slide: readonly number[] = [ahead, aloft, aside];
    const moved: Float64Array = new Float64Array(3);
    const clear = (from: Float64Array, i: number): number => {
      const [x, y, z] = [from[3 * i]!, from[3 * i + 1]!, from[3 * i + 2]!];
      for (let k = 0; k < 3; ++k)
        moved[k] = slide[k]! + turn[3 *
        k]! * x + turn[3 * k +
        1]! * y + turn[3 * k +
        2]! * z;
      return over(moved, 0);
    };
    const passes = (): boolean => {
      for (let i = 0; i < points.length; ++i) {
        if (shares[i]! < HELD) continue;
        const gap: number = clear(places, i);
        if (gap < 0 && gap < clear(resting, i)) return true;
      }
      return false;
    };
    if (!passes()) return write(placed, full);
    const share = (part: number): ILaid => lie(
      asked.map((helper) => helper && scaleHelper(helper, part)),
    );
    let blocked: number = 1;
    let open: number = 1;
    let halted: ILaid;
    do {
      blocked = open;
      open = Math.max(0, open - 1 / STEPS);
      halted = share(open);
    } while (open > 0 && passes());
    for (let i = 0; i < HALVINGS; ++i) {
      const middle: number = (open + blocked) / 2;
      const next: ILaid = share(middle);
      if (passes()) blocked = middle;
      else [open, halted] = [middle, next];
    }
    asked.forEach((helper, i): void => {
      if (helper !== undefined) halted.changed.add(i + 1);
    });
    return write(placed, halted);
  };

  /** Lay a pose on the floor and place its points. */
  function lie(asked: readonly (IAutoMovieHelperPose | undefined)[]): ILaid {
    const poses: (IAutoMovieHelperPose | undefined)[] = [...asked];
    const changed: Set<number> = new Set();
    function change(slot: number, edit: Partial<IAutoMovieHelperPose>): void {
      poses[slot - 1] = {
        bone: governed[slot - 1]!.helper.bone, flexion: null, abduction: null, twist: null,
        ...poses[slot - 1], ...edit,
      };
      changed.add(slot);
    }
    /** Slide a helper along the normal. */
    function raise(slot: number, rise: number): void {
      const along: IAutoMovieVector3 = scale(
        ups[governed[slot - 1]!.parent]!,
        rise,
      );
      change(slot, {
        translation: add(poses[slot - 1]?.translation ?? ZERO, along),
      });
    }
    function settle(slot: number): void {
      const pose: IAutoMovieHelperPose | undefined = poses[slot - 1];
      place(
        slot,
        pose === undefined ? null : governed[slot - 1]!.compose(pose),
        pose?.translation ?? null,
      );
    }

    links.forEach(({ slot, clearance }, i): void => {
      settle(slot);
      if (heights[slot]! < clearance) {
        raise(slot, clearance - heights[slot]!);
        settle(slot);
      }
      const { helper, parent, compose }: IGoverned = governed[slot - 1]!;
      const next: ILink | undefined = links[i + 1];
      const need: number = next === undefined ? tailClearance : next.clearance;
      const arm: IAutoMovieVector3 = next === undefined
        ? tail
        : add(governed[next.slot - 1]!.helper.rest.translation, poses[next.slot - 1]?.translation ?? ZERO);
      if (heights[slot]! + dot(ups[slot]!, arm) >= need) return;
      const pose: IAutoMovieHelperPose = poses[slot - 1] ?? { bone: helper.bone, flexion: null, abduction: null, twist: null };
      // Three angles give the constant, the cosine and the sine term, whatever
      // the order in which the helper composes its axes.
      const up: IAutoMovieVector3 = rotateVector(inverse(multiply(frames[parent]!.rotation, helper.rest.rotation)), normal);
      const [level, quarter, back] = [0, 90, 180].map((flexion): number =>
        dot(up, rotateVector(compose({ ...pose, flexion }), arm))) as [number, number, number];
      const middle: number = (level + back) / 2;
      const cosine: number = (level - back) / 2;
      const sine: number = quarter - middle;
      const reach: number = Math.hypot(cosine, sine);
      if (reach === 0) return;
      // Of the two angles at the clearance, take the one nearer to the pose.
      const peak: number = Math.atan2(sine, cosine);
      const half: number = Math.acos(Math.min(1, (need - heights[slot]! - middle) / reach));
      const flexion: number = (pose.flexion ?? 0) * DEG2RAD;
      const away: number = flexion - peak - 2 * Math.PI * Math.round((flexion - peak) / (2 * Math.PI));
      const stopped: number = flexion - away + (away < 0 ? -half : half);
      change(slot, { flexion: clampHelperAngle(stopped * RAD2DEG, helper.constraint.flexion) });
      settle(slot);
    });

    for (let slot = 1; slot <= governed.length; ++slot) settle(slot);
    skin();
    let rise: number = 0;
    for (let i = 0; i < points.length; ++i)
      if (shares[i] !== 0)
        rise = Math.max(rise, (limits[i]! - under(places, 3 * i)) / shares[i]!);
    if (rise > 0) {
      raise(links[0]!.slot, rise);
      for (let i = 0; i < points.length; ++i) {
        places[3 * i] = places[3 * i]! + shares[i]! * rise * normal.x;
        places[3 * i + 1] = places[3 * i + 1]! + shares[i]! * rise * normal.y;
        places[3 * i + 2] = places[3 * i + 2]! + shares[i]! * rise * normal.z;
      }
    }
    return { poses, changed };
  }

  function write(
    placed: IAutoMovieHelperPose[],
    { poses, changed }: ILaid,
  ): IAutoMovieHelperPose[] {
    if (changed.size === 0) return placed;
    const stopped: IAutoMovieHelperPose[] = [...placed];
    for (const slot of changed) {
      const pose: IAutoMovieHelperPose = poses[slot - 1]!;
      const at: number = findLastHelperPose(stopped, pose.bone);
      if (at < 0) stopped.push(pose);
      else stopped[at] = pose;
    }
    return stopped;
  }
}

/** A pose lying on the floor, and the slots of the helpers that it changed. */
interface ILaid {
  readonly poses: readonly (IAutoMovieHelperPose | undefined)[];
  readonly changed: Set<number>;
}

/** Distance from a surface to the point at an offset of an array of places. */
type ISurface = (places: Float64Array, offset: number) => number;

function prepareSurface(
  { normal: out, offset, relief }: Pick<IAutoMovieHelperFloor, "normal" | "offset" | "relief">,
): ISurface {
  const normal: IAutoMovieVector3 = unit(out);
  const plane: ISurface = (p, i) => normal.x * p[i]! + normal.y * p[i +
    1]! + normal.z * p[i +
    2]! -
    offset;
  if (relief === undefined) return plane;
  const { corner, step, columns, heights } = relief;
  const u: IAutoMovieVector3 = scale(
    unit(subtract(relief.along, scale(normal, dot(relief.along, normal)))),
    1 / step,
  );
  const v: IAutoMovieVector3 = cross(normal, u);
  const [startU, startV] = [dot(corner, u), dot(corner, v)];
  const [lastU, lastV] = [columns - 1, heights.length / columns - 1];
  return (p, i): number => {
    const a: number = Math.max(
      0,
      Math.min(lastU, u.x * p[i]! + u.y * p[i + 1]! + u.z * p[i + 2]! - startU),
    );
    const b: number = Math.max(
      0,
      Math.min(lastV, v.x * p[i]! + v.y * p[i + 1]! + v.z * p[i + 2]! - startV),
    );
    const column: number = Math.min(lastU - 1, Math.floor(a));
    const row: number = Math.min(lastV - 1, Math.floor(b));
    const at: number = columns * row + column;
    const near: number = heights[at]! +
      (a -
      column) * (heights[at +
      1]! -
      heights[at]!);
    const far: number = heights[at +
      columns]! +
      (a -
      column) * (heights[at +
      columns +
      1]! -
      heights[at +
      columns]!);
    return plane(p, i) - near - (b - row) * (far - near);
  };
}

/** A share of a helper's way from rest. */
function scaleHelper(
  helper: IAutoMovieHelperPose,
  share: number,
): IAutoMovieHelperPose {
  const part = (angle: number | null): number | null => (angle === null
    ? null
    : angle * share);
  return {
    ...helper,
    flexion: part(helper.flexion),
    abduction: part(helper.abduction),
    twist: part(helper.twist),
    ...(helper.translation ? { translation: scale(helper.translation, share) } : {}),
    ...(helper.scale
      ? { scale: {
          x: 1 + share * (helper.scale.x - 1), y: 1 + share * (helper.scale.y - 1), z: 1 + share * (helper.scale.z - 1),
        } }
      : {}),
  };
}

/** Rows of the matrix of a unit quaternion. */
function axesOf(q: IAutoMovieQuaternion): Float64Array {
  const [x, y, z] = [
    rotateVector(q, { x: 1, y: 0, z: 0 }),
    rotateVector(q, { x: 0, y: 1, z: 0 }),
    rotateVector(q, { x: 0, y: 0, z: 1 }),
  ] as const;
  return Float64Array.of(x.x, y.x, z.x, x.y, y.y, z.y, x.z, y.z, z.z);
}

/** Steps back from the full pose, each 1/16 of the way, that look for an opening. */
const STEPS: number = 16;

/** Halvings of the last step. They leave 1/4,096 of the way. */
const HALVINGS: number = 8;

/** Least share of the helpers in a point that the ceiling stops. */
const HELD: number = 0.5;

const STILL: Pick<IAutoMoviePose, "joints"> = { joints: [] };

/** A joint at its rest place. */
const SEATED: Pick<IAutoMovieTransform, "rotation" | "translation"> = {
  rotation: identity(),
  translation: { x: 0, y: 0, z: 0 },
};

interface IGoverned {
  readonly helper: IAutoMovieHelperBone;
  readonly parent: number;
  readonly compose: IJointComposer;
}

interface IFrame {
  readonly position: IAutoMovieVector3;
  readonly rotation: IAutoMovieQuaternion;
}

interface ILink {
  readonly slot: number;
  readonly clearance: number;
}

const ZERO: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

function add(a: IAutoMovieVector3, b: IAutoMovieVector3): IAutoMovieVector3 {
  return { x: a.x + b.x, y: a.y + b.y, z: a.z + b.z };
}

function subtract(
  a: IAutoMovieVector3,
  b: IAutoMovieVector3,
): IAutoMovieVector3 {
  return { x: a.x - b.x, y: a.y - b.y, z: a.z - b.z };
}

function scale(v: IAutoMovieVector3, factor: number): IAutoMovieVector3 {
  return { x: v.x * factor, y: v.y * factor, z: v.z * factor };
}

function unit(v: IAutoMovieVector3): IAutoMovieVector3 {
  return scale(v, 1 / Math.hypot(v.x, v.y, v.z));
}

function cross(a: IAutoMovieVector3, b: IAutoMovieVector3): IAutoMovieVector3 {
  return {
    x: a.y * b.z - a.z * b.y,
    y: a.z * b.x - a.x * b.z,
    z: a.x * b.y - a.y * b.x,
  };
}

function dot(a: IAutoMovieVector3, b: IAutoMovieVector3): number {
  return a.x * b.x + a.y * b.y + a.z * b.z;
}
