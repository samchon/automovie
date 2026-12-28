import type { IAutoMovieModelDeclaration, IAutoMoviePartLeaf } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import { scaled } from "../authored-measures/scaled";
import type { IObjectPart } from "./IObjectPart";
import { MATTER_DENSITIES } from "./MATTER_DENSITIES";
import { MATTER_LOOKS } from "./MATTER_LOOKS";
import { placedPort } from "./placedPort";
import { placedSurface } from "./placedSurface";

/**
 * The leaf of one piece, with the port `base` at the place of its own axes that is mounted.
 *
 * @param piece The piece.
 * @param weighed Whether its object states a mass, of which the piece takes its part.
 * @param byVolume Whether allocated pieces in this object weigh by compiler-measured volume and density.
 */
export function pieceLeaf(
  piece: IObjectPart.IPiece,
  weighed: boolean,
  byVolume: boolean = false,
): IAutoMoviePartLeaf {
  return AutoMovieArchetypePart.leaf({
    element: {
      shape: piece.shape,
      material: piece.matter,
      weight: weightOf(piece, weighed, byVolume),
      ...lookOf(piece),
    },
    ports: {
      base: placedPort({ at: piece.mount }),
      ...Object.fromEntries(
        Object.entries(piece.pins ?? {}).map(([name, { own }]) => [name, placedPort({ at: own })]),
      ),
    },
    ...(piece.sites !== undefined
      ? {
          sites: Object.fromEntries(
            Object.entries(piece.sites).map(([name, site]) => [name, placedSurface(site)]),
          ),
        }
      : {}),
    ...(piece.drawing !== undefined ? { drawing: piece.drawing } : {}),
    ...(piece.yields !== undefined ? { yields: piece.yields } : {}),
    ...(piece.form !== undefined ? { form: piece.form } : {}),
  });
}

/** What the piece states of its look, with the color and the roughness of its matter elsewhere. */
function lookOf(
  piece: IObjectPart.IPiece,
): Pick<IAutoMoviePartLeaf.IElement, "color" | "roughness" | "opacity"> {
  const { color, roughness } = MATTER_LOOKS[piece.matter];
  return {
    color: piece.color ?? color,
    roughness: piece.roughness ?? roughness,
    ...(piece.opacity !== undefined ? { opacity: piece.opacity } : {}),
  };
}

function weightOf(
  piece: IObjectPart.IPiece,
  weighed: boolean,
  byVolume: boolean,
): IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.Weight, string> {
  if (piece.drawn) return { type: "drawing" };
  if (piece.kg !== undefined) return { type: "measured", kg: piece.kg };
  const density: number = piece.kgPerM3 ?? MATTER_DENSITIES[piece.matter];
  if (!weighed) return { type: "density", kgPerM3: density };
  if (byVolume || piece.volume === undefined) return { type: "allocated", density };
  return { type: "allocated", share: scaled(density, piece.volume) };
}
