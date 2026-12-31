import type {
  IAutoMovieCombinePhysicalMassProperties,
  IAutoMoviePartLeaf,
  IAutoMovieQuaternion,
  IAutoMovieRigForm,
  IAutoMovieVector2,
  IAutoMovieVector3,
} from "@automovie/interface";

import { atan2Binary64 } from "../binary64/binary64Operations/atan2Binary64";
import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import { extrusionRings } from "../model-form/extrusionRings";
import { outlinePoints } from "../model-form/outlinePoints";
import { primitiveMatter } from "../model-form/primitiveMatter";
import { mirrorFrame } from "../model-runtime/mirrorFrame";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { multiply } from "../rotation/quaternion/multiply";

/**
 * Compute link-local mass properties for one row of a changing {@link IAutoMovieRigForm}
 * analytically from its bound shape parameters without constructing a second solid.
 *
 * Diagonalizes off-axis extrusion planar inertia and reflects principal axes cleanly
 * when `form.mirror` is set. Returns `null` when the shape cannot be weighed
 * analytically or has non-positive mass.
 */
export function measureFormRowMass(
  form: IAutoMovieRigForm,
  rowIndex: number,
): IAutoMovieCombinePhysicalMassProperties.IPart | null {
  if (form.restMass === null || form.restMass <= 0) return null;
  const row = form.rows[rowIndex];
  if (!row) return null;
  const matter = analyticMatter(row.shape);
  // The product of three finite sizes can overflow.
  if (matter === null || matter.volume <= 0 || matter.volume === Infinity) return null;

  const mass: number =
    form.mass === "kept"
      ? form.restMass
      : form.restVolume > 0
        ? form.restMass * (matter.volume / form.restVolume)
        : 0;
  // The ratio of the volumes can overflow.
  if (mass <= 0 || mass === Infinity) return null;

  const mirroredCom: IAutoMovieVector3 =
    form.mirror === "x"
      ? { x: -matter.centroid.x, y: matter.centroid.y, z: matter.centroid.z }
      : form.mirror === "y"
        ? { x: matter.centroid.x, y: -matter.centroid.y, z: matter.centroid.z }
        : form.mirror === "z"
          ? { x: matter.centroid.x, y: matter.centroid.y, z: -matter.centroid.z }
          : matter.centroid;

  const pointLink = preparePoint(form.transform);
  const localRot: IAutoMovieQuaternion =
    form.mirror !== undefined
      ? mirrorFrame(
          {
            translation: { x: 0, y: 0, z: 0 },
            rotation: matter.inertiaRotation,
            scale: { x: 1, y: 1, z: 1 },
          },
          {
            point: { x: 0, y: 0, z: 0 },
            normal: {
              x: form.mirror === "x" ? 1 : 0,
              y: form.mirror === "y" ? 1 : 0,
              z: form.mirror === "z" ? 1 : 0,
            },
          },
          form.mirror,
        ).rotation
      : matter.inertiaRotation;
  return {
    mass,
    centerOfMass: pointLink(mirroredCom),
    inertia: {
      x: matter.unit.x * mass,
      y: matter.unit.y * mass,
      z: matter.unit.z * mass,
    },
    inertiaRotation: multiply(form.transform.rotation, localRot),
  };
}

