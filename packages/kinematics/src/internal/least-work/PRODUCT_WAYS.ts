/** Factors of the product rule: how many ways lead to order `k` with `j` of them in the first factor. */
export const PRODUCT_WAYS: readonly (readonly number[])[] = [
  [1],
  [1, 1],
  [1, 2, 1],
  [1, 3, 3, 1],
  [1, 4, 6, 4, 1],
];
