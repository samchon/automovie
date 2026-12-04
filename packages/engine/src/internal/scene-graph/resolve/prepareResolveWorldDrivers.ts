import {
  IAutoMovieAimDriver,
  IAutoMovieDriver,
  IAutoMovieIKDriver,
  IAutoMovieParentDriver,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { blendVector } from "../../animation-channels/blendVector";
import { AutoMovieEngineMath } from "../../../math/AutoMovieEngineMath";
import { AutoMovieEngineMatrix4 } from "../../../math/AutoMovieEngineMatrix4";
import { AutoMovieEngineQuaternion } from "../../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../../math/AutoMovieEngineVector3";
import { applyIterativeIK } from "./applyIterativeIK";
import { readWorld } from "./readWorld";
import { recompose } from "./recompose";
import { validateInfluence } from "./validateInfluence";

export function prepareResolveWorldDrivers(
  drivers: readonly IAutoMovieDriver[],
  childrenById: Map<string, string[]>,
): (
  world: Map<string, number[]>,
  localById: Map<string, IAutoMovieTransform>,
) => IAutoMovieDriver[] {
  type Drive = (
    world: Map<string, number[]>,
    localById: Map<string, IAutoMovieTransform>,
  ) => void;
  const read: Drive[] = [];
  const deferred: IAutoMovieDriver[] = [];
  for (const d of drivers)
    if (d.type === "aim")
      read.push((world, local) => applyAim(d, world, local, childrenById));
    else if (d.type === "parent")
      read.push((world, local) => applyParent(d, world, local, childrenById));
    else if (d.type === "ik" && d.solver === "twoBone" && d.chain.length === 3)
      read.push((world, local) => applyTwoBoneIK(d, world, local, childrenById));
    else if (d.type === "ik" && (d.solver === "ccd" || d.solver === "fabrik"))
      read.push((world, local) => applyIterativeIK(d, world, local, childrenById));
    else deferred.push(d);
  return (world, local) => {
    for (const drive of read) drive(world, local);
    return [...deferred];
  };
}

function applyAim(
  d: IAutoMovieAimDriver,
  world: Map<string, number[]>,
  localById: Map<string, IAutoMovieTransform>,
  childrenById: Map<string, string[]>,
): void {
  validateInfluence("aim", d.influence);
  validateAimVector("aimAxis", d.aimAxis);
  validateAimVector("upAxis", d.upAxis);
  validateAimVector("worldUp", d.worldUp);
  const dec: IApplyAimDec = AutoMovieEngineMatrix4.decompose(
    readWorld(world, d.owner, "aim owner"),
  );
  const dir: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    AutoMovieEngineMatrix4.position(readWorld(world, d.target, "aim target")),
    dec.position,
  );
  const aimed: IAutoMovieQuaternion = aimRotation(
    dir,
    d.aimAxis,
    d.upAxis,
    d.worldUp,
  );
  const blended: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareSlerp(
    dec.rotation,
    aimed,
  )(d.influence);
  world.set(
    d.owner,
    AutoMovieEngineMatrix4.compose(dec.position, blended, dec.scale),
  );
  recompose(d.owner, world, localById, childrenById);
}

/*
 * Child-Of: the owner inherits the parent node's world frame, component by
 * component (translation / rotation / scale), keeping its own value for the
 * components the flags leave off. Then its subtree recomposes.
 */
function applyParent(
  d: IAutoMovieParentDriver,
  world: Map<string, number[]>,
  localById: Map<string, IAutoMovieTransform>,
  childrenById: Map<string, string[]>,
): void {
  const own: IApplyParentOwn = AutoMovieEngineMatrix4.decompose(
    readWorld(world, d.owner, "parent owner"),
  );
  const par: IApplyParentPar = AutoMovieEngineMatrix4.decompose(
    readWorld(world, d.parent, "parent parent"),
  );
  world.set(
    d.owner,
    AutoMovieEngineMatrix4.compose(
      d.translation ? par.position : own.position,
      d.rotation ? par.rotation : own.rotation,
      d.scale ? par.scale : own.scale,
    ),
  );
  recompose(d.owner, world, localById, childrenById);
}

/*
 * Analytic two-bone IK: rotate a 3-node limb (`root → mid → tip`) so the tip
 * reaches `goal`, bending in the plane the pole picks (or the limb's current
 * plane). The interior angles come from the law of cosines over the two bone
 * lengths and the (reach-clamped) root→goal distance; the tip lands on the goal
 * exactly when the goal is reachable. Bone lengths are preserved, the result is
 * blended by `influence`, and the tip's subtree recomposes.
 *
 * Operates directly on the chain's world matrices (the renderer consumes world
 * transforms), so it needs no world→local round-trip.
 */
