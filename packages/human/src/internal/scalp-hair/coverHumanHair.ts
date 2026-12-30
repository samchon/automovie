import type {
  AutoMovieVector3Tuple,
  IAutoMovieMesh,
} from "@automovie/interface";

import type { IHumanHairBlend } from "../hair-material/IHumanHairBlend";
import { HUMAN_HAIR_SOURCE_HEIGHT } from "./HUMAN_HAIR_SOURCE_HEIGHT";
import { HUMAN_STRAY_HAIR } from "./HUMAN_STRAY_HAIR";
import type { IHumanHairCover } from "./IHumanHairCover";
import type { IHumanHairGroup } from "./IHumanHairGroup";
import type { IHumanHairLockCard } from "./IHumanHairLockCard";
import type { IHumanHairShade } from "./IHumanHairShade";
import type { IHumanHairShell } from "./IHumanHairShell";
import type { IHumanHairStrands } from "./IHumanHairStrands";
import { bakeHumanHairLocks } from "./bakeHumanHairLocks";
import { colourHumanHair } from "./colourHumanHair";
import { coreHumanHair } from "./coreHumanHair";
import { emitHumanHairCards } from "./emitHumanHairCards";
import { emitHumanHairRibbons } from "./emitHumanHairRibbons";
import { groupHumanHair } from "./groupHumanHair";
import { layHumanHairCards } from "./layHumanHairCards";
import { prepareHumanHairColour } from "./prepareHumanHairColour";
import { strokeHumanHair } from "./strokeHumanHair";

/**
 * Cover a cut with an opaque core, strips baked from its own hairs and strokes over them.
 *
 * The locks are found again from the finished hairs, four for the root of their number and
 * at most 960. Hair that lies in none stays hair by hair: short hair, stray hair, hair that
 * stands, curls and ropes. A curl and a rope still close over a core. A lock too thin to
 * close and a hair that leaves the mass stay hair by hair too, for a strip would show them
 * as pale bands.
 *
 * Every width and place of the source holds for the size of its head, so the cut is taken to
 * that size once and what covers it is brought back.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the number of locks, the
 *   vertices of its portrait and the order in which it is made. Its portrait has no core,
 *   which its game mesh has
 *
 * @param cut Hair of the cut.
 * @param shade Light that reaches it.
 * @param head Middle of the head, figure metres, and the height of the vertex over it.
 * @param blend Colours of the hairs, null where they are all alike.
 */
export function coverHumanHair(
  cut: IHumanHairStrands,
  shade: Pick<IHumanHairShade, "open" | "sky" | "tilts">,
  { centre, height, shell }: {
    readonly centre: AutoMovieVector3Tuple;
    readonly height: number;
    readonly shell?: IHumanHairShell;
  },
  blend: IHumanHairBlend | null,
): IHumanHairCover {
  const { sky }: typeof shade = shade;
  const palette: ReturnType<typeof prepareHumanHairColour> = prepareHumanHairColour(cut, blend);
  const colours: Float32Array = colourHumanHair(cut, sky, blend, palette);
  const every: number[] = Array.from(
    { length: cut.count },
    (_: unknown, i: number): number => i,
  );
  const { locks }: IHumanHairStrands = cut;
  if (locks === undefined || (!locks.massed.includes(1) && !locks.singles.includes(0)))
    return {
      core: null,
      cards: null,
      strokes: null,
      ribbons: emitHumanHairRibbons(cut, shade, centre, colours, every),
    };
  const scale: number = height / HUMAN_HAIR_SOURCE_HEIGHT;
  const strands: IHumanHairStrands = {
    ...cut,
    positions: cut.positions.map(
      (value: number, i: number): number => centre[i % 3]! + (value - centre[i % 3]!) / scale,
    ),
  };
  const place = (value: number, axis: number): number => centre[axis]! +
    (value -
    centre[axis]!) * scale;
  const back = (mesh: IAutoMovieMesh): IAutoMovieMesh =>
    ({
      ...mesh,
      positions: Array.from(
        mesh.positions,
        (value: number, i: number): number => place(value, i % 3),
      ),
    });
  const floor: ((x: number, y: number, z: number) => number) | undefined = shell === undefined
    ? undefined
    : (x: number, y: number, z: number): number =>
      (shell.radius(x * scale, y * scale, z * scale) + CORE_CLEAR) / scale;
  const mass: ReturnType<typeof coreHumanHair> = coreHumanHair(
    strands,
    every.filter((hair: number): boolean => locks.massed[hair] === 1),
    (x: number, y: number, z: number): number =>
      shade.open(place(x, 0), place(y, 1), place(z, 2)),
    centre,
    palette,
    floor,
  );
  const strays: Set<number> = new Set(mass === null ? [] : every.filter((
    hair: number,
  ): boolean =>
    locks.singles[hair] === 0 && mass.outside(hair) >= APART));
  const hung: number[] = every.filter(
    (hair: number): boolean => locks.singles[hair] === 0 && !strays.has(hair),
  );
  const groups: readonly IHumanHairGroup[] = hung.length === 0
    ? []
    : groupHumanHair(
        strands,
        locks,
        hung,
        centre,
        Math.min(960, Math.round(4 * Math.sqrt(hung.length))),
      );
  const wide: readonly IHumanHairGroup[] = groups.filter(
    ({ members }: IHumanHairGroup): boolean => members.length > THIN,
  );
  const carried: Uint8Array = new Uint8Array(strands.count);
  for (const { members } of wide) for (const hair of members) carried[hair] = 1;
  const ribbons: IAutoMovieMesh = emitHumanHairRibbons(
    {
      ...cut,
      radii: strays.size === 0 ? cut.radii : cut.radii.map((radius: number, point: number): number =>
        strays.has(Math.floor(point / cut.points))
          ? Math.min(HUMAN_STRAY_HAIR, radius)
          : radius,
      ),
    },
    shade,
    centre,
    colours,
    every.filter((hair: number): boolean => carried[hair] === 0),
  );
  const core: IHumanHairCover["core"] = mass === null
    ? null
    : { mesh: back(mass.mesh), atlas: mass.atlas };
  if (wide.length === 0) return { core, cards: null, strokes: null, ribbons };
  const cards: readonly IHumanHairLockCard[] = layHumanHairCards(
    strands,
    wide,
    centre,
    CARDS,
  );
  const atlas: ReturnType<typeof bakeHumanHairLocks> = bakeHumanHairLocks(
    strands,
    sky,
    centre,
    cards,
    blend,
    palette,
  );
  const mesh: ReturnType<typeof emitHumanHairCards> = emitHumanHairCards(
    cards,
    atlas,
    centre,
  );
  return {
    core,
    cards: { mesh: back(mesh), atlas },
    strokes: back(
      strokeHumanHair(
        strands,
        sky,
        colours,
        cards,
        centre,
        ALL - mesh.positions.length / 3,
      ),
    ),
    ribbons,
  };
}

/** Most hairs of a lock that `bakeHumanHairLocks` draws thinner than a full one. */
const THIN: number = 8;

/** ESTIMATE: share of its way outside the mass from which a hair is seen by itself. */
const APART: number = 0.5;

/** Vertices of all strips. */
const CARDS: number = 34_000;

/** Vertices of strips and strokes together. */
const ALL: number = 64_000;

/** Minimum standoff of the outward core surface above the skull shell, figure metres. */
const CORE_CLEAR: number = 0.0004;
