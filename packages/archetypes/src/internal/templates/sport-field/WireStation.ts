type Pair = readonly [number, number];

/** A corner of a wire digit, or a circular/elliptic bend. */
export type WireStation =
  | { readonly at: Pair }
  | {
      readonly center: Pair;
      readonly radii: Pair;
      readonly from: number;
      readonly to: number;
    };
