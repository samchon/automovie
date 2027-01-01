import type { AutoMovieArchetypeGarmentClosure } from "../../../primitives/garment/AutoMovieArchetypeGarmentClosure";
import { AutoMovieArchetypeGarmentFastening } from "../../../primitives/garment/AutoMovieArchetypeGarmentFastening";

/**
 * The buttons down a piece, `<prefix>0` at the first mark and so on, each a site with its solid.
 */
export function placketPart({
  prefix,
  piece,
  marks,
  body,
}: AutoMovieArchetypeGarmentClosure.IPlacket): Required<Pick<AutoMovieArchetypeGarmentClosure.IPart, "sites" | "solids">> {
  const mounts = marks.map((mark, i) =>
    AutoMovieArchetypeGarmentFastening.hardware({
      site: {
        type: "ledge",
        id: `${prefix}${i}`,
        at: {
          type: "mark",
          piece,
          point: mark.point,
          toward: mark.toward,
        },
      },
      body,
    }),
  );
  return {
    sites: mounts.flatMap((mount) => mount.sites ?? []),
    solids: mounts.flatMap((mount) => mount.solids ?? []),
  };
}
