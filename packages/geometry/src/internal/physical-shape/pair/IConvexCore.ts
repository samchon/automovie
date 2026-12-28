import type { prepareHullSupport } from "../support/prepareHullSupport";

/**
 * The convex core of a shape in its own frame: a round shape without its ball, or a
 * polytope as it is.
 *
 * `gjkReady` tells whether the squares that a search over the core sums stay within
 * binary64.
 */
export type IConvexCore =
  | { readonly kind: "sphere"; readonly gjkReady: boolean }
  | {
      readonly kind: "capsule";
      readonly halfLength: number;
      readonly gjkReady: boolean;
    }
  | {
      readonly kind: "box";
      readonly hx: number;
      readonly hy: number;
      readonly hz: number;
      readonly gjkReady: boolean;
    }
  | {
      readonly kind: "hull";
      readonly coords: Float64Array;
      readonly support: ReturnType<typeof prepareHullSupport>;
      readonly count: number;
      readonly gjkReady: boolean;
    };