function applyTwoBoneIK(
  d: IAutoMovieIKDriver,
  world: Map<string, number[]>,
  localById: Map<string, IAutoMovieTransform>,
  childrenById: Map<string, string[]>,
): void {
  validateInfluence("two-bone IK", d.influence);
  const rootId: string = d.chain[0]!;
  const midId: string = d.chain[1]!;
  const tipId: string = d.chain[2]!;
  const rootM: number[] = readWorld(world, rootId, "two-bone IK root");
  const midM: number[] = readWorld(world, midId, "two-bone IK mid");
  const tipM: number[] = readWorld(world, tipId, "two-bone IK tip");
  const rootP: IAutoMovieVector3 = AutoMovieEngineMatrix4.position(rootM);
  const midP: IAutoMovieVector3 = AutoMovieEngineMatrix4.position(midM);
  const tipP: IAutoMovieVector3 = AutoMovieEngineMatrix4.position(tipM);
  const goalP: IAutoMovieVector3 = AutoMovieEngineMatrix4.position(
    readWorld(world, d.goal, "two-bone IK goal"),
  );

  const upper: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    midP,
    rootP,
  );
  const lower: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    tipP,
    midP,
  );
  const l1: number = AutoMovieEngineVector3.length(upper);
  const l2: number = AutoMovieEngineVector3.length(lower);
  if (l1 <= 0)
    throw new Error(
      `world driver two-bone IK upper bone length must be > 0, but was ${l1}`,
    );
  if (l2 <= 0)
    throw new Error(
      `world driver two-bone IK lower bone length must be > 0, but was ${l2}`,
    );

  const toGoal: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
    goalP,
    rootP,
  );
  const goalLen: number = AutoMovieEngineVector3.length(toGoal);
  const reach: number = clamp(
    goalLen,
    Math.abs(l1 - l2) + 1e-5,
    l1 + l2 - 1e-5,
  );
  const dir: IAutoMovieVector3 =
    goalLen < 1e-8
      ? AutoMovieEngineVector3.normalize(upper)
      : AutoMovieEngineVector3.scale(toGoal, 1 / goalLen);

  // Bend plane: from the pole (when one is wired) else the limb's current bend.
  const poleRef: IAutoMovieVector3 =
    d.pole !== null && d.pole.node !== null
      ? AutoMovieEngineVector3.subtract(
          AutoMovieEngineMatrix4.position(
            readWorld(world, d.pole.node, "two-bone IK pole"),
          ),
          rootP,
        )
      : upper;
  let axis: IAutoMovieVector3 = AutoMovieEngineVector3.cross(dir, poleRef);
  if (AutoMovieEngineVector3.length(axis) < 1e-8) axis = anyPerp(dir);
  if (d.pole !== null && d.pole.angle !== 0)
    axis = AutoMovieEngineQuaternion.rotateVector(
      AutoMovieEngineQuaternion.prepareAxisAngle(dir)(d.pole.angle),
      axis,
    );
  axis = AutoMovieEngineVector3.normalize(axis);

  const cosRoot: number = clamp(
    (l1 * l1 + reach * reach - l2 * l2) / (2 * l1 * reach),
    -1,
    1,
  );
  const bend: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle(axis)(
    (Math.acos(cosRoot) * 180) / Math.PI,
  );
  const newMid: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    rootP,
    AutoMovieEngineVector3.scale(
      AutoMovieEngineQuaternion.rotateVector(bend, dir),
      l1,
    ),
  );
  const newTip: IAutoMovieVector3 = AutoMovieEngineVector3.add(
    rootP,
    AutoMovieEngineVector3.scale(dir, reach),
  );

  const rootDelta: IAutoMovieQuaternion = AutoMovieEngineMath.rotationBetween(
    AutoMovieEngineVector3.normalize(upper),
    AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(newMid, rootP),
    ),
  );
  const midDelta: IAutoMovieQuaternion = AutoMovieEngineMath.rotationBetween(
    AutoMovieEngineVector3.normalize(lower),
    AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(newTip, newMid),
    ),
  );
  const rootDec: IApplyTwoBoneIKRootDec =
    AutoMovieEngineMatrix4.decompose(rootM);
  const midDec: IApplyTwoBoneIKMidDec = AutoMovieEngineMatrix4.decompose(
    midM,
  );
  const tipDec: IApplyTwoBoneIKTipDec = AutoMovieEngineMatrix4.decompose(
    tipM,
  );
  const t: number = d.influence;

  world.set(
    rootId,
    AutoMovieEngineMatrix4.compose(
      rootP,
      AutoMovieEngineQuaternion.prepareSlerp(
        rootDec.rotation,
        AutoMovieEngineQuaternion.multiply(rootDelta, rootDec.rotation),
      )(t),
      rootDec.scale,
    ),
  );
  world.set(
    midId,
    AutoMovieEngineMatrix4.compose(
      blendVector(midP, newMid, t),
      AutoMovieEngineQuaternion.prepareSlerp(
        midDec.rotation,
        AutoMovieEngineQuaternion.multiply(midDelta, midDec.rotation),
      )(t),
      midDec.scale,
    ),
  );
  world.set(
    tipId,
    AutoMovieEngineMatrix4.compose(
      blendVector(tipP, newTip, t),
      tipDec.rotation,
      tipDec.scale,
    ),
  );
  recompose(tipId, world, localById, childrenById);
}

