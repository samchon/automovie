import type {
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanBinding,
} from "@automovie/interface";

/** Keep the balance a caller asks for while the hand works the part. */
export function bindHumanOperateBalance(
  balance: IAutoMovieMotionHumanBalance | undefined,
): Pick<IAutoMovieMotionHumanBinding, "balance"> {
  return balance === undefined
    ? {}
    : {
        balance: {
          from: { event: "strokeStart" },
          to: { event: "strokeEnd" },
          ...balance,
        },
      };
}
