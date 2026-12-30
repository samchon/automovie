import type { AutoMovieArchetypeProjectile } from "../../models/weapons/AutoMovieArchetypeProjectile";
import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { bodyGrip } from "../object-parts/bodyGrip";
import { boxPiece } from "../object-parts/boxPiece";
import { rodPiece } from "../object-parts/rodPiece";
import { FEATHER } from "../projectile-geometry/PROJECTILE_DRESS";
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
): Required<Pick<IObjectPart, "pieces" | "sites">> & Pick<IObjectPart, "groups"> {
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
    },
    ...(feathers && { groups: [vanes(feathers, radius)] }),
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

/** A four-sided point with the base on the end of the shaft. */
function headPiece(
  { length, width, kg }: { readonly length: Measure; readonly width: Measure; readonly kg: Measure | undefined },
  from: Measure,
): IObjectPart.IPiece {
  const radius: Measure = times(0.5, width);
  return {
    matter: "steel",
    at: [0, from, 0],
    ...(kg !== undefined ? { kg } : {}),
    shape: {
      type: "convex",
      points: [
        { x: radius, y: 0, z: 0 },
        { x: 0, y: 0, z: radius },
        { x: times(-1, radius), y: 0, z: 0 },
        { x: 0, y: 0, z: times(-1, radius) },
        { x: 0, y: length, z: 0 },
      ],
    },
    // The form fills the box of the head, whose middle is halfway up.
    drawing: drawProjectileHead().form,
  };
}

/** Feathers at equal angles about the shaft, the first toward `+Z`. */
function vanes(
  { count, length, height, place, thickness = VANE, mass }:
    AutoMovieArchetypeProjectile.IFletching & { readonly count: number },
  radius: Measure,
): IObjectPart.IGroup {
  const out: Measure = plus(radius, times(0.5, height));
  const angle: Measure = MEASURE.over(times(360, { dimension: "{vane}" }), count);
  return {
    index: "vane",
    count: { name: "count", value: count, least: 1, reason: "Stated fletching needs at least one vane." },
    each: {
      pieces: {
        "vane{vane.next}": {
          ...boxPiece([thickness, length, height], {
            matter: "paper",
            kg: times(MEASURE.over(1, count), mass),
            at: [0, place, 0],
            mount: [0, times(-0.5, length), times(-1, out)],
            turns: [{ axis: "y", degrees: angle }],
          }),
          drawing: FEATHER[1],
        },
      },
    },
  };
}
