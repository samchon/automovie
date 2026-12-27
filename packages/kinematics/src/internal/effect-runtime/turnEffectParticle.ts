import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
} from "@automovie/geometry";
import type {
  IAutoMovieEffectRecipe,
  IAutoMovieQuaternion,
} from "@automovie/interface";

import type { IEffectParticleState } from "./IEffectParticleState";
import { effectValue } from "./effectValue";

/**
 * Bind one particle of a stream, to tell its rotation in any of its states, or `null` for one that
 * is turned by its velocity or to the camera.
 *
 * A tumbling particle starts at an even random attitude and turns at an even
 * random rate about an even random axis (Shoemake, "Uniform random rotations",
 * Graphics Gems III, 1992). Lying down, its face points up and it keeps a
 * random heading. What it draws stays the same for its whole life, so it is drawn once.
 */
export function turnEffectParticle(
  seed: number,
  index: number,
  turn: IAutoMovieEffectRecipe.IParticle["turn"],
): (
  state: Pick<IEffectParticleState, "age" | "settled">,
) => IAutoMovieQuaternion | null {
  const tumble: IAutoMovieEffectRecipe.IParticleTumble | null =
    turn?.type === "tumble" ? turn : null;
  let flight: ((age: number) => IAutoMovieQuaternion) | null = null;
  let rest: IAutoMovieQuaternion | null = null;
  return ({ age, settled }) => {
    if (settled) {
      rest ??= lie();
      return { ...rest };
    }
    if (tumble === null) return null;
    flight ??= fly(tumble);
    return flight(age);
  };

  function lie(): IAutoMovieQuaternion {
    const half: number = tumble === null
      ? 0
      : Math.PI * effectValue(seed, index, 0x68656164);
    const sin: number = AutoMovieGeometryMath.sin(half) * Math.SQRT1_2;
    const cos: number = AutoMovieGeometryMath.cos(half) * Math.SQRT1_2;
    return { x: -cos, y: sin, z: sin, w: cos };
  }

  function fly(
    { min, max }: IAutoMovieEffectRecipe.IParticleTumble,
  ): (age: number) => IAutoMovieQuaternion {
    const share: number = effectValue(seed, index, 0x61747431);
    const first: number = 2 * Math.PI * effectValue(seed, index, 0x61747432);
    const second: number = 2 * Math.PI * effectValue(seed, index, 0x61747433);
    const height: number = 2 * effectValue(seed, index, 0x61786973) - 1;
    const around: number = 2 * Math.PI * effectValue(seed, index, 0x61786972);
    const rate: number = min +
      (max -
      min) * effectValue(seed, index, 0x72617465);
    const flat: number = Math.sqrt(1 - height * height);
    const [cos, sin] = [
      AutoMovieGeometryMath.cos(around),
      AutoMovieGeometryMath.sin(around),
    ];
    const start: IAutoMovieQuaternion = {
      x: Math.sqrt(1 - share) * AutoMovieGeometryMath.sin(first),
      y: Math.sqrt(1 - share) * AutoMovieGeometryMath.cos(first),
      z: Math.sqrt(share) * AutoMovieGeometryMath.sin(second),
      w: Math.sqrt(share) * AutoMovieGeometryMath.cos(second),
    };
    return (age) => {
      const angle: number = (rate * age) / 2;
      const turned: number = AutoMovieGeometryMath.sin(angle);
      const wide: number = flat * turned;
      return AutoMovieGeometryQuaternion.multiply(
        {
          x: wide * cos,
          y: height * turned,
          z: wide * sin,
          w: AutoMovieGeometryMath.cos(angle),
        },
        start,
      );
    };
  }
}
