/**
 * Construct a rectangular wall-plane cut rim `[x, y]` in metres (`+X` across, `+Y` up)
 * centered horizontally on the wall-opening midpoint for `IAutoMoviePartOpening.cut`.
 */
export function panelCutProfile(
  width: number,
  height: number,
  sill = 0,
): readonly (readonly [number, number])[] {
  const halfWidth: number = width / 2;
  return [
    [-halfWidth, sill],
    [halfWidth, sill],
    [halfWidth, sill + height],
    [-halfWidth, sill + height],
  ];
}
