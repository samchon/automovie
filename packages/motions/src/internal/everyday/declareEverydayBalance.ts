import type {
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanPartBalanceKeep,
} from "@automovie/interface";

/**
 * State the balance an author asked for, with the action's own part and window
 * where the author names none. An author who asks for none gets none.
 */
export function declareEverydayBalance<Instant extends string>(
  balance: IAutoMovieMotionHumanBalance | undefined,
  action: Pick<
    IAutoMovieMotionHumanBalance.IKeep<Instant>,
    "by" | "start" | "end"
  >,
): readonly IAutoMovieMotionHumanPartBalanceKeep<Instant>[] {
  if (balance === undefined) return [];
  const { by, weight, ramp, from, to }: IAutoMovieMotionHumanBalance = balance;
  return [
    {
      type: "balanceKeep",
      props: {
        by: by ?? action.by,
        ...(weight === undefined ? {} : { weight }),
        ...(ramp === undefined ? {} : { ramp }),
        start: action.start,
        end: action.end,
        ...(from === undefined ? {} : { from }),
        ...(to === undefined ? {} : { to }),
      },
    },
  ];
}
