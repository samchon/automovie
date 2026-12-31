import type { IAutoMovieStagedMotion } from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";

/** Share the preparation for each set of bodies across the shots of one motion. */
export function prepareBodyPlayers(
  motion: IAutoMovieStagedMotion,
  whole?: ReturnType<typeof AutoMovieKinematicsMotionPlaying.prepare>["value"],
): (bodies?: ReadonlySet<number>) => {
  readonly key: string;
  readonly read: ReturnType<typeof AutoMovieKinematicsMotionPlaying.prepare>["value"]["read"];
} {
  const readers = new Map<string, ReturnType<typeof AutoMovieKinematicsMotionPlaying.prepare>["value"]>();
  if (whole) readers.set("*", whole);
  return (bodies) => {
    const subset = bodies && bodies.size < motion.bodies.length
      ? [...bodies].sort((a, b): number => a - b)
      : undefined;
    const key: string = subset?.join(",") ?? "*";
    let reader = readers.get(key);
    if (!reader) {
      reader = AutoMovieKinematicsMotionPlaying.prepare({
        motion,
        ...(subset && { bodies: Int32Array.from(subset) }),
      }).value;
      readers.set(key, reader);
    }
    return { key, read: reader.read };
  };
}
