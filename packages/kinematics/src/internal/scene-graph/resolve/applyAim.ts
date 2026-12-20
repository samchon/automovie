import {
  AutoMovieGeometryMatrix4,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRotationOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import {
  IAutoMovieAimDriver,
  IAutoMovieMatrix4,
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { aimVectorFinding } from "./aimVectorFinding";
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
const cross = AutoMovieGeometryVector3.cross;
const dot = AutoMovieGeometryVector3.dot;
const length = AutoMovieGeometryVector3.length;
const normalize = AutoMovieGeometryVector3.normalize;
const scale = AutoMovieGeometryVector3.scale;
const subtract = AutoMovieGeometryVector3.subtract;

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
    decompose(readWorld(world, d.owner, "aim owner"));
  const dir: IAutoMovieVector3 = subtract(
    position(readWorld(world, d.target, "aim target")),
    dec.position,
  );
  const aimed: IAutoMovieQuaternion = aimRotation(
    dir,
    d.aimAxis,
    d.upAxis,
    d.worldUp,
  );
  const blended: IAutoMovieQuaternion = prepareSlerp(
    dec.rotation,
    aimed,
  )(d.influence);
  world.set(d.owner, compose(dec.position, blended, dec.scale));
  recompose(d.owner, world, localById, childrenById);
}

function validateAimVector(
  label: "aimAxis" | "upAxis" | "worldUp",
  value: IAutoMovieVector3,
): void {
  const finding = aimVectorFinding(label, `$input.${label}`, value);
  if (finding !== null) throw new Error(finding.reason);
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
  const f: IAutoMovieVector3 = normalize(dir);
  const r1: IAutoMovieQuaternion = shortestArcBetween(normalize(aimAxis), f);

  const desired: IAutoMovieVector3 = projectPerp(worldUp, f);
  const current: IAutoMovieVector3 = projectPerp(rotateVector(r1, upAxis), f);
  const dl: number = length(desired);
  const cl: number = length(current);
  if (dl < 1e-8 || cl < 1e-8) return r1;

  const du: IAutoMovieVector3 = scale(desired, 1 / dl);
  const cu: IAutoMovieVector3 = scale(current, 1 / cl);
  const cos: number = Math.max(-1, Math.min(1, dot(cu, du)));
  const sin: number = dot(cross(cu, du), f);
  const r2: IAutoMovieQuaternion = prepareAxisAngle(f)(
    (Math.atan2(sin, cos) * 180) / Math.PI,
  );
  return multiply(r2, r1);
}

/**
 * Component of `v` perpendicular to the unit axis `f`.
 */
function projectPerp(
  v: IAutoMovieVector3,
  f: IAutoMovieVector3,
): IAutoMovieVector3 {
  return subtract(v, scale(f, dot(v, f)));
}
