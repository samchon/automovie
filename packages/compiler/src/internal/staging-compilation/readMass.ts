import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieResolvedMass,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Read the six numbers of each axis of a record at a second. */
export function readMass(
  { rate, interval }: Pick<IAutoMovieResolvedMass, "rate" | "interval">,
  numbers: Float64Array,
  second: number,
): IRead {
  const u: number = second - interval.start;
  const grown: number = AutoMovieGeometryMath.exp(rate * u);
  const faded: number = 1 / grown;
  const axes: readonly (readonly [number, number, number])[] = [0, 6, 12].map(
    (at) => {
      const [k0, k1, k2, k3, k4, k5] = numbers.subarray(at, at + 6);
      const [up, down]: readonly [number, number] = [k4! * grown, k5! * faded];
      return [
        k0! + u * (k1! + u * (k2! + u * k3!)) + up + down,
        k1! + u * (2 * k2! + 3 * u * k3!) + rate * (up - down),
        2 * k2! + 6 * u * k3! + rate * rate * (up + down),
      ];
    },
  );
  const take = (order: 0 | 1 | 2): IAutoMovieVector3 => ({
    x: axes[0]![order],
    y: axes[1]![order],
    z: axes[2]![order],
  });
  return { value: take(0), rate: take(1), change: take(2) };
}

/** A number in each axis with its first and second change per second. */
interface IRead {
  readonly value: IAutoMovieVector3;
  readonly rate: IAutoMovieVector3;
  readonly change: IAutoMovieVector3;
}
