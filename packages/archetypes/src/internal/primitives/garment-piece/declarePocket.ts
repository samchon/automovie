import type { AutoMovieArchetypeGarmentPiece } from "../../../primitives/garment/AutoMovieArchetypeGarmentPiece";
import { AutoMovieArchetypeGarmentSeam } from "../../../primitives/garment/AutoMovieArchetypeGarmentSeam";
import { AutoMovieArchetypeGarmentChart } from "../../../primitives/garment/AutoMovieArchetypeGarmentChart";

/**
 * The bag behind the mouth that `opening` cuts. It hangs from the upper lip, and its
 * other edges are sewn to the inner side of the piece, so that a hand comes between both.
 *
 * The bag is drawn in the chart of the piece, so both read the same points.
 */
export function declarePocket({
  panel,
  pocket,
}: AutoMovieArchetypeGarmentPiece.IPocketPlacement): AutoMovieArchetypeGarmentPiece.IPocketBlock {
  const { grain, mirror, points, placement } = panel;
  const {
    id,
    mouth: [from, to],
    corners,
    sewn = corners,
    depth,
    allowance,
    stand,
    plies,
  } = pocket;
  const bag: string = `${id}.bag`;
  const sides = [to, ...corners].map((corner, i) => ({
    id: `edge.${i}`,
    from: corner,
    allowance,
  }));
  const block: AutoMovieArchetypeGarmentPiece.IBlock = AutoMovieArchetypeGarmentChart.panel({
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
  const edges: AutoMovieArchetypeGarmentPiece.IPort[] = sides.map((edge) => block.ports[edge.id]!);
  return {
    pieces: block.pieces,
    ports: block.ports,
    seams: AutoMovieArchetypeGarmentSeam.sew({
      id: `${id}.hang`,
      a: panel.id,
      b: bag,
      runs: [`${id}.upper`],
      others: ["mouth"],
    }).seams!,
    overlays: AutoMovieArchetypeGarmentSeam.overlay({
      id: bag,
      side: "inner",
      port: {
        runs: edges.flatMap((edge) => edge.runs),
        // The line keeps its corner order even on the mirrored chart.
        spans: edges.flatMap((edge) =>
          mirror
            ? edge.spans.map((span) => ({ ...span, from: span.to, to: span.from }))
            : edge.spans
        ),
      },
      onto: { piece: panel.id, points: [to, ...sewn, from] },
    }).overlays!,
    finishes: AutoMovieArchetypeGarmentSeam.finish({ opening: id, plies }).finishes!,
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
