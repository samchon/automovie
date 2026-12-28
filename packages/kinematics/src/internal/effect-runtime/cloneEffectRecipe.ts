import type { IAutoMovieEffectRecipe } from "@automovie/interface";

/** Deep-copy a plain effect recipe without `structuredClone` overhead. */
export function cloneEffectRecipe(
  recipe: IAutoMovieEffectRecipe,
): IAutoMovieEffectRecipe {
  const { emission, particle, motion, budget } = recipe;
  const { fade } = particle.opacity;
  const { ballistic } = motion;
  return {
    ...recipe,
    emission: { ...emission },
    particle: {
      ...particle,
      lifetime: { ...particle.lifetime },
      size: { ...particle.size },
      opacity: {
        ...particle.opacity,
        ...(fade === undefined
          ? {}
          : {
              fade: {
                ...fade,
                points: fade.points.map((point) => ({ ...point })),
              },
            }),
      },
      ...(particle.turn === undefined ? {} : { turn: { ...particle.turn } }),
    },
    motion: {
      ...motion,
      wind: { x: motion.wind.x, y: motion.wind.y, z: motion.wind.z },
      ...(ballistic === undefined
        ? {}
        : {
            ballistic: {
              ...ballistic,
              ...(ballistic.velocitySpread === undefined
                ? {}
                : {
                    velocitySpread: {
                      x: ballistic.velocitySpread.x,
                      y: ballistic.velocitySpread.y,
                      z: ballistic.velocitySpread.z,
                    },
                  }),
            },
          }),
    },
    budget: { ...budget },
  };
}
