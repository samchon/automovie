import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import { AutoMovieArchetypeGarment as G } from "../../models/garment/AutoMovieArchetypeGarment";
import type { IGarmentPart } from "./IGarmentPart";
import type { IGarmentPocket } from "./IGarmentPocket";
import { sewRuns } from "./sewRuns";

/**
 * The bag behind the mouth that `pocketMouth` cuts. It hangs from the upper lip, and its
 * other edges are sewn to the inner side of the piece, so that a hand comes between both.
 *
 * The bag is drawn in the chart of the piece, so both read the same points.
 */
export function pocketPart(
  panel: Pick<IAutoMovieGarmentDeclaration.IPiece, "id" | "grain" | "mirror" | "points" | "placement">,
  { id, mouth: [from, to], corners, sewn = corners, depth, allowance, stand, plies }: IGarmentPocket,
): Required<Pick<IGarmentPart, "pieces" | "seams" | "overlays" | "finishes" | "sites">> {
  const { grain, mirror, points, placement } = panel;
  const bag: string = `${id}.bag`;
  const sides = [to, ...corners].map((corner, i) => ({
    id: `edge.${i}`,
    from: corner,
    allowance,
  }));
  const block: G.IBlock = G.panel({
    id: bag,
    grain,
    mirror,
    points,
    placement: placement && {
      ...placement,
      translation: { ...placement.translation, z: stand },
    },
    runs: [{ id: "mouth", from, allowance }, ...sides],
  });
  const edges: G.IPort[] = sides.map((edge) => block.ports[edge.id]!);
  return {
    pieces: block.pieces,
    seams: [sewRuns(`${id}.hang`, panel.id, bag, [`${id}.upper`], ["mouth"])],
    overlays: G.overlay({
      id: bag,
      side: "inner",
      port: {
        runs: edges.flatMap((edge) => edge.runs),
        // The line keeps its corner order even on the mirrored chart.
        spans: edges.flatMap((edge) => mirror
          ? edge.spans.map((span) => ({ ...span, from: span.to, to: span.from }))
          : edge.spans),
      },
      onto: { piece: panel.id, points: [to, ...sewn, from] },
    }).overlays!,
    finishes: [{ opening: id, plies }],
    sites: [
      {
        type: "socket",
        id,
        depth,
        at: { type: "run", piece: panel.id, run: `${id}.lower` },
      },
    ],
  };
}
