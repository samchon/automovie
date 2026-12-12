import { HUMAN_MOUTH_LINING_OWNERS } from "./HUMAN_MOUTH_LINING_OWNERS";

/**
 * The side of the mouth's slit each rim vertex lies on, read from the lining
 * it starts.
 *
 * The closed rims lie within `HUMAN_MOUTH_CLOSED` of the contact line, nearer
 * than the line's own interpolation error, so a rim vertex's height cannot
 * tell its lip. The cut can: its band leaves the slit's loop with the loop's
 * clock as its chart phase (`IAutoMovieConstructionPortBand`), and clock zero
 * points along the host's station (`IAutoMovieConstructionPortLoop`), up the
 * face. A rim vertex lies on the upper lip when the band's vertices sharing
 * its triangles have clocks of positive cosine in sum, on the lower when
 * negative. At a commissure, where the sum vanishes, the slit's field is
 * continuous and no side is needed.
 *
 * @param indices The skin's triangles.
 * @param coordinates `[owner, station, phase]` per vertex.
 * @param owners The surface owners' names.
 * @returns +1 above, -1 below and 0 elsewhere, per vertex.
 */
export function readHumanMouthRimSides(
  indices: readonly number[],
  coordinates: ArrayLike<number>,
  owners: readonly string[],
): Int8Array {
  const band: number = owners.indexOf("band.mouth");
  const lining: Uint8Array = new Uint8Array(owners.length);
  owners.forEach((name: string, oi: number): void => {
    if (HUMAN_MOUTH_LINING_OWNERS.has(name)) lining[oi] = 1;
  });
  const sum: Float64Array = new Float64Array(coordinates.length / 3);
  if (band !== -1)
    for (let t: number = 0; t < indices.length; t += 3) {
      let clock: number = 0;
      let banded: boolean = false;
      for (let k: number = 0; k < 3; ++k) {
        const v: number = indices[t + k]!;
        if (coordinates[3 * v] !== band) continue;
        clock += Math.cos(coordinates[3 * v + 2]!);
        banded = true;
      }
      if (!banded) continue;
      for (let k: number = 0; k < 3; ++k) {
        const v: number = indices[t + k]!;
        if (lining[coordinates[3 * v]!] === 0) sum[v] = sum[v]! + clock;
      }
    }
  const sides: Int8Array = new Int8Array(sum.length);
  for (let v: number = 0; v < sum.length; ++v)
    sides[v] = sum[v]! > 0 ? 1 : sum[v]! < 0 ? -1 : 0;
  return sides;
}
