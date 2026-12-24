import {
  AutoMovieGeometryMatrix4,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRotationOperations,
  AutoMovieGeometryTwoBoneReachOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import {
  IAutoMovieIKDriver,
  IAutoMovieMatrix4,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { blendVector } from "../../animation-channels/blendVector";

import { readWorld } from "./readWorld";
import { recompose } from "./recompose";
import { validateInfluence } from "./validateInfluence";

const compose = AutoMovieGeometryMatrix4.compose;
const decompose = AutoMovieGeometryMatrix4.decompose;
const position = AutoMovieGeometryMatrix4.position;
const multiply = AutoMovieGeometryQuaternion.multiply;
const prepareAxisAngle = AutoMovieGeometryQuaternion.prepareAxisAngle;
const prepareSlerp = AutoMovieGeometryQuaternion.prepareSlerp;
const rotateVector = AutoMovieGeometryQuaternion.rotateVector;
const shortestArcBetween = AutoMovieGeometryRotationOperations.shortestArcBetween;
const add = AutoMovieGeometryVector3.add;
const cross = AutoMovieGeometryVector3.cross;
const length = AutoMovieGeometryVector3.length;
const normalize = AutoMovieGeometryVector3.normalize;
const scale = AutoMovieGeometryVector3.scale;
const subtract = AutoMovieGeometryVector3.subtract;

/**
 * Bend a root, mid and tip chain analytically so its tip reaches the goal.
 *
 * The law of cosines places the mid joint in the plane of the pole node, or of
 * the current bend without one. A goal out of reach gives the pose nearest to
 * it, straight or folded. Positions and shortest-arc rotations blend by
 * influence, the root keeps its place, and the tip subtree recomposes.
 *
 * @returns Metres from the solved tip to the goal, before the influence blends.
 */
export function applyTwoBoneIK(
  d: IAutoMovieIKDriver,
  world: Map<string, number[]>,
  localById: Map<string, IAutoMovieTransform>,
  childrenById: Map<string, string[]>,
): number {
  validateInfluence("two-bone IK", d.influence);
  const rootId: string = d.chain[0]!;
  const midId: string = d.chain[1]!;
  const tipId: string = d.chain[2]!;
  const rootM: number[] = readWorld(world, rootId, "two-bone IK root");
  const midM: number[] = readWorld(world, midId, "two-bone IK mid");
  const tipM: number[] = readWorld(world, tipId, "two-bone IK tip");
  const rootP: IAutoMovieVector3 = position(rootM);
  const midP: IAutoMovieVector3 = position(midM);
  const tipP: IAutoMovieVector3 = position(tipM);
  const goalP: IAutoMovieVector3 = position(
    readWorld(world, d.goal, "two-bone IK goal"),
  );

  const upper: IAutoMovieVector3 = subtract(midP, rootP);
  const lower: IAutoMovieVector3 = subtract(tipP, midP);
  const l1: number = length(upper);
  const l2: number = length(lower);
  if (l1 <= 0)
    throw new Error(
      `world driver two-bone IK upper bone length must be > 0, but was ${l1}`,
    );
  if (l2 <= 0)
    throw new Error(
      `world driver two-bone IK lower bone length must be > 0, but was ${l2}`,
    );

  const toGoal: IAutoMovieVector3 = subtract(goalP, rootP);
  const goalLen: number = length(toGoal);
  const reach: number = clamp(
    goalLen,
    Math.abs(l1 - l2),
    l1 + l2,
  );
  const dir: IAutoMovieVector3 =
    goalLen < 1e-8 ? normalize(upper) : scale(toGoal, 1 / goalLen);

  // Bend plane: from the pole (when one is wired) else the limb's current bend.
  const poleRef: IAutoMovieVector3 =
    d.pole !== null && d.pole.node !== null
      ? subtract(
          position(readWorld(world, d.pole.node, "two-bone IK pole")),
          rootP,
        )
      : upper;
  let axis: IAutoMovieVector3 = cross(dir, poleRef);
  if (length(axis) < 1e-8) axis = anyPerp(dir);
  if (d.pole !== null && d.pole.angle !== 0)
    axis = rotateVector(
      prepareAxisAngle(dir)(d.pole.angle),
      axis,
    );
  axis = normalize(axis);

  const solved = AutoMovieGeometryTwoBoneReachOperations.prepareSolveTwoBoneIK(
    l1,
    l2,
  )(reach);
  const bend: IAutoMovieQuaternion = prepareAxisAngle(axis)(solved.lift);
  const newMid: IAutoMovieVector3 = add(
    rootP,
    scale(rotateVector(bend, dir), l1),
  );
  const newTip: IAutoMovieVector3 = add(rootP, scale(dir, reach));

  const rootDelta: IAutoMovieQuaternion = shortestArcBetween(
    normalize(upper),
    normalize(subtract(newMid, rootP)),
  );
  const midDelta: IAutoMovieQuaternion = shortestArcBetween(
    normalize(lower),
    normalize(subtract(newTip, newMid)),
  );
  const rootDec: IAutoMovieMatrix4.IDecomposeResult =
    decompose(rootM);
  const midDec: IAutoMovieMatrix4.IDecomposeResult =
    decompose(midM);
  const tipDec: IAutoMovieMatrix4.IDecomposeResult =
    decompose(tipM);
  const t: number = d.influence;

  world.set(
    rootId,
    compose(
      rootP,
      prepareSlerp(
        rootDec.rotation,
        multiply(rootDelta, rootDec.rotation),
      )(t),
      rootDec.scale,
    ),
  );
  world.set(
    midId,
    compose(
      blendVector(midP, newMid, t),
      prepareSlerp(
        midDec.rotation,
        multiply(midDelta, midDec.rotation),
      )(t),
      midDec.scale,
    ),
  );
  world.set(
    tipId,
    compose(blendVector(tipP, newTip, t), tipDec.rotation, tipDec.scale),
  );
  recompose(tipId, world, localById, childrenById);
  return length(subtract(goalP, newTip));
}

function clamp(x: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, x));
}

/**
 * Some unit vector perpendicular to `v` (for a straight limb's free bend).
 */
function anyPerp(v: IAutoMovieVector3): IAutoMovieVector3 {
  const c: IAutoMovieVector3 = cross(v, {
    x: 0,
    y: 1,
    z: 0,
  });
  return length(c) > 1e-6
    ? normalize(c)
    : normalize(cross(v, { x: 1, y: 0, z: 0 }));
}
