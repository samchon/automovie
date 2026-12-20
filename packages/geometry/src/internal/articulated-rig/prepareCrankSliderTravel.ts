/*
 * A crank-slider's slider, metres from its farthest place, with the crank
 * turned `turn` radians past its dead centre; r is the crank's throw, l the
 * rod's length and e the slider line's offset from the crank's axis.
 *
 * The slider's pin lies where the rod reaches the slider's line from the
 * crank pin, so with the crank at φ from that line it sits at
 * `x(φ) = r cos φ + sqrt(l² − (r sin φ − e)²)` (MuJoCo da8449a,
 * `model/slider_crank/slider_crank.xml`, Apache-2.0, closes this loop by its
 * equality constraint). It is farthest, `sqrt((l + r)² − e²)`, where crank and
 * rod are collinear, at φ0 = asin(e / (l + r)), the dead centre.
 */
export function prepareCrankSliderTravel(
  r: number,
  l: number,
  e: number,
): (turn: number) => number {
  if (e === 0) {
    // With no offset, rationalize the two losses from dead centre.
    // Subtracting the full rod and crank lengths would erase small turns.
    return (turn: number): number => {
      const rise = r * Math.sin(turn);
      const projection = Math.sqrt((l - rise) * (l + rise));
      return 0 - (2 * r * Math.sin(turn / 2) ** 2 + rise * rise / (l + projection));
    };
  }
  const dead: number = Math.asin(e / (l + r));
  const far: number = Math.sqrt((l + r) * (l + r) - e * e);
  return (turn: number): number => {
    const phi: number = turn + dead;
    const lift: number = r * Math.sin(phi) - e;
    return r * Math.cos(phi) + Math.sqrt(l * l - lift * lift) - far;
  };
}
