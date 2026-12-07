import type {
  IAutoMovieMotionHumanBodyFitTypes,
  IAutoMovieMotionHumanBodyFitTypesBalance,
} from "@automovie/interface";

// Admit older boolean and untagged bearing selections at the fit boundary.
export function normalizeBalance(
  balance: IAutoMovieMotionHumanBodyFitTypes.BalanceInput | undefined,
): IAutoMovieMotionHumanBodyFitTypesBalance | undefined {
  if (balance === undefined || balance === false) return undefined;
  if (balance === true) return { type: "feet" };
  if (balance.type === undefined)
    return { type: "parts", parts: balance.parts };
  return balance;
}