function analyticMatter(
  shape: IAutoMoviePartLeaf.Shape,
): {
  readonly volume: number;
  readonly centroid: IAutoMovieVector3;
  readonly unit: IAutoMovieVector3;
  readonly inertiaRotation: IAutoMovieQuaternion;
} | null {
  if (
    shape.type === "box" ||
    shape.type === "sphere" ||
    shape.type === "capsule" ||
    shape.type === "cylinder" ||
    shape.type === "cone"
  ) {
    try {
      const m = primitiveMatter(shape);
      return { ...m, inertiaRotation: { x: 0, y: 0, z: 0, w: 1 } };
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      return null;
    }
  }
  if (
    shape.type === "extrusion" &&
    !shape.course &&
    shape.depth !== undefined &&
    shape.depth > 0
  ) {
    const rings = extrusionRings(shape);
    const outer = outlinePoints(rings.outer);
    // Integrate every ring about the same nearby point. A large translation
    // must not dominate the subtraction of the parallel-axis contribution.
    const origin = outer[0];
    if (!origin) return null;
    const outerM = polygonMoments2D(outer, origin);
    if (outerM === null) return null;
    let area: number = outerM.area;
    let sx: number = outerM.area * outerM.cx;
    let sy: number = outerM.area * outerM.cy;
    let ixxOrigin: number = outerM.ixxOrigin;
    let iyyOrigin: number = outerM.iyyOrigin;
    let ixyOrigin: number = outerM.ixyOrigin;
    for (const hole of rings.holes ?? []) {
      const hm = polygonMoments2D(outlinePoints(hole), origin);
      if (hm === null) return null;
      area -= hm.area;
      sx -= hm.area * hm.cx;
      sy -= hm.area * hm.cy;
      ixxOrigin -= hm.ixxOrigin;
      iyyOrigin -= hm.iyyOrigin;
      ixyOrigin -= hm.ixyOrigin;
    }
    if (area <= 0) return null;
    const cx: number = sx / area;
    const cy: number = sy / area;
    const d: number = shape.depth;
    // Centroidal area second moments: Jxx = int (y-cy)^2 dA, Jyy = int (x-cx)^2 dA, Jxy = int (x-cx)(y-cy) dA.
    // Rigid inertia tensor in XY plane has diagonal (Jxx, Jyy) and off-diagonal (-Jxy).
    const jxx: number = ixxOrigin - area * cy * cy;
    const jyy: number = iyyOrigin - area * cx * cx;
    const jxy: number = ixyOrigin - area * cx * cy;
    const diff = (jxx - jyy) / 2;
    const radius = hypotBinary64(diff, jxy, 0);
    // Rationalize radius - |diff|. Computing mean - radius directly
    // erases the smaller principal moment of a thin axis-aligned section.
    const correction = jxy === 0 ? 0 : jxy * (jxy / (radius + Math.abs(diff)));
    const lam1 = Math.max(jxx, jyy) + correction;
    const lam2 = Math.min(jxx, jyy) - correction;
    if (lam2 <= 0) return null;
    const halfTheta = radius > 0 ? 0.25 * atan2Binary64(-jxy, diff) : 0;
    const inertiaRotation: IAutoMovieQuaternion = {
      x: 0,
      y: 0,
      z: sinBinary64(halfTheta),
      w: cosBinary64(halfTheta),
    };
    const unitX: number = lam1 / area + (d * d) / 12;
    const unitY: number = lam2 / area + (d * d) / 12;
    const unitZ = jxx / area + jyy / area;
    return {
      volume: area * d,
      centroid: { x: origin.x + cx, y: origin.y + cy, z: 0 },
      unit: { x: unitX, y: unitY, z: unitZ },
      inertiaRotation,
    };
  }
  return null;
}

function polygonMoments2D(
  ring: readonly IAutoMovieVector2[],
  origin: IAutoMovieVector2,
): {
  readonly area: number;
  readonly cx: number;
  readonly cy: number;
  readonly ixxOrigin: number;
  readonly iyyOrigin: number;
  readonly ixyOrigin: number;
} | null {
  const n: number = ring.length;
  if (n < 3) return null;
  let twiceArea: number = 0;
  let sx: number = 0;
  let sy: number = 0;
  let ixx: number = 0;
  let iyy: number = 0;
  let ixy: number = 0;
  let size: number = 0;
  for (let i: number = 0; i < n; ++i) {
    const a = ring[i]!;
    const b = ring[(i + 1) % n]!;
    const ax = a.x - origin.x;
    const ay = a.y - origin.y;
    const bx = b.x - origin.x;
    const by = b.y - origin.y;
    size = Math.max(size, Math.abs(ax), Math.abs(ay));
    const cross: number = ax * by - bx * ay;
    twiceArea += cross;
    sx += (ax + bx) * cross;
    sy += (ay + by) * cross;
    ixx += (ay * ay + ay * by + by * by) * cross;
    iyy += (ax * ax + ax * bx + bx * bx) * cross;
    ixy += (ax * by + 2 * ax * ay + 2 * bx * by + bx * ay) * cross;
  }
  // No partial sum exceeds 12 n size^4, so nothing above overflowed where this is finite.
  if (12 * n * size * size * size * size === Infinity) return null;
  const sign: number = twiceArea >= 0 ? 1 : -1;
  const area: number = Math.abs(twiceArea) / 2;
  if (area === 0) return null;
  return {
    area,
    cx: (sign * sx) / (6 * area),
    cy: (sign * sy) / (6 * area),
    ixxOrigin: (sign * ixx) / 12,
    iyyOrigin: (sign * iyy) / 12,
    ixyOrigin: (sign * ixy) / 24,
  };
}
