import type { AutoMovieArchetypeProjectile } from "../../models/weapons/AutoMovieArchetypeProjectile";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { MATTER_DENSITIES } from "../object-parts/MATTER_DENSITIES";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { product } from "../object-parts/product";
import { rodPiece } from "../object-parts/rodPiece";
import { tilted } from "../object-parts/tilted";
import { turnedPiece } from "../object-parts/turnedPiece";
import { drawProjectileHead } from "../projectile-geometry/drawProjectileHead";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/** Thickness of a feather's vane where its author states none, metres. Estimated. */
const VANE: number = 0.0005;

/**
 * A shaft upright on its nock at the origin, with a four-sided steel head and feathers where
 * it has them.
 *
 * @param size The whole length, the shaft's diameter and how far ahead of the nock it is
 *   pinched, metres.
 * @param head The head's length and its width from corner to corner, metres, and its own mass.
 * @param feathers The feathers and how many.
 * @param matter What the shaft is made of; ash when absent.
 */
export function projectileShaft(
  size: { readonly length: Measure; readonly diameter: Measure; readonly pinch: Measure },
  head:
    | { readonly length: Measure; readonly width: Measure; readonly kg: Measure | undefined }
    | undefined,
  feathers: (AutoMovieArchetypeProjectile.IFletching & { readonly count: number }) | undefined,
  matter: IObjectPart.Matter | undefined,
): Required<Pick<IObjectPart, "pieces" | "sites">> {
  const { length, pinch } = size;
  const radius: Measure = times(0.5, size.diameter);
  const wood: Measure = head === undefined ? length : less(length, head.length);
  const made: IObjectPart.Matter = matter ?? "wood";
  const hold = (y: Measure, long: Measure): IObjectPart.ISite => ({
    ...bodyGrip([0, y, 0], "y-z", long, radius, { matter: made }),
    holds: { turnX: { type: "open" } },
  });
  return {
    pieces: {
      shaft: rodPiece(radius, wood, {
        matter: made,
        ...(matter === undefined ? { kgPerM3: MATERIAL_DENSITIES.ash } : {}),
        at: [0, times(0.5, wood), 0],
      }),
      ...(head !== undefined ? { head: headPiece(head, wood) } : {}),
      ...(feathers !== undefined ? vanes(feathers, radius) : {}),
    },
    sites: {
      shaftGrip: hold(times(0.5, wood), wood),
      nockGrip: hold(pinch, pinch),
      nock: { turn: OBJECT_TURNS.Y_TO_NEG_Y, surface: { type: "point" }, matter: made },
      tip: {
        at: [0, length, 0],
        surface: { type: "point" },
        matter: head === undefined ? made : "steel",
      },
    },
  };
}

/** A cone round the four-sided point, which has two parts in pi of its volume. */
function headPiece(
  { length, width, kg }: { readonly length: Measure; readonly width: Measure; readonly kg: Measure | undefined },
  from: Measure,
): IObjectPart.IPiece {
  const radius: Measure = times(0.5, width);
  return {
    ...turnedPiece([{ y: 0, radius }, { y: length, radius: 0 }], {
      matter: "steel",
      at: [0, from, 0],
      kgPerM3: (2 / Math.PI) * MATTER_DENSITIES.steel,
      ...(kg !== undefined ? { kg } : {}),
    }),
    volume: product<string>(Math.PI / 3, radius, radius, length),
    // The form fills the box of the head, whose middle is halfway up.
    drawing: drawProjectileHead().form,
  };
}

/** Feathers at equal angles about the shaft, the first toward `+Z`. */
function vanes(
  { count, length, height, place, thickness = VANE, mass }:
    AutoMovieArchetypeProjectile.IFletching & { readonly count: number },
  radius: Measure,
): Record<string, IObjectPart.IPiece> {
  const out: Measure = plus(radius, 0.5 * height);
  return Object.fromEntries(
    Array.from({ length: count }, (_, k): [string, IObjectPart.IPiece] => {
      const angle: number = (360 * k) / count;
      return [
        `vane${k + 1}`,
        boxPiece([thickness, length, height], {
          matter: "paper",
          kg: mass / count,
          at: [
            times(out, { function: "sin", of: angle }),
            place + 0.5 * length,
            times(out, { function: "cos", of: angle }),
          ],
          turn: tilted("y", angle),
        }),
      ];
    }),
  );
}
