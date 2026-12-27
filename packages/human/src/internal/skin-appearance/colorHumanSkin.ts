import type { IAutoMovieColor, IAutoMovieModel } from "@automovie/interface";

import { HUMAN_MOUTH_LINING_OWNERS } from "../skin-rig/HUMAN_MOUTH_LINING_OWNERS";
import type { IHumanEyePiece } from "../skin-rig/IHumanEyePiece";
import { HUMAN_MOUTH_MATERIALS } from "./HUMAN_MOUTH_MATERIALS";
import { HUMAN_SKIN_MATERIALS } from "./HUMAN_SKIN_MATERIALS";
import { paintHumanIris } from "./paintHumanIris";
import { resolveHumanEye } from "./resolveHumanEye";

/**
 * Colour a bound skin whose person states no colour.
 *
 * The lining of the mouth joins the lips in one surface with the skin, so its own
 * material `human.mucosa` reaches the picture as factors over that of the skin. A
 * person's own pigments replace the skin and the irises, and never the lining
 * (`prepareHumanSkinAppearance`).
 *
 * @param skin Names of the surface owners, and `[owner, station, phase]` per vertex.
 * @param eyes Vertices of each globe about its centre, and the iris on it.
 * @returns The materials of the skin, the eyes and the mouth, three factors per vertex of
 *   the skin or null without a lining, the factors of each globe or null where it stays
 *   white, and the number of vertices on the lining.
 */
export function colorHumanSkin(
  { owners, coordinates }: { readonly owners: readonly string[]; readonly coordinates: ArrayLike<number> },
  eyes: readonly { readonly positions: ArrayLike<number>; readonly iris?: IHumanEyePiece["iris"] }[],
): {
  readonly materials: IAutoMovieModel["materials"];
  readonly skin: number[] | null;
  readonly eyes: readonly (number[] | null)[];
  readonly lining: number;
} {
  const lining: readonly boolean[] = owners.map((name) =>
    HUMAN_MOUTH_LINING_OWNERS.has(name),
  );
  let count: number = 0;
  let skin: number[] | null = null;
  for (let v: number = 0; v < coordinates.length; v += 3) {
    if (!lining[coordinates[v]!]) continue;
    ++count;
    skin ??= new Array<number>(coordinates.length).fill(1);
    for (let c: number = 0; c < 3; ++c) skin[v + c] = MUCOSA[c]!;
  }
  return {
    materials: [...HUMAN_SKIN_MATERIALS, ...HUMAN_MOUTH_MATERIALS],
    skin,
    eyes: eyes.map(({ positions, iris }) =>
      iris
        ? Array.from(
            paintHumanIris(
              positions,
              resolveHumanEye(USUAL, iris.side, 0),
              iris.globe,
            ),
          )
        : null,
    ),
    lining: count,
  };
}

/** Own: the iris of a person who states none. */
const USUAL: Parameters<typeof resolveHumanEye>[0] = { iris: "brown" };

/** Factors over the usual skin that give the lining the colour of its material. */
const MUCOSA: readonly number[] = ((): number[] => {
  const colorOf = (
    materials: IAutoMovieModel["materials"],
    name: string,
  ): IAutoMovieColor =>
    materials.find(({ id }) => id === name)!.baseColor;
  const [under, own]: readonly IAutoMovieColor[] = [
    colorOf(HUMAN_SKIN_MATERIALS, "human.skin"), colorOf(HUMAN_MOUTH_MATERIALS, "human.mucosa"),
  ];
  return [own!.r / under!.r, own!.g / under!.g, own!.b / under!.b];
})();
