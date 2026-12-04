import type { IAutoMovieHumanTrunkProfileBack } from "@automovie/interface";

export function apexes(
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
