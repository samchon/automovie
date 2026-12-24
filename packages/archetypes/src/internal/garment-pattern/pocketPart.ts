import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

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
  { id, mouth: [from, to], corners, sewn = corners, depth, allowance, stand }: IGarmentPocket,
): Required<Pick<IGarmentPart, "pieces" | "seams" | "overlays" | "finishes" | "sites">> {
  const { grain, mirror, points, placement } = panel;
  const bag: string = `${id}.bag`;
  const sides = [to, ...corners].map((corner, i) => ({ id: `edge.${i}`, from: corner, allowance }));
  return {
    pieces: [
      {
        id: bag,
        grain,
        mirror,
        points,
        placement: placement && {
          ...placement,
          translation: { ...placement.translation, z: stand },
        },
        runs: [{ id: "mouth", from, allowance }, ...sides],
      },
    ],
    seams: [sewRuns(`${id}.hang`, panel.id, bag, [`${id}.upper`], ["mouth"])],
    overlays: [
      {
        id: bag,
        side: "inner",
        runs: sides.map(({ id: edge }) => ({ panel: bag, edge, from: 0, to: 1 })),
        onto: { piece: panel.id, points: [to, ...sewn, from] },
      },
    ],
    // An estimate: the lip is turned once. It changes how stiff the mouth is.
    finishes: [{ opening: id, plies: 2 }],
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
