import type {
  IAutoMovieGarmentDeclaration as D,
  IAutoMovieGarmentLimit,
  IAutoMovieGarmentOverlay,
  IAutoMovieGarmentSeam,
} from "@automovie/interface";

import type { AutoMovieArchetypeSock as Sock } from "../../models/garment/AutoMovieArchetypeSock";
import { declareStrip } from "../garment-assembly/declareStrip";
import { sewRuns } from "../garment-pattern/sewRuns";

/** Cut a separate cuff and sew each reinforcement all round to its own half. */
export function sockTrims(
  params: Sock.IParams,
  halves: readonly D.IPiece[],
): ITrims {
  const { band, height, profile = [], ankleHeight, allowance, cuff, pouch = 0 } = params;
  const pieces: D.IPiece[] = [];
  const seams: IAutoMovieGarmentSeam[] = [];
  const overlays: IAutoMovieGarmentOverlay[] = [];
  const limits: IAutoMovieGarmentLimit[] = [];
  const top: number = height - (band?.height ?? 0);
  for (const [i, level] of profile.entries())
    limits.push(
      { path: `profile[${i}].height`, value: level.height, above: profile[i - 1]?.height ?? ankleHeight, below: top,
        reason: "leg sections rise from ankle to cuff" },
      { path: `profile[${i}].girth`, value: level.girth, above: 0, reason: "each section encloses the leg" },
    );
  if (band) {
    limits.push({
      path: "band.height",
      value: band.height,
      above: 0,
      below: height - ankleHeight,
      reason: "the cuff sits above the ankle",
    });
    for (const { id, grain, mirror, placement } of halves) {
      const panel: string = `${id}.band`;
      pieces.push({
        id: panel,
        grain,
        mirror,
        placement,
        fabric: band.fabric,
        plies: band.plies,
        runs: [
          { id: "base", from: { x: pouch, y: top }, allowance: allowance.seam },
          {
            id: "front",
            from: { x: pouch + cuff / 2, y: top },
            allowance: allowance.seam,
          },
          {
            id: "cuff",
            from: { x: pouch + cuff / 2, y: height },
            allowance: allowance.cuff,
            opening: "cuff",
          },
          {
            id: "back",
            from: { x: pouch, y: height },
            allowance: allowance.seam,
          },
        ],
      });
      seams.push(sewRuns(panel, id, panel, ["cuff"], ["base"]));
    }
    for (const run of ["front", "back"])
      seams.push(sewRuns(`band.${run}`, "right.band", "left.band", [run]));
  }
  for (const key of ["heelGuard", "toeGuard"] as const) {
    const guard: Sock.IGuard | undefined = params[key];
    if (!guard) continue;
    const absent: boolean = params.style === "footless" ||
      key === "toeGuard" && params.style === "openToe";
    if (absent) {
      limits.push({
        path: key,
        value: 1,
        maximum: 0,
        reason: "omit the guard where the foot is open",
      });
      continue;
    }
    const { width, inset, fabric, plies } = guard;
    const x: number = key === "heelGuard"
      ? inset
      : params.length - inset - width;
    const y: number = params.foot / 4 - guard.height / 2;
    limits.push({
      path: `${key}.inset`,
      value: inset,
      minimum: 0,
      reason: "the guard lies inside the foot",
    });
    for (const { id, mirror, placement } of halves) {
      const panel: string = `${id}.${key}`;
      const strip = declareStrip({
        id: panel,
        width,
        length: guard.height,
        fabric,
        plies,
        mirror,
        allowance: 0,
      });
      pieces.push({
        ...strip.pieces[0]!,
        placement: placement && { ...placement, pivot: { x: pouch + cuff / 4 - x, y: height - y }, layer: 1 },
      });
      limits.push(...strip.limits!);
      const points = [
        { x, y },
        { x: x + width, y },
        { x: x + width, y: y + guard.height },
        { x, y: y + guard.height },
      ];
      for (const [i, edge] of ["bottom", "right", "top", "left"].entries())
        overlays.push({
          id: `${panel}.${edge}`, runs: mirror
            ? strip.ports[edge]!.spans.map((span) => ({ ...span, from: 1, to: 0 }))
            : strip.ports[edge]!.spans,
          onto: { piece: id, points: [points[i]!, points[(i + 1) % 4]!] },
        });
    }
  }
  return { pieces, seams, overlays, limits };
}

interface ITrims {
  pieces: D.IPiece[];
  seams: IAutoMovieGarmentSeam[];
  overlays: IAutoMovieGarmentOverlay[];
  limits: IAutoMovieGarmentLimit[];
}
