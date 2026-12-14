import type {
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanFramePoint } from "../reference-frames/prepareHumanFramePoint";
import type { IWalkLegLeanGeometry as IGeometry } from "./IWalkLegLeanGeometry";
import { WALK_LEG_LEAN_DECIDED as DECIDED } from "./WALK_LEG_LEAN_DECIDED";
import { WALK_LEG_LEAN_TURN as TURN } from "./WALK_LEG_LEAN_TURN";
import { wrapWalkLegLeanAngle as wrap } from "./wrapWalkLegLeanAngle";

/**
 * Prepare a body's fixed terms; joint vectors and distances stay call-local.
 * Parameter body: The body's thigh and shank lengths, metres.
 * Returns: By the heading toward which the knee bends, degrees, the total leg
 * length and the knee-circle reader.
 */
export function prepareWalkLegLeanGeometry(
  body: IAutoMovieMotionHumanBody,
  smooth: boolean = false,
): (heading: number) => IGeometry {
  const a: number = body.measure.thigh;
  const b: number = body.measure.shank;
  const aa: number = a * a;
  const bb: number = b * b;
  return (heading: number): IGeometry => {
    const forward: IAutoMovieVector3 = prepareHumanFramePoint({
    origin: { x: 0, y: 0, z: 0 },
    yaw: heading,
  })({ x: 0, y: 0, z: 1 });
    const fx: number = forward.x;
    const fy: number = forward.y;
    const fz: number = forward.z;

  // The lateral axis: the forward axis turned a quarter about +Y.
    const lx: number = forward.z;
    const ly: number = 0;
    const lz: number = -forward.x;
  // The guards below are numeric: a micrometre of reach and 1e-9 of a unit
  // vector lie far under any posed leg, and only keep the divisions finite.
    const at: IGeometry["at"] = (
    hip: IAutoMovieVector3,
    ankle: IAutoMovieVector3,
    d: number,
  ): number => {
      if (d < 1e-6) return 0;

    // The hip-to-ankle axis, and the knee circle's centre and radius on it.
      const inverse: number = 1 / d;
      const ux: number = (ankle.x - hip.x) * inverse;
      const uy: number = (ankle.y - hip.y) * inverse;
      const uz: number = (ankle.z - hip.z) * inverse;
      const along: number = (aa - bb + d * d) / (2 * d);

    // The no-twist constraint below fixes the knee's lateral coordinate.
    // Intersect the thigh and shank spheres in that vertical cross section
    // and take the knee further toward the projected forward axis.
      const fore: number = -d * (fx * ux + fz * uz);
      const up: number = -d * uy;
      const lateral: number = -(lx * ux + lz * uz);
      const planeSquared: number = fore * fore + up * up;
      if (planeSquared > 1e-12 && Math.abs(up) > 1e-6 && d - along > 1e-9) {
      // Substituting the original no-twist cosine into the knee circle gives
      // this lateral component of the ankle-to-knee vector.
        const slip: number = (lateral * bb) / (d - along);
        const thigh: number = aa - (slip - lateral * d) ** 2;
        const shank: number = bb - slip * slip;
        const projection: number =
        (shank - thigh + planeSquared) / (2 * planeSquared);
        const radial: number = shank / planeSquared - projection * projection;
      // Keep the general knee-circle branch at tangencies, at a lateral
      // constraint outside the circle, and where the two knees tie. When
      // smoothing a swing curve, round the sqrt singularity as radial approaches
      // zero so shank lean stays C1 through near-straight leg swings.
        if (smooth ? radial > -0.05 : radial > 1e-12) {
          const floored: number = smooth
            ? 0.5 * (radial + Math.sqrt(radial * radial + 1e-3))
            : radial;
          const side: number = Math.sign(up) * Math.sqrt(floored);
          return (
          (Math.atan2(
            projection * fore + side * up,
            projection * up - side * fore,
          ) *
            180) /
          Math.PI
        );
        }
      }

      const across: number = Math.sqrt(Math.max(0, aa - along * along));

    // The forward axis's part perpendicular to that axis, as a unit. Both
    // axes are units, so its squared length `1 - ahead^2` lies in [0, 1]; a
    // leg along the forward axis leaves no plane to bend in.
      const ahead: number = fx * ux + fy * uy + fz * uz;
      const rx: number = fx - ux * ahead;
      const ry: number = fy - uy * ahead;
      const rz: number = fz - uz * ahead;
      const norm: number = Math.sqrt(rx * rx + ry * ry + rz * rz);
      if (norm < 1e-9) return 0;
      const scale: number = 1 / norm;
      const px: number = rx * scale;
      const py: number = ry * scale;
      const pz: number = rz * scale;

    // The shank's forward axis must be perpendicular to the foot's lateral
    // axis; choose the nearer of the two knee-circle intersections.
      const sx: number = uy * pz - uz * py;
      const sy: number = uz * px - ux * pz;
      const sz: number = ux * py - uy * px;
      const p: number = px * lx + py * ly + pz * lz;
      const q: number = sx * lx + sy * ly + sz * lz;
      const size: number = Math.hypot(p, q);
      let swing: number = 0;
      if (size > 1e-9 && d - along > 1e-9) {
        const middle: number = Math.atan2(q, p);
        const half: number = Math.acos(
          Math.min(
            1,
            Math.max(
              -1,
              (across * (ux * lx + uy * ly + uz * lz)) / ((along - d) * size),
            ),
          ),
        );
      // The nearer of the two is read off principal values first: where
      // their magnitudes differ by more than `DECIDED` the choice is that of
      // the exact wraps, and only that one is wrapped; within it both are.
        const near: number = middle + half;
        const far: number = middle - half;
        const gap: number =
        Math.abs(near - TURN * Math.round(near / TURN)) -
        Math.abs(far - TURN * Math.round(far / TURN));
        if (gap < -DECIDED) swing = wrap(near);
        else if (gap > DECIDED) swing = wrap(far);
      else {
          const one: number = wrap(near);
          const other: number = wrap(far);
          swing = Math.abs(one) <= Math.abs(other) ? one : other;
        }
      }

    // The knee on its circle at that swing, and the shank from the ankle to it.
      const cosine: number = Math.cos(swing);
      const sine: number = Math.sin(swing);
      const kx: number =
      hip.x + (ux * along + (px * cosine + sx * sine) * across);
      const ky: number =
      hip.y + (uy * along + (py * cosine + sy * sine) * across);
      const kz: number =
      hip.z + (uz * along + (pz * cosine + sz * sine) * across);
      const shankX: number = kx - ankle.x;
      const shankY: number = ky - ankle.y;
      const shankZ: number = kz - ankle.z;
      return (
      (Math.atan2(shankX * fx + shankY * fy + shankZ * fz, shankY) * 180) /
      Math.PI
    );
    };
    return { span: a + b, at };
  };
}
