/**
 * Continue an oval armhole into the surrounding torso. The normalized
 * coordinates have unit radius on the eight by twelve perimeter.
 * Both displacements reach zero at the posterior blade rail, so its
 * bearing and measured place remain independent of the axillary fold.
 */
export function mapHumanShoulder(
  row: number, side: number, axilla: number, last: number, bladeColumn: number, bladeRow: number,
  ribColumn: number = 27, ribRow: number = axilla,
): { material: number; lateral: number } {
  const knot = Math.round(bladeColumn);
  const fixed = knot > 0 && knot < 9 ? knot : 0;
  const rib = Math.round(ribColumn);
  const front = rib > 21 && rib < 32 ? rib : 32;
  const u = (side - 15) / 6;
  const v = (row - axilla - 4) / 4;
  const d = Math.max(1, Math.abs(u), Math.abs(v));
  const x = u / d;
  const y = v / d;
  const fade = Math.max(0, 2 - d);
  const grade = Math.max(0, Math.min(1, (side - fixed) / (9 - fixed), (front - side) / (front - 21)));
  const weight = fade * fade * (3 - 2 * fade) * grade;
  const material = row + 4 * y * (Math.sqrt(1 - x * x / 2) - 1) * weight;
  let lateral = side + 6 * x * (Math.sqrt(1 - y * y / 2) - 1) * weight;
  if (fixed && side <= 9) {
    const amount = Math.min(side / fixed, (9 - side) / (9 - fixed));
    const taper = Math.min(1, row / Math.max(1, Math.min(bladeRow, axilla)),
      (last - row) / Math.max(1, last - Math.max(bladeRow, axilla + 8)));
    lateral += amount * (bladeColumn - fixed) * taper;
  }
  if (front < 32 && side >= 21) {
    // The anterior axillary fold stops on the costal rail. Match its
    // bearing while the median, the armhole and both ends remain fixed.
    const amount = Math.min((side - 21) / (front - 21), (32 - side) / (32 - front));
    const taper = Math.min(1, row / Math.max(1, ribRow), (last - row) / Math.max(1, last - ribRow));
    lateral += amount * (ribColumn - front) * taper;
  }
  return { material, lateral };
}
