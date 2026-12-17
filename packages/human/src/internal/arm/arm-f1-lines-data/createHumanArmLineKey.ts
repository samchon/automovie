import type {
  IAutoMovieHumanArmF1Lines,
} from "../../native-body/f1-contracts/IAutoMovieHumanArmF1Lines";

/**
 * Quarter shoulders in the order lateral-posterior, posterior-medial,
 * medial-anterior, anterior-lateral, held inside [0.02, 0.98].
 */
export function createHumanArmLineKey(
  lp: number,
  pm: number,
  ma: number,
  al: number,
): IAutoMovieHumanArmF1Lines.IShoulders {
  function hold(x: number): number {
    return Math.min(0.98, Math.max(0.02, x));
  }
  return {
    lateralPosterior: hold(lp),
    posteriorMedial: hold(pm),
    medialAnterior: hold(ma),
    anteriorLateral: hold(al),
  };
}
