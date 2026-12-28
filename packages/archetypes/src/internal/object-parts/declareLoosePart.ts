import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../models/core/AutoMovieArchetypePart";
import type { IObjectPart } from "./IObjectPart";
import { pieceLeaf } from "./pieceLeaf";

/**
 * Declare an object of one piece that nothing holds, such as a blanket, a cloth or a pillow.
 *
 * A limp piece is fast at every port that a fixed join leads to, so this one is the base itself.
 * Each of its places is a port of the same name too, by which another object can hold it there.
 *
 * @param piece The piece in the coordinates of the object, with its places in `sites`.
 */
export function declareLoosePart(
  piece: Omit<IObjectPart.IPiece, keyof IObjectPart.IPlaced | "mount" | "pins">,
): IAutoMoviePartAssembly {
  const leaf = pieceLeaf(piece, false);
  const places = Object.entries(leaf.sites ?? {});
  return AutoMovieArchetypePart.assemble({
    base: PIECE,
    uses: {
      [PIECE]: AutoMovieArchetypePart.use({
        ...leaf,
        ports: {
          ...leaf.ports,
          ...Object.fromEntries(
            places.map(([name, { frame }]) => [name, { frame, accepts: "both" as const }]),
          ),
        },
      }),
    },
    joins: {},
    ports: Object.fromEntries(
      ["base", ...places.map(([name]) => name)].map((name) => [
        name,
        AutoMovieArchetypePart.ref(PIECE, name),
      ]),
    ),
    sites: Object.fromEntries(
      places.map(([name]) => [name, AutoMovieArchetypePart.ref(PIECE, name)]),
    ),
    ...(piece.form !== undefined
      ? {
          controls: {
            [piece.form.control]: AutoMovieArchetypePart.ref(PIECE, piece.form.control),
          },
        }
      : {}),
  });
}

/** The use of its one piece. */
const PIECE = "body";
