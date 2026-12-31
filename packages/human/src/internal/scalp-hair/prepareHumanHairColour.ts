import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanHairBlend } from "../hair-material/IHumanHairBlend";
import type { IHumanHairStrands } from "./IHumanHairStrands";
import { layHumanHairDye } from "./layHumanHairDye";
import { pickHumanHairPigment } from "./pickHumanHairPigment";
import { toneHumanHair } from "./toneHumanHair";

/** Share one pigment per hair and one tone per station across all layers of a cover. */
export function prepareHumanHairColour(
  { count, points, keys }: Pick<IHumanHairStrands, "count" | "points" | "keys">,
  blend: IHumanHairBlend | null,
): {
  readonly tones: Float64Array;
  readonly dye: (hair: number, station: number) => AutoMovieVector3Tuple;
} {
  const tones: Float64Array = Float64Array.from({ length: points }, (_, k: number): number =>
    toneHumanHair(k / (points - 1)));
  if (blend === null) {
    const clear: AutoMovieVector3Tuple = [1, 1, 1];
    return { tones, dye: (): AutoMovieVector3Tuple => clear };
  }
  const shades: Map<AutoMovieVector3Tuple, AutoMovieVector3Tuple[]> = new Map();
  const hairs: AutoMovieVector3Tuple[][] = [];
  for (let i: number = 0; i < count; ++i) {
    const pigment: AutoMovieVector3Tuple = pickHumanHairPigment(keys[i]!, blend);
    let row: AutoMovieVector3Tuple[] | undefined = shades.get(pigment);
    if (row === undefined) {
      row = Array.from({ length: points }, (_, k: number): AutoMovieVector3Tuple =>
        layHumanHairDye(pigment, blend.dye, k / (points - 1)));
      shades.set(pigment, row);
    }
    hairs.push(row);
  }
  return { tones, dye: (hair, station): AutoMovieVector3Tuple => hairs[hair]![station]! };
}
