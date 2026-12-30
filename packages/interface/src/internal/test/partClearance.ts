import type { IAutoMoviePartBlocked, IAutoMoviePartClearance } from "../..";

type Bound = Pick<IAutoMoviePartBlocked, "gapUpperBound" | "gapUpperBoundExclusive">;
type Admits<Declaration extends Bound> = Declaration;
type Rejects<Assignable extends false> = Assignable;

/** Both kinds of witness retain the numeric bound on the public verdict. */
export type BlockedBounds = [
  Admits<{ gapUpperBound: 0.75 }>,
  Admits<{ gapUpperBound: 1; gapUpperBoundExclusive: true }>,
  Rejects<{ gapUpperBound: 1; gapUpperBoundExclusive: false } extends Bound ? true : false>,
  Rejects<{ gapUpperBoundExclusive: true } extends Bound ? true : false>,
  Rejects<"gapUpperBoundExclusive" extends keyof Exclude<IAutoMoviePartClearance, IAutoMoviePartBlocked> ? true : false>,
];
