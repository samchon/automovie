import type {
  IAutoMovieResolvedBody,
  IAutoMovieResolvedParted,
} from "@automovie/interface";

/** The links that are off a body when it begins, as an earlier motion leaves them in the world. */
export function startParted(
  start: Pick<IAutoMovieResolvedBody.IStart, "loose"> | null,
): readonly IAutoMovieResolvedParted[] {
  const { parted = [], frames, velocities } = start?.loose ?? { parted: [] };
  if (frames === undefined) return [];
  return parted.map((link): IAutoMovieResolvedParted => {
    const at: number = 7 * link;
    const speed: number = 6 * link;
    return {
      link,
      frame: {
        position: { x: frames[at]!, y: frames[at + 1]!, z: frames[at + 2]! },
        rotation: {
          x: frames[at + 3]!,
          y: frames[at + 4]!,
          z: frames[at + 5]!,
          w: frames[at + 6]!,
        },
      },
      velocity: velocities
        ? {
            linear: {
              x: velocities[speed]!,
              y: velocities[speed + 1]!,
              z: velocities[speed + 2]!,
            },
            angular: {
              x: velocities[speed + 3]!,
              y: velocities[speed + 4]!,
              z: velocities[speed + 5]!,
            },
          }
        : null,
    };
  });
}
