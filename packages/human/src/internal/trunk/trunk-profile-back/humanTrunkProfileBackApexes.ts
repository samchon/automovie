import type { IAutoMovieHumanTrunkProfileBack } from "@automovie/interface";

/**
 * The heights of the lordosis' and the kyphosis' apexes on a profile: the
 * most anterior and the most posterior point of the back's midline between
 * two heights, scanned every 2 mm.
 *
 * @param lumbar Lower and upper height of the lumbar span, mm.
 * @param thoracic Lower and upper height of the thoracic span, mm.
 * @returns The lumbar apex's and the thoracic apex's heights, mm.
 */
export function humanTrunkProfileBackApexes(
  profile: IAutoMovieHumanTrunkProfileBack.IProfile,
  lumbar: IAutoMovieHumanTrunkProfileBack.ApexesLumbar,
  thoracic: IAutoMovieHumanTrunkProfileBack.ApexesThoracic,
): IAutoMovieHumanTrunkProfileBack.ApexesResult {
  function scan(from: number, to: number, sign: 1 | -1): number {
    let best: number = from;
    let value: number = -Infinity;

    for (let y: number = from; y <= to; y += 2) {
      const v: number = sign * profile.at(y);
      if (v > value) {
        value = v;
        best = y;
      }
    }
    return best;
  }

  return [scan(lumbar[0], lumbar[1], 1), scan(thoracic[0], thoracic[1], -1)];
}
