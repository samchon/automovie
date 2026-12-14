/**
 * Precomputed local convex core geometry for direct convex-vs-convex GJK
 * contact queries.
 */
export type IContactConvexCore =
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
      readonly count: number;
      readonly gjkReady: boolean;
    };
