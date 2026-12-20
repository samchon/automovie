import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRotationOperations as Rotation,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionMoved as Moved,
  IAutoMovieMotionPose as Pose,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Sample the serpenoid tangent at link midpoints (Rezapour et al., 2014,
 * doi:10.1186/s40638-014-0003-6, eqs. 43?44). Expand cos(time - station)
 * once so every joint shares the two time harmonics.
 */
export function prepareSerpenoid(
  lengths: readonly number[], wavelength: number, frequency: number, phase: number,
  winding: number, bias: number, side: IAutoMovieVector3, placement: Frame,
  start: number, end: number,
) {
  if (!lengths.length || !(wavelength > 0 && Number.isFinite(wavelength)) ||
      !(winding >= 0 && winding <= 180) || !Number.isFinite(phase) ||
      !Number.isFinite(frequency * 2 * Math.PI) || !Number.isFinite(start) || !(end > start) ||
      side.z !== 0 || !(Math.abs(Math.hypot(side.x, side.y) - 1) <= Number.EPSILON)) return null;
  const axis = { x: -side.y, y: side.x, z: 0 };
  const about = Q.prepareAxisAngle(axis);
  const period = 1 / Math.abs(frequency);
  const initial = phase % 1;
  const links: { length: number; fixed: number; cos: number; sin: number }[] = [];
  const turns: { fixed: number; cos: number; sin: number; swing: number }[] = [];
  let distance = 0;
  for (const length of lengths) {
    const midpoint = distance + length / 2;
    if (!(distance + length > distance && Number.isFinite(distance + length))) return null;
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
      turns.push({ fixed: offset, cos: cos - previous.cos, sin: sin - previous.sin, swing });
    }
    links.push({ length, fixed, cos, sin });
  }
  function clock(time: number) {
    const t = Math.max(start, Math.min(end, time));
    const angle = 2 * Math.PI * (initial + (t % period) * frequency);
    return { cos: Math.cos(angle), sin: Math.sin(angle) };
  }
  function angle(row: typeof turns[number] | typeof links[number], t: ReturnType<typeof clock>): number {
    return row.fixed + row.cos * t.cos + row.sin * t.sin;
  }
  function head(t: ReturnType<typeof clock>): Frame {
    return { position: { ...placement.position },
      rotation: Q.multiply(placement.rotation, about(angle(links[0]!, t))) };
  }
  function pose(time: number, hinges: readonly string[]): Pose {
    const t = clock(time);
    const travels: Record<string, number> = Object.create(null);
    for (const [i, link] of hinges.entries()) travels[link] = angle(turns[i]!, t);
    return { root: head(t), travels, links: {} };
  }

  // Unrigged readers share the current prefix. A head-only read never
  // places the tail, and changing the film time starts from the head.
  function parts(): Moved.IBody[] {
    let at = NaN;
    let t: ReturnType<typeof clock>;
    const frames: Frame[] = [];
    function sample(index: number, time: number): Frame {
      if (time !== at) {
        at = time;
        t = clock(time);
        frames.length = 0;
        frames.push(head(t));
      }
      while (frames.length <= index) {
        const i = frames.length;
        const previous = frames[i - 1]!;
        const delta = Q.rotateVector(previous.rotation, { x: 0, y: 0, z: -links[i - 1]!.length });
        const { x, y, z } = previous.position;
        frames.push({ position: { x: x + delta.x, y: y + delta.y, z: z + delta.z },
          rotation: Q.multiply(placement.rotation, about(angle(links[i]!, t))) });
      }
      const frame = frames[index]!;
      return { position: { ...frame.position }, rotation: { ...frame.rotation } };
    }
    return links.map((_, index) => ({
      start, end, cycles: [], instants: [], root: (time) => sample(index, time),
      pose: (time) => ({ root: sample(index, time), links: {}, travels: {} }),
      rate: () => null, frame: () => null,
    }));
  }
  return { axis, turns, root: (time: number) => head(clock(time)), pose, parts };
}
