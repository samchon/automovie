import type { IHumanHairBlend } from "../hair-material/IHumanHairBlend";
import type { IHumanHairAtlas } from "../scalp-hair/IHumanHairAtlas";
import type { IHumanHairCard } from "../scalp-hair/IHumanHairCard";
import type { IHumanHairPicture } from "../scalp-hair/IHumanHairPicture";
import type { IHumanHairRandom } from "../scalp-hair/IHumanHairRandom";
import type { IHumanHairStrands } from "../scalp-hair/IHumanHairStrands";
import type { IHumanHairTile } from "../scalp-hair/IHumanHairTile";
import { bakeHumanHairAtlas } from "../scalp-hair/bakeHumanHairAtlas";
import { createHumanHairRandom } from "../scalp-hair/createHumanHairRandom";
import type { IHumanLashCards } from "./IHumanLashCards";
import type { IHumanLashRoot } from "./IHumanLashRoot";
import type { IHumanLashRow } from "./IHumanLashRow";
import type { IHumanLashSet } from "./IHumanLashSet";
import type { IHumanLashShafts } from "./IHumanLashShafts";
import { layHumanLashCards } from "./layHumanLashCards";
import { readHumanLashFrame } from "./readHumanLashFrame";
import { sampleHumanLashShafts } from "./sampleHumanLashShafts";
import { taperHumanLash } from "./taperHumanLash";

/**
 * Cover the lashes of one side with cards baked from them.
 *
 * `layHumanLashCards` lays them and `bakeHumanHairAtlas` draws the lashes. No
 * card spans both lids.
 *
 * @param set Lashes of one side.
 * @param positions Skin at rest, metres.
 */
export function coverHumanLashes(set: IHumanLashSet, positions: ArrayLike<number>): IHumanLashCards {
  const { count, segments, rows }: IHumanLashSet = set;
  const points: number = segments + 1;
  const lashes: readonly IHumanLashRoot[] = rows.flatMap(({ roots }: IHumanLashRow): readonly IHumanLashRoot[] => roots);
  const way: Float64Array = set.sample(positions).points;
  const random: IHumanHairRandom = createHumanHairRandom(DYES);
  const strands: IHumanHairStrands = {
    count,
    points,
    positions: way,
    radii: Float32Array.from({ length: count * points }, (_: unknown, i: number): number =>
      lashes[Math.floor(i / points)]!.radius * taperHumanLash(i % points / segments)),
    tones: new Float32Array(count).fill(1),
    keys: Uint32Array.from({ length: count }, (): number => {
      random.next();
      return random.key();
    }),
  };
  const upper: number = rows[0].roots.length;
  const cards: readonly IHumanHairCard[] = [
    ...(upper === 0 ? [] : layHumanLashCards(way, points, 0, upper, 1)),
    ...(upper === count ? [] : layHumanLashCards(way, points, upper, count - upper, -1)),
  ];
  function draw(blend: IHumanHairBlend | null): IHumanHairAtlas {
    const dyes: IHumanHairRandom = createHumanHairRandom(DYES);
    const colours: Float32Array = new Float32Array(3 * count * points).fill(1);
    if (blend !== null)
      for (let lash: number = 0; lash < count; ++lash) {
        if (dyes.next() < blend.share) continue;
        for (let k: number = 0; k < points; ++k) colours.set(blend.pigment, 3 * (points * lash + k));
      }
    return bakeHumanHairAtlas(strands, colours, new Float32Array(count * points).fill(1), cards, SIZE);
  }
  const { tiles }: IHumanHairAtlas = draw(null);

  // A card turns as one piece with the lash nearest to its middle. Bound apart,
  // its edges would twist it wherever the lid bends, and its lashes with it.
  const frame: Float64Array = new Float64Array(12);
  const columns: number = cards[0]!.columns;
  const rails: IHumanLashRoot[] = cards.flatMap((card: IHumanHairCard): IHumanLashRoot[] => {
      const read = (column: number, k: number, axis: number): number => card.rails[3 * (columns * k + column) + axis]!;
      const middle: number = Math.floor(columns / 2);
      let near: number = Infinity;
      let host: IHumanLashRoot = lashes[card.group.leader]!;
      for (let lash: number = 0; lash < count; ++lash) {
        if (lashes[lash]!.row !== host.row) continue;
        const at: number = 3 * points * lash;
        const far: number = Math.hypot(
          way[at]! - read(middle, 0, 0), way[at + 1]! - read(middle, 0, 1), way[at + 2]! - read(middle, 0, 2),
        );
        if (far >= near) continue;
        near = far;
        host = lashes[lash]!;
      }
      readHumanLashFrame(positions, host, frame);
      return Array.from({ length: columns }, (_: unknown, column: number): IHumanLashRoot => {
        const path: Float64Array = new Float64Array(3 * points);
        for (let k: number = 0; k < points; ++k)
          for (let axis: number = 0; axis < 3; ++axis)
            for (let i: number = 0; i < 3; ++i)
              path[3 * k + axis]! += (read(column, k, i) - frame[i]!) * frame[3 + 3 * axis + i]!;
        return { ...host, order: column, length: card.length, path };
      });
    });
  const [above, below]: IHumanLashRoot[][] = (["upper", "lower"] as const).map((lid: "upper" | "lower"): IHumanLashRoot[] =>
    rails.filter(({ row }: IHumanLashRoot): boolean => row === lid));
  const laid: readonly [IHumanLashRow, IHumanLashRow] = [{ ...rows[0], roots: above! }, { ...rows[1], roots: below! }];
  const uvs: number[] = [];
  const indices: number[] = [];
  cards.forEach(({ along }: IHumanHairCard, card: number): void => {
    const { x, y, width, height }: IHumanHairTile = tiles[card]!;
    for (let column: number = 0; column < columns; ++column)
      for (let k: number = 0; k < points; ++k) {
        const vertex: number = points * (columns * card + column) + k;
        uvs.push((x + width * column / (columns - 1)) / SIZE, (y + height * along[k]!) / SIZE);
        if (column === 0 || k === 0) continue;
        indices.push(
          vertex - points - 1, vertex - 1, vertex - points,
          vertex - 1, vertex, vertex - points,
        );
      }
  });
  return {
    rails: {
      ...set,
      rows: laid,
      count: rails.length,
      vertices: Uint32Array.from(new Set(rails.flatMap(({ corners }: IHumanLashRoot): readonly number[] => corners))).sort(),
      sample(
        current: ArrayLike<number>,
        out: IHumanLashShafts = { points: new Float64Array(3 * points * rails.length) },
      ): IHumanLashShafts {
        if (current.length !== positions.length)
          throw new Error("Lash sampling needs the skin generation it was bound to");
        if (out.points.length !== 3 * points * rails.length)
          throw new RangeError("Lash buffers do not match the set");
        sampleHumanLashShafts(laid, current, out);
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

/** Opens the white lashes of a mixture. */
const DYES: number = 0x51ed270b;

/** Edge of the picture, texels. One is as wide as a quarter of a lash. */
const SIZE: number = 512;
