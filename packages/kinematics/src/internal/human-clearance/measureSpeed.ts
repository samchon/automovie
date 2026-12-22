import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMoviePerformanceReader as Reader,
  IAutoMovieRigidTransform as Frame,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { FRAMES } from "../body-solve/FRAMES";
import { turnVector } from "../body-solve/turnVector";

/** How a shape went from one reading to the next. */
interface ITravel {
  readonly velocity: Vector;
  readonly spin: Vector;
}

/**
 * Measure how fast any point of these shapes moves in the motion that is
 * published, in metres per second.
 *
 * A published pose is a law with the change of a whole-body solve, and a law
 * states no rate. So the motion is read twice in each film frame. Over a span
 * `h` a speed is at most the mean speed and `h / 2` times the acceleration, and
 * the acceleration times `h` is the change of the mean velocity from one span to
 * the next. This takes the motion to be smooth between the events that part the
 * interval. It is a measure and not a proof.
 *
 * @param reaches For each shape the distance in metres of its farthest point
 *   from the origin of its frame.
 * @returns Null where a shape cannot be read.
 */
export function measureSpeed(reader: Reader, reaches: ReadonlyMap<string, number>, start: number, end: number): number | null {
  const count: number = Math.max(2, Math.ceil((end - start) * 2 * FRAMES));
  const seconds: number = (end - start) / count;
  let frames: ReadonlyMap<string, Frame> | null = null;
  let travels: ReadonlyMap<string, ITravel> | null = null;
  let fastest: number = 0, change: number = 0;
  for (let i: number = 0; i <= count; ++i) {
    const sample = reader.read(i === 0 ? { filmSecond: start, side: "right" }
      : i === count ? { filmSecond: end, side: "left" } : { filmSecond: start + i * seconds });
    if (!sample.success) return null;
    const next = new Map<string, Frame>(sample.value.shapes.flatMap(({ id, frame }) => reaches.has(id) ? [[id, frame]] : []));
    if (next.size !== reaches.size) return null;
    if (frames) {
      const went = new Map<string, ITravel>();
      for (const [id, frame] of next) {
        const from: Frame = frames.get(id)!, reach: number = reaches.get(id)!;
        const velocity: Vector = V.scale(V.subtract(frame.position, from.position), 1 / seconds);
        const spin: Vector = V.scale(turnVector(from.rotation, frame.rotation), 1 / seconds);
        went.set(id, { velocity, spin });
        fastest = Math.max(fastest, V.length(velocity) + reach * V.length(spin));
        const before: ITravel | undefined = travels?.get(id);
        if (before) change = Math.max(change, V.distance(velocity, before.velocity) + reach * V.distance(spin, before.spin));
      }
      travels = went;
    }
    frames = next;
  }
  return fastest + change / 2;
}
