import type { IMassLevel } from "./IMassLevel";
import type { IMassPiece } from "./IMassPiece";
import type { IMassStep } from "./IMassStep";
import type { IMassTrace } from "./IMassTrace";
import { derivePolynomial } from "./derivePolynomial";
import { readPolynomial as read } from "./readPolynomial";

/**
 * Read motion and force inside a piece whose level movement is known.
 *
 * The force of the contacts is the mass times its acceleration less all other forces, and
 * the acceleration is `(carry x - press e + aside) / arm`.
 *
 * @param index Number of the piece.
 * @param begin Place and speed along x and place and speed along z at its begin.
 */
export function traceMassPiece(
  { pieces, steps, presses }: Pick<IMassLevel, "pieces" | "steps" | "presses">,
  index: number,
  begin: readonly number[],
): (at: number) => IMassTrace {
  const { length, mass, height, plane, drift, carry, press, arm, aside, outer }: IMassPiece = pieces[index]!;
  const own = presses[index]!;
  const rates = [carry, press, arm, height].map(derivePolynomial);
  return (at) => {
    const { place, speed, placed, sped }: IMassStep = steps[index]!(at);
    const [ratio, over]: readonly [number, number] = [
      at / length,
      mass / read(arm, at),
    ];
    const [grown, loaded, longer, risen] = rates.map((rate) => read(rate, at));
    const level = (["x", "z"] as const).map((axis, number) => {
      const [x, v]: readonly [number, number] = [
        begin[2 * number]!,
        begin[2 * number + 1]!,
      ];
      const [from, to]: readonly [number, number] = own
        ? [own[0][number]!, own[1][number]!]
        : [0, 0];
      const e: number = from + (to - from) * ratio;
      const sum = (factors: readonly number[]): number => factors[0]! * x + factors[1]! * v + factors[2]! * from + factors[3]! * to;
      const [own0, own1]: readonly [number, number] = [
        sum(place) + placed[number],
        sum(speed) + sped[number],
      ];
      const drive: number = read(carry, at) * own0 - read(press, at) * e + read(aside[axis], at);
      const change: number = grown! * own0 + read(carry, at) * own1 - loaded! * e - (read(press, at) * (to - from)) / length + read(derivePolynomial(aside[axis]), at);
      return {
        place: own0,
        speed: own1,
        point: own ? e + read(drift[axis], at) : own0,
        force: drive * over - read(outer[axis], at),
        rate: (change - (drive * longer! * over) / mass) * over - read(derivePolynomial(outer[axis]), at),
      };
    });
    const [x, z] = [level[0]!, level[1]!];
    return {
      place: { x: x.place, y: read(height, at), z: z.place },
      speed: { x: x.speed, y: risen!, z: z.speed },
      force: { x: x.force, y: own ? read(press, at) : 0, z: z.force },
      rate: { x: x.rate, y: own ? loaded! : 0, z: z.rate },
      point: {
        x: x.point,
        y: own ? read(plane, at) : read(height, at),
        z: z.point,
      },
    };
  };
}
