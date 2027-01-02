import type { IAutoMovieGarmentSite } from "@automovie/interface";

import type { AutoMovieArchetypeGarmentClosure } from "../../../primitives/garment/AutoMovieArchetypeGarmentClosure";
import { GARMENT_FASTENERS } from "./GARMENT_FASTENERS";
import { AutoMovieArchetypeGarmentFastening } from "../../../primitives/garment/AutoMovieArchetypeGarmentFastening";

/**
 * Where fingers take the slider of a zipper: it rests at `rest`, climbs to each mark as its
 * closure shuts and then to `top` where the zipper continues past its highest station.
 * Without a mark it publishes no site.
 */
export function pullPart({
  id,
  piece,
  closure,
  rest,
  marks,
  top,
  body,
}: AutoMovieArchetypeGarmentClosure.IPull): Required<Pick<AutoMovieArchetypeGarmentClosure.IPart, "sites" | "solids">> {
  if (marks.length === 0) return { sites: [], solids: [] };
  const mark = (where: AutoMovieArchetypeGarmentClosure.IMark): IAutoMovieGarmentSite.IMark => ({
    type: "mark",
    piece,
    point: where.point,
    toward: where.toward,
  });
  const stops: IAutoMovieGarmentSite.IStop[] = marks.map((where, i) => ({
    closure: `${closure}.${i}`,
    at: mark(where),
  }));
  if (top !== undefined)
    stops.push({
      closure: top.closure ?? `${closure}.${marks.length}`,
      at: mark(top),
    });
  const mount = AutoMovieArchetypeGarmentFastening.hardware({
    site: { type: "ledge", id, at: mark(rest), stops },
    body: body ?? GARMENT_FASTENERS.slider,
  });
  return { sites: mount.sites ?? [], solids: mount.solids ?? [] };
}
