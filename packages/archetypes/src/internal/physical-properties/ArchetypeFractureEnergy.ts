import { AutoMovieEngineMath } from "@automovie/engine";
import type {
  IAutoMovieBinary64Dyadic,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * Admit the energy needed to give departing fragments the supplied momentum.
 * Their common velocity p/M has kinetic energy ||p||²/(2M), the minimum at
 * fixed total momentum. A threshold alone does not supply that energy.
 *
 * The comparison ||p||² <= 2 M E uses the exact dyadic values of its binary64
 * inputs. Integer significands and exponent alignment avoid both overflow and
 * a tolerance that could admit the next float below a boundary. On refusal,
 * positive binary64 bit patterns are monotonically ordered, so
 * bisection finds the least representable energy that is enough.
 * Parameter energy: The incident energy, finite and nonnegative, joules.
 * Parameter mass: The departing fragments' total finite positive mass, kilograms.
 * Parameter momentum: Their finite-component total momentum, kilogram metres per
 * second.
 * Returns: A sufficient result, or the least supported energy on refusal; null
 * means no finite binary64 energy suffices.
 * When a caller supplies invalid physical numeric inputs.
 */
export function ArchetypeFractureEnergy(
  energy: number,
  mass: number,
  momentum: IAutoMovieVector3,
):
  | IArchetypeFractureEnergyResultSufficient
  | IArchetypeFractureEnergyResultSufficientNot {
  if (energy < 0 || mass <= 0)
    throw new Error(
      "Fracture energy needs nonnegative energy and positive mass",
    );

  if (momentum.x === 0 && momentum.y === 0 && momentum.z === 0)
    return { sufficient: true };
  const squares: IAutoMovieBinary64Dyadic[] = [
    momentum.x,
    momentum.y,
    momentum.z,
  ]
    .filter((value: number): boolean => value !== 0)
    .map((value: number): IAutoMovieBinary64Dyadic => {
      const term: IAutoMovieBinary64Dyadic =
        AutoMovieEngineMath.decomposeFiniteBinary64(value);
      return {
        significand: term.significand * term.significand,
        exponent: 2 * term.exponent,
      };
    });
  const lowest: number = Math.min(
    ...squares.map((term: IAutoMovieBinary64Dyadic): number => term.exponent),
  );
  const massTerm: IAutoMovieBinary64Dyadic =
    AutoMovieEngineMath.decomposeFiniteBinary64(mass);

  /**
   * Compare exactly at one nonnegative finite candidate energy.
   */
  function enough(candidate: number): boolean {
    const budget: IAutoMovieBinary64Dyadic =
      AutoMovieEngineMath.decomposeFiniteBinary64(candidate);
    const power: number = massTerm.exponent + budget.exponent;
    const base: number = Math.min(lowest, power);
    let required: bigint = 0n;
    for (const term of squares)
      required += term.significand << BigInt(term.exponent - base);
    return (
      required <=
      (2n * massTerm.significand * budget.significand) << BigInt(power - base)
    );
  }
  if (enough(energy)) return { sufficient: true };
  if (!enough(Number.MAX_VALUE)) return { sufficient: false, minimum: null };

  // Positive finite bit patterns order their values; this view reads them.
  const view: DataView = new DataView(new ArrayBuffer(8));
  let low: bigint = 0n;
  let high: bigint = 0x7fefffffffffffffn;
  while (low < high) {
    const middle: bigint = (low + high) >> 1n;
    view.setBigUint64(0, middle, false);
    const candidate: number = view.getFloat64(0, false);
    if (enough(candidate)) high = middle;
    else low = middle + 1n;
  }
  view.setBigUint64(0, low, false);
  return { sufficient: false, minimum: view.getFloat64(0, false) };
}

/** The incident energy is enough for the fragments' momentum. */
interface IArchetypeFractureEnergyResultSufficient {
  /** Marks the energy as enough. */
  sufficient: true;
}

/** The incident energy is too little for the fragments' momentum. */
interface IArchetypeFractureEnergyResultSufficientNot {
  /** Marks the energy as too little. */
  sufficient: false;

  /**
   * The least binary64 energy that is enough, joules, or null when no finite
   * energy is.
   */
  minimum: number | null;
}
