/**
 * Corners of a pin-tumbler blade as shares of its length and width: a straight
 * back, a pointed tip and five cuts of unequal depth. Estimated.
 */
export const KEY_BLADE_CORNERS: readonly {
  /** Place along the blade, a share of its length. */
  readonly along: number;

  /** Place across the blade from its middle, a share of its width. */
  readonly across: number;
}[] = [
  { along: 0, across: -0.5 },
  { along: 0.92, across: -0.5 },
  { along: 1, across: -0.1 },
  { along: 0.9, across: 0.2 },
  { along: 0.82, across: -0.05 },
  { along: 0.74, across: 0.3 },
  { along: 0.66, across: 0.05 },
  { along: 0.58, across: 0.35 },
  { along: 0.5, across: -0.1 },
  { along: 0.42, across: 0.3 },
  { along: 0.34, across: 0.1 },
  { along: 0.26, across: 0.5 },
  { along: 0, across: 0.5 },
];
