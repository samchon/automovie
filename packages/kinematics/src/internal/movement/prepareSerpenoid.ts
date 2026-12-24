import { AutoMovieGeometryRotationOperations as Rotation } from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareBodyWave } from "./prepareBodyWave";

/**
 * Sample the serpenoid tangent at link midpoints (Rezapour et al., 2014,
 * doi:10.1186/s40638-014-0003-6, eqs. 43-44). Expand cos(time - station)
 * once so every joint shares the two time harmonics.
 */
export function prepareSerpenoid(
  lengths: readonly number[], wavelength: number, frequency: number, phase: number,
  winding: number, bias: number, side: IAutoMovieVector3, placement: Frame,
  start: number, end: number,
): ReturnType<typeof prepareBodyWave> | null {
  if (!lengths.length || !(wavelength > 0 && Number.isFinite(wavelength)) ||
      !(winding >= 0 && winding <= 180) || !Number.isFinite(phase) ||
      !Number.isFinite(frequency * 2 * Math.PI) || !Number.isFinite(start) || !(end >
        start) ||
      side.z !== 0 || !(Math.abs(Math.hypot(side.x, side.y) - 1) <=
        Number.EPSILON)) return null;
  const axis = { x: -side.y, y: side.x, z: 0 };
  const links: { length: number; fixed: number; cos: number; sin: number }[] = [];
  const turns: { fixed: number; cos: number; sin: number; swing: number }[] = [];
  let distance = 0;
  for (const length of lengths) {
    const midpoint = distance + length / 2;
    if (!(distance + length > distance &&
      Number.isFinite(distance + length)))
      return null;
    distance += length;
    const angle = 2 * Math.PI * ((midpoint % wavelength) / wavelength);
    const fixed = bias * midpoint * Rotation.RAD2DEG;
    if (!Number.isFinite(fixed)) return null;
    const cos = winding * Math.cos(angle);
    const sin = winding * Math.sin(angle);
    const previous = links.at(-1);
    if (previous) {
      const swing = Math.hypot(cos - previous.cos, sin - previous.sin);
      const offset = fixed - previous.fixed;
      if (Math.abs(offset) + swing >= 180) return null;
      turns.push({
        fixed: offset,
        cos: cos - previous.cos,
        sin: sin - previous.sin,
        swing,
      });
    }
    links.push({ length, fixed, cos, sin });
  }
  return prepareBodyWave(
    links,
    turns,
    axis,
    placement,
    start,
    end,
    frequency,
    phase,
    false,
  );
}
