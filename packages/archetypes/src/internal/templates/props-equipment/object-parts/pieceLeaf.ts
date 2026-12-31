import type { IAutoMovieModelDeclaration, IAutoMoviePartLeaf } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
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
 */
export function pieceLeaf(
  piece: IObjectPart.IPiece,
  weighed: boolean,
): IAutoMoviePartLeaf {
  return AutoMovieArchetypePart.leaf({
    element: {
      shape: piece.shape,
      material: piece.matter,
      weight: weightOf(piece, weighed),
      ...lookOf(piece),
    },
    ports: {
      ...piece.ports,
      base: placedPort({
        at: piece.mount,
        ...(piece.holdTurn === undefined ? {} : { turn: piece.holdTurn }),
      }),
      ...Object.fromEntries(
        Object.entries(piece.pins ?? {}).map(([name, { own }]) => [name, placedPort({ at: own })]),
      ),
    },
    ...(piece.sites !== undefined
      ? {
          sites: Object.fromEntries(
            Object.entries(piece.sites).map(([name, site]) => [
              name,
              {
                ...placedSurface(site),
                ...(site.project !== undefined ? { project: site.project } : {}),
              },
            ]),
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
): IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.Weight, string> {
  if (piece.drawn) return { type: "drawing" };
  if (piece.kg !== undefined) return { type: "measured", kg: piece.kg };
  const stated = piece.kgPerM3 ?? MATTER_DENSITIES[piece.matter];
  const absolute = typeof stated !== "number" && "absolute" in stated;
  const density = absolute ? stated.absolute : stated;
  if (piece.stock !== undefined)
    return { type: "density", kgPerM3: density, stock: piece.stock };
  return weighed && !absolute
    ? { type: "allocated", density }
    : { type: "density", kgPerM3: density };
}