function clamp(x: number, lo: number, hi: number): number {
  return Math.min(hi, Math.max(lo, x));
}

function validateAimVector(
  label: "aimAxis" | "upAxis" | "worldUp",
  value: IAutoMovieVector3,
): void {
  if (AutoMovieEngineVector3.length(value) === 0)
    throw new Error(`world driver aim ${label} must be non-zero`);
}

/*
 * Some unit vector perpendicular to `v` (for a straight limb's free bend).
 */
function anyPerp(v: IAutoMovieVector3): IAutoMovieVector3 {
  const c: IAutoMovieVector3 = AutoMovieEngineVector3.cross(v, {
    x: 0,
    y: 1,
    z: 0,
  });
  return AutoMovieEngineVector3.length(c) > 1e-6
    ? AutoMovieEngineVector3.normalize(c)
    : AutoMovieEngineVector3.normalize(
        AutoMovieEngineVector3.cross(v, { x: 1, y: 0, z: 0 }),
      );
}

/*
 * The world-space orientation that points `aimAxis` (owner-local) along `dir`,
 * then twists about `dir` to bring `upAxis` as close as possible to `worldUp`
 * (the standard two-step aim constraint). If `worldUp` (or the rolled up
 * vector) is parallel to `dir` the roll is undefined and skipped.
 */
function aimRotation(
  dir: IAutoMovieVector3,
  aimAxis: IAutoMovieVector3,
  upAxis: IAutoMovieVector3,
  worldUp: IAutoMovieVector3,
): IAutoMovieQuaternion {
  const f: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(dir);
  const r1: IAutoMovieQuaternion = AutoMovieEngineMath.rotationBetween(
    AutoMovieEngineVector3.normalize(aimAxis),
    f,
  );

  const desired: IAutoMovieVector3 = projectPerp(worldUp, f);
  const current: IAutoMovieVector3 = projectPerp(
    AutoMovieEngineQuaternion.rotateVector(r1, upAxis),
    f,
  );
  const dl: number = AutoMovieEngineVector3.length(desired);
  const cl: number = AutoMovieEngineVector3.length(current);
  if (dl < 1e-8 || cl < 1e-8) return r1;

  const du: IAutoMovieVector3 = AutoMovieEngineVector3.scale(desired, 1 / dl);
  const cu: IAutoMovieVector3 = AutoMovieEngineVector3.scale(current, 1 / cl);
  const cos: number = Math.max(
    -1,
    Math.min(1, AutoMovieEngineVector3.dot(cu, du)),
  );
  const sin: number = AutoMovieEngineVector3.dot(
    AutoMovieEngineVector3.cross(cu, du),
    f,
  );
  const r2: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle(f)(
    (Math.atan2(sin, cos) * 180) / Math.PI,
  );
  return AutoMovieEngineQuaternion.multiply(r2, r1);
}

/*
 * Component of `v` perpendicular to the unit axis `f`.
 */
function projectPerp(
  v: IAutoMovieVector3,
  f: IAutoMovieVector3,
): IAutoMovieVector3 {
  return AutoMovieEngineVector3.subtract(
    v,
    AutoMovieEngineVector3.scale(f, AutoMovieEngineVector3.dot(v, f)),
  );
}

interface IApplyAimDec {
  position: IAutoMovieVector3;
  rotation: IAutoMovieQuaternion;
  scale: IAutoMovieVector3;
}

interface IApplyParentOwn {
  position: IAutoMovieVector3;
  rotation: IAutoMovieQuaternion;
  scale: IAutoMovieVector3;
}

interface IApplyParentPar {
  position: IAutoMovieVector3;
  rotation: IAutoMovieQuaternion;
  scale: IAutoMovieVector3;
}

interface IApplyTwoBoneIKRootDec {
  position: IAutoMovieVector3;
  rotation: IAutoMovieQuaternion;
  scale: IAutoMovieVector3;
}

interface IApplyTwoBoneIKMidDec {
  position: IAutoMovieVector3;
  rotation: IAutoMovieQuaternion;
  scale: IAutoMovieVector3;
}

interface IApplyTwoBoneIKTipDec {
  position: IAutoMovieVector3;
  rotation: IAutoMovieQuaternion;
  scale: IAutoMovieVector3;
}
