import {
  IAutoMovieAimDriver,
  IAutoMovieMatrix4,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieEngineMath } from "../../../math/AutoMovieEngineMath";
import { AutoMovieEngineMatrix4 } from "../../../math/AutoMovieEngineMatrix4";
import { AutoMovieEngineQuaternion } from "../../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../../math/AutoMovieEngineVector3";
import { readWorld } from "./readWorld";
import { recompose } from "./recompose";
import { validateInfluence } from "./validateInfluence";

/**
 * Turn the owner's aim axis toward the target, rolling its up axis toward
 * `worldUp`.
 *
 * The roll is skipped where either up vector is parallel to the aim. The
 * rotation slerps from the current one by influence; position and scale stay,
 * and the owner subtree recomposes.
 */
export function applyAim(
  d: IAutoMovieAimDriver,
  world: Map<string, number[]>,
  localById: Map<string, IAutoMovieTransform>,
  childrenById: Map<string, string[]>,
): void {
  validateInfluence("aim", d.influence);
  validateAimVector("aimAxis", d.aimAxis);
  validateAimVector("upAxis", d.upAxis);
  validateAimVector("worldUp", d.worldUp);
  const dec: IAutoMovieMatrix4.IDecomposeResult =
    AutoMovieEngineMatrix4.decompose(readWorld(world, d.owner, "aim owner"));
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

function validateAimVector(
  label: "aimAxis" | "upAxis" | "worldUp",
  value: IAutoMovieVector3,
): void {
  if (AutoMovieEngineVector3.length(value) === 0)
    throw new Error(`world driver aim ${label} must be non-zero`);
}

/**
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

/**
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
