import type { IAutoMovieResolveBalanceOutcome } from "@automovie/interface";

export type IBalanceMoment = Pick<
  IAutoMovieResolveBalanceOutcome.IProps,
  "centre" | "velocity" | "impulse" | "at" | "support" | "first"
>;
