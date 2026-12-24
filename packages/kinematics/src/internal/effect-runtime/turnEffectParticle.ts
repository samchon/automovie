import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieEffectRecipe,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { IEffectParticleState } from "./IEffectParticleState";
import { effectValue } from "./effectValue";

/**
 * Rotation of one particle of a stream, or `null` for one that is turned by
 * its velocity or to the camera.
 *
 * A tumbling particle starts at an even random attitude and turns at an even
 * random rate about an even random axis (Shoemake, "Uniform random rotations",
 * Graphics Gems III, 1992). Lying down, its face points up and it keeps a
 * random heading.
 */
export function turnEffectParticle(
  seed: number,
  index: number,
  turn: IAutoMovieEffectRecipe.IParticle["turn"],
  { age, settled }: Pick<IEffectParticleState, "age" | "settled">,
): IAutoMovieQuaternion | null {
  const tumble: IAutoMovieEffectRecipe.IParticleTumble | null =
    turn?.type === "tumble" ? turn : null;
  if (settled) {
    const half: number = tumble === null
      ? 0
      : Math.PI * effectValue(seed, index, 0x68656164);
    const sin: number = Math.sin(half) * Math.SQRT1_2;
    const cos: number = Math.cos(half) * Math.SQRT1_2;
    return { x: -cos, y: sin, z: sin, w: cos };
  }
  if (tumble === null) return null;
  const share: number = effectValue(seed, index, 0x61747431);
  const first: number = 2 * Math.PI * effectValue(seed, index, 0x61747432);
  const second: number = 2 * Math.PI * effectValue(seed, index, 0x61747433);
  const height: number = 2 * effectValue(seed, index, 0x61786973) - 1;
  const around: number = 2 * Math.PI * effectValue(seed, index, 0x61786972);
  const rate: number = tumble.min +
    (tumble.max - tumble.min) * effectValue(seed, index, 0x72617465);
  const angle: number = (rate * age) / 2;
  const flat: number = Math.sqrt(1 - height * height) * Math.sin(angle);
  return AutoMovieGeometryQuaternion.multiply(
    {
      x: flat * Math.cos(around),
      y: height * Math.sin(angle),
      z: flat * Math.sin(around),
      w: Math.cos(angle),
    },
    {
      x: Math.sqrt(1 - share) * Math.sin(first),
      y: Math.sqrt(1 - share) * Math.cos(first),
      z: Math.sqrt(share) * Math.sin(second),
      w: Math.sqrt(share) * Math.cos(second),
    },
  );
}
