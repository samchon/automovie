import { AutoMovieArchetypeGarmentPiece } from "../../../../../primitives/garment/AutoMovieArchetypeGarmentPiece";
import { AutoMovieArchetypeGarmentSeam } from "../../../../../primitives/garment/AutoMovieArchetypeGarmentSeam";
import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentLimit,
  IAutoMovieGarmentOverlay,
  IAutoMovieGarmentSeam,
} from "@automovie/interface";

import type { AutoMovieArchetypeSock } from "../../../../../templates/garments/AutoMovieArchetypeSock";
import { garmentDifference } from "../garment-pattern/garmentDifference";

/** Cut a separate cuff and sew each reinforcement all round to its own half. */
export function sockTrims(
  params: AutoMovieArchetypeSock.IParams<IAutoMovieGarmentDeclaration.Formula>,
  halves: readonly IAutoMovieGarmentDeclaration.IPiece[],
): ITrims {
  const { band, profile = [], allowance } = params;
  const pouch = params.style === "footless" ? 0 : params.pouch ?? 0;
  const pieces: IAutoMovieGarmentDeclaration.IPiece[] = [];
  const seams: IAutoMovieGarmentSeam[] = [];
  const overlays: IAutoMovieGarmentOverlay[] = [];
  const limits: IAutoMovieGarmentLimit[] = [];
  const figures: IAutoMovieGarmentDeclaration.IFigure[] = [];
  const top: IAutoMovieGarmentDeclaration.Coordinate = { at: 0, plus: { bandLevel: 1 } };
  const front: IAutoMovieGarmentDeclaration.Coordinate = { at: pouch, plus: { cuffWidth: 1 } };
  const height: IAutoMovieGarmentDeclaration.Coordinate = { at: 0, plus: { height: 1 } };
  for (const i of profile.keys())
    limits.push(
      {
        path: `profile[${i}].height`,
        value: { at: 0, plus: { [`profile.${i}.height`]: 1 } },
        above: i === 0 ? "ankleHeight" : `profile.${i - 1}.height`,
        below: "bandLevel",
        reason: "leg sections rise from ankle to cuff",
      },
      {
        path: `profile[${i}].girth`,
        value: { at: 0, plus: { [`profile.${i}`]: 2 } },
        above: 0,
        reason: "each section encloses the leg",
      },
    );
  if (band) {
    limits.push({
      path: "band.height",
      value: band.height,
      above: 0,
      below: "legHeight",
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
            from: { x: front, y: top },
            allowance: allowance.seam,
          },
          {
            id: "cuff",
            from: { x: front, y: height },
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
      seams.push(...AutoMovieArchetypeGarmentSeam.sew({ id: panel, a: id, b: panel, runs: ["cuff"], others: ["base"] }).seams!);
    }
    for (const run of ["front", "back"])
      seams.push(...AutoMovieArchetypeGarmentSeam.sew({ id: `band.${run}`, a: "right.band", b: "left.band", runs: [run] }).seams!);
  }
  for (const key of ["heelGuard", "toeGuard"] as const) {
    const guard: AutoMovieArchetypeSock.IGuard | undefined = params[key];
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
    const start: string = `${key}.start`;
    const low: string = `${key}.low`;
    figures.push(
      { id: start, value: key === "heelGuard" ? inset : garmentDifference("length", inset, width) },
      { id: low, value: { type: "sum", values: ["footCentre", { type: "product", values: [-0.5, guard.height] }] } },
    );
    const x: IAutoMovieGarmentDeclaration.Coordinate = { at: 0, plus: { [start]: 1 } };
    const y: IAutoMovieGarmentDeclaration.Coordinate = { at: 0, plus: { [low]: 1 } };
    const right: IAutoMovieGarmentDeclaration.Coordinate = { at: width, plus: { [start]: 1 } };
    const upper: IAutoMovieGarmentDeclaration.Coordinate = { at: guard.height, plus: { [low]: 1 } };
    limits.push({
      path: `${key}.inset`,
      value: inset,
      minimum: 0,
      reason: "the guard lies inside the foot",
    });
    for (const { id, mirror, placement } of halves) {
      const panel: string = `${id}.${key}`;
      const strip = AutoMovieArchetypeGarmentPiece.strip({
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
        placement: placement && {
          ...placement,
          pivot: {
            x: { at: pouch, plus: { cuffWidth: 0.5, [start]: -1 } },
            y: { at: 0, plus: { height: 1, [low]: -1 } },
          },
          layer: 1,
        },
      });
      limits.push(...strip.limits!);
      const points = [
        { x, y },
        { x: right, y },
        { x: right, y: upper },
        { x, y: upper },
      ];
      for (const [i, edge] of ["bottom", "right", "top", "left"].entries())
        overlays.push(...AutoMovieArchetypeGarmentSeam.overlay({
          id: `${panel}.${edge}`,
          port: mirror ? {
            ...strip.ports[edge]!,
            spans: strip.ports[edge]!.spans.map((span) => ({ ...span, from: 1, to: 0 })),
          } : strip.ports[edge]!,
          onto: { piece: id, points: [points[i]!, points[(i + 1) % 4]!] },
        }).overlays!);
    }
  }
  return { figures, pieces, seams, overlays, limits };
}

interface ITrims {
  figures: IAutoMovieGarmentDeclaration.IFigure[];
  pieces: IAutoMovieGarmentDeclaration.IPiece[];
  seams: IAutoMovieGarmentSeam[];
  overlays: IAutoMovieGarmentOverlay[];
  limits: IAutoMovieGarmentLimit[];
}
