import type { IHumanHairBlend } from "../hair-material/IHumanHairBlend";
import type { IHumanHairAtlas } from "../scalp-hair/IHumanHairAtlas";
import type { IHumanHairCard } from "../scalp-hair/IHumanHairCard";
import type { IHumanHairPicture } from "../scalp-hair/IHumanHairPicture";
import type { IHumanHairRandom } from "../scalp-hair/IHumanHairRandom";
import type { IHumanHairTile } from "../scalp-hair/IHumanHairTile";
import { HUMAN_HAIR_ATLAS_GAP } from "../scalp-hair/HUMAN_HAIR_ATLAS_GAP";
import { bakeHumanHairAtlas } from "../scalp-hair/bakeHumanHairAtlas";
import { createHumanHairRandom } from "../scalp-hair/createHumanHairRandom";
import { dyeHumanHair } from "../scalp-hair/dyeHumanHair";
import { packHumanHairTiles } from "../scalp-hair/packHumanHairTiles";
import type { IHumanLashCards } from "./IHumanLashCards";
import type { IHumanLashRoot } from "./IHumanLashRoot";
import type { IHumanLashRow } from "./IHumanLashRow";
import type { IHumanLashSet } from "./IHumanLashSet";
import type { IHumanLashShafts } from "./IHumanLashShafts";
import { layHumanLashCards } from "./layHumanLashCards";
import { sampleHumanLashShafts } from "./sampleHumanLashShafts";
import { taperHumanLash } from "./taperHumanLash";

/**
 * Cover the lashes of one side with cards baked from them.
 *
 * `layHumanLashCards` lays two crossed strips along each lash and
 * `bakeHumanHairAtlas` draws the lash once for both. The strips are bound where
 * their lash is bound, so they leave the lid at its root in every pose.
 *
 * @param set Lashes of one side.
 * @param positions Skin of the set's generation, which every pose has to match.
 */
export function coverHumanLashes(
  set: IHumanLashSet,
  positions: ArrayLike<number>,
): IHumanLashCards {
  const { count, segments, rows }: IHumanLashSet = set;
  const points: number = segments + 1;
  const lashes: readonly IHumanLashRoot[] = rows.flatMap(
    ({ roots }: IHumanLashRow): readonly IHumanLashRoot[] => roots,
  );
  const laid: ReturnType<typeof layHumanLashCards> = layHumanLashCards(lashes);
  const cards: readonly IHumanHairCard[] = laid.map(
    ({ card }: typeof laid[number]): IHumanHairCard => card,
  );
  // Pack tiles once for UV layout without building strand raster buffers or rasterizing before draw() is requested.
  const layout: ReturnType<typeof packHumanHairTiles> = packHumanHairTiles(
    cards,
    SIZE,
    HUMAN_HAIR_ATLAS_GAP,
  );
  const { tiles }: ReturnType<typeof packHumanHairTiles> = layout;
  type Raster = Parameters<typeof bakeHumanHairAtlas>[0];
  let cachedStrands: { readonly strands: Raster; readonly thickest: number } | null = null;
  function draw(blend: IHumanHairBlend | null): IHumanHairAtlas {
    if (cachedStrands === null) {
      const random: IHumanHairRandom = createHumanHairRandom(DYES);
      // The laid cards already hold the paths. A raster only needs
      // one taper shared by all lashes, and one radius and key each.
      // Round to float only after scaling by the individual radius.
      const taper: Float64Array = Float64Array.from(
        { length: points }, (_: unknown, k: number): number => taperHumanLash(k / segments),
      );
      const radii: Float32Array = new Float32Array(count * points);
      const keys: Uint32Array = new Uint32Array(count);
      let thickest: number = 0;
      for (let lash: number = 0; lash < count; ++lash) {
        const radius: number = lashes[lash]!.radius;
        thickest = Math.max(thickest, radius);
        for (let k: number = 0; k < points; ++k)
          radii[points * lash + k] = radius * taper[k]!;
        random.next();
        keys[lash] = random.key();
      }
      cachedStrands = { strands: { points, radii, keys }, thickest };
    }
    const { strands, thickest } = cachedStrands;
    const colours: Float32Array = new Float32Array(3 * count * points).fill(1);
    if (blend !== null)
      for (let lash: number = 0; lash < count; ++lash)
        for (let k: number = 0; k < points; ++k)
          colours.set(dyeHumanHair(strands.keys[lash]!, blend, k / segments), 3 * (points * lash + k));
    return bakeHumanHairAtlas(
      strands,
      colours,
      new Float32Array(count * points).fill(1),
      cards,
      SIZE,
      thickest,
      layout,
    );
  }

  const kept: readonly number[] = cards[0]!.rows;
  const stations: number = kept.length;
  const uvs: number[] = [];
  const indices: number[] = [];
  const [above, below]: IHumanLashRoot[][] = [[], []];
  laid.forEach(({ card, crossed, radius }: typeof laid[number], lash: number): void => {
    const { side: eye, row, order, corners, weights, seat }: IHumanLashRoot = lashes[lash]!;
    const { x, y, width, height }: IHumanHairTile = tiles[lash]!;
    for (const strip of [card.rails, crossed])
      for (const side of [0, 1]) {
        const first: number = uvs.length / 2;
        for (const [k, row] of kept.entries()) {
          uvs.push((x + width * side) / SIZE, (y + height * card.along[row]!) / SIZE);
          if (side === 0 || k === 0) continue;
          const vertex: number = first + k;
          indices.push(
            vertex - stations - 1, vertex - 1, vertex - stations,
            vertex - 1, vertex, vertex - stations,
          );
        }
        (row === "upper" ? above : below)!.push({
          side: eye, row, order, corners, weights, seat, radius, length: card.length,
          path: Float64Array.from(kept.flatMap((row: number): number[] =>
            [0, 1, 2].map((axis: number): number => strip[6 * row + 3 * side + axis]!))),
        });
      }
  });
  const rails: readonly [IHumanLashRow, IHumanLashRow] = [
    { ...rows[0], roots: above! },
    { ...rows[1], roots: below! },
  ];
  const size: number = 3 * stations * 4 * count;
  return {
    rails: {
      ...set,
      rows: rails,
      count: 4 * count,
      segments: stations - 1,
      sample(
        current: ArrayLike<number>,
        out: IHumanLashShafts = { points: new Float64Array(size) },
      ): IHumanLashShafts {
        if (current.length !== positions.length)
          throw new Error("Lash sampling needs the skin generation it was bound to");
        if (out.points.length !== size)
          throw new RangeError("Lash buffers do not match the set");
        sampleHumanLashShafts(rails, current, out);
        return out;
      },
    },
    uvs: Float32Array.from(uvs),
    indices: Uint32Array.from(indices),
    draw(blend: IHumanHairBlend | null): IHumanHairPicture {
      return { width: SIZE, height: SIZE, shade: draw(blend).shade };
    },
  };
}

/** Opens the colours of the lashes apart from their growth. */
const DYES: number = 0x51ed270b;

/** Edge of the picture, texels. */
const SIZE: number = 512;
