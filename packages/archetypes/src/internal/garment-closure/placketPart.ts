import { AutoMovieArchetypeGarmentClosure } from "../../models/garment/AutoMovieArchetypeGarmentClosure";

/**
 * The buttons down a piece, `<prefix>0` at the first mark and so on, each a site with its solid.
 */
export function placketPart({ prefix, piece, marks, body }: AutoMovieArchetypeGarmentClosure.IPlacket): Required<
  Pick<ReturnType<typeof AutoMovieArchetypeGarmentClosure.hardware>, "sites" | "solids">
> {
  const mounts = marks.map((mark, i) => AutoMovieArchetypeGarmentClosure.hardware({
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
  }));
  return {
    sites: mounts.flatMap((mount) => mount.sites ?? []),
    solids: mounts.flatMap((mount) => mount.solids ?? []),
  };
}
