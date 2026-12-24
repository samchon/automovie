import { AutoMovieGeometryRotationOperations as Rotation } from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareBodyWave } from "./prepareBodyWave";
import { transverseJointReach } from "./transverseJointReach";

/** Expand the difference of station displacements into one harmonic per chord. */
export function prepareTransverse(
  lengths: readonly number[], wavelength: number, frequency: number, phase: number,
  envelope: readonly number[] | number, side: IAutoMovieVector3, placement: Frame,
  start: number, end: number,
): ReturnType<typeof prepareBodyWave> | null {
  if (!lengths.length || !(wavelength > 0 && Number.isFinite(wavelength)) ||
      !Number.isFinite(phase) || !Number.isFinite(frequency * 2 * Math.PI) ||
      !Number.isFinite(start) || !(end > start) || side.z !== 0 ||
      !(Math.abs(Math.hypot(side.x, side.y) - 1) <=
        Number.EPSILON)) return null;
  const axis = { x: -side.y, y: side.x, z: 0 };
  const total = lengths.reduce((sum, length) => sum + length, 0);
  if (
    typeof envelope === "number" ? !(envelope >= 0) : envelope.length !== lengths.length + 1
  )
    return null;
  const links: { length: number; fixed: number; cos: number; sin: number }[] = [];
  const turns: { fixed: number; cos: number; sin: number; swing: number }[] = [];
  const still = frequency === 0;
  const offset = still ? 2 * Math.PI * (phase % 1) : 0;
  let distance = 0;
  let leadSin = 0;
  let leadCos = 0;
  for (let i = 0; i <= lengths.length; ++i) {
    const amplitude = typeof envelope === "number"
      ? envelope * distance * (distance / total)
      : envelope[i]!;
    if (!(amplitude >= 0 && Number.isFinite(amplitude))) return null;
    const angle = 2 * Math.PI * ((distance % wavelength) / wavelength);
    const sin = amplitude * Math.sin(angle);
    const cos = amplitude * Math.cos(angle);
    if (i > 0) {
      const length = lengths[i - 1]!;
      const chord = {
        length,
        fixed: 0,
        sin: (leadCos - cos) / length,
        cos: (sin - leadSin) / length,
      };
      if (!Number.isFinite(chord.sin) || !Number.isFinite(chord.cos))
        return null;
      const ahead = links.at(-1);
      if (ahead) {
        const fixed = still ? (Math.atan(chord.sin * Math.sin(offset) + chord.cos * Math.cos(offset)) -
          Math.atan(ahead.sin * Math.sin(offset) + ahead.cos * Math.cos(offset))) * Rotation.RAD2DEG : 0;
        const swing = still
          ? 0
          : transverseJointReach(chord, ahead) * Rotation.RAD2DEG;
        if (!(Math.abs(fixed) + swing < 180)) return null;
        turns.push({ fixed, swing, sin: 0, cos: 0 });
      }
      links.push(chord);
    }
    leadSin = sin;
    leadCos = cos;
    if (i < lengths.length) {
      const next = distance + lengths[i]!;
      if (!(next > distance && Number.isFinite(next))) return null;
      distance = next;
    }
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
    true,
  );
}
