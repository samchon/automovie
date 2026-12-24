import { AutoMovieGeometryGravity as Gravity } from "@automovie/geometry";
import type {
  IAutoMovieMotionCourseHop,
  IAutoMovieMotionFrameSample,
} from "@automovie/interface";

// AutoMovie 3c0be7ab40 motion-stance/prepareVerticalHopStance.ts and
// motion-hop/hopPrepare.ts. During contact c'' + k c / m = g. Flight
// starts at the second zero of compression, with the incoming speed reversed.
export function prepareHop(course: IAutoMovieMotionCourseHop) {
  const { mass, stiffness, leg, apex, count, origin, start = 0 } = course;
  const g = Gravity.STANDARD;
  if (course.distance !== 0 || !Number.isSafeInteger(count) || count < 1 ||
      3 * count + 1 >= 0x1_0000_0000 || ![mass, stiffness, leg, apex].every((
        n,
      ) => n > 0 && Number.isFinite(n)) ||
      ![start, origin.x, origin.y + leg + apex, origin.z].every(Number.isFinite)) return null;
  const square = stiffness / mass;
  const omega = Math.sqrt(square);
  const speed = Math.sqrt(2 * g * apex);
  const rest = g / square;
  const amplitude = Math.hypot(rest, speed / omega);
  const half = (Math.PI - Math.atan2(speed, g / omega)) / omega;
  const rise = speed / g;
  const period = 2 * (half + rise);
  const end = start + count * period;
  if (!(rest + amplitude < leg && half > 0 && Number.isFinite(end) &&
      Number.isFinite(square * (rest + amplitude)))) return null;
  const touchdown = (i: number) => start + i * period;
  const takeoff = (i: number) => touchdown(i) + 2 * half;
  function sample(time: number) {
    const t = Math.max(start, Math.min(time, end));
    let i = Math.min(count - 1, Math.floor((t - start) / period));
    if (i > 0 && t < touchdown(i)) --i;
    if (i + 1 < count && t >= touchdown(i + 1)) ++i;
    const elapsed = t - touchdown(i);
    const remaining = takeoff(i) - t;
    const contact = remaining >= 0;
    const compression = contact
      ? 2 * amplitude * Math.sin(omega * elapsed / 2) * Math.sin(omega * remaining / 2)
      : 0;
    const height = contact
      ? -compression
      : -remaining * (touchdown(i + 1) - t) * g / 2;
    const rate = contact
      ? omega * amplitude * Math.sin(omega * (elapsed - remaining) / 2)
      : speed + g * remaining;
    const moving = time >= start && time <= end;
    const frame: IAutoMovieMotionFrameSample = {
      transform: {
        position: { ...origin, y: origin.y + leg + height },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
      velocity: { x: 0, y: moving ? rate : 0, z: 0 },
      acceleration: { x: 0, y: moving ? square * compression - g : 0, z: 0 },
      angularVelocity: { x: 0, y: 0, z: 0 },
    };
    return { frame, compression };
  }
  return { start, end, half, rise, touchdown, takeoff, sample };
}
