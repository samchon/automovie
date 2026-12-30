/** Closest segment share on an integer grid, including both ends. */
export function slitShare(along: bigint, square: bigint): readonly [bigint, bigint] {
  return square === 0n || along <= 0n ? [0n, 1n] : along >= square ? [1n, 1n] : [along, square];
}
