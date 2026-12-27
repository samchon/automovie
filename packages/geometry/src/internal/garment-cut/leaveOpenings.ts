import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieGarmentEdge,
  IAutoMovieGarmentPanel,
  IAutoMovieGarmentPanelOpening,
  IAutoMovieGarmentSpan,
  IAutoMovieModelReader,
  IAutoMovieVector2,
} from "@automovie/interface";

import { familyFinding } from "../family/familyFinding";
import { placeInRing } from "../planar-outline/placeInRing";
import { planarRingFailure } from "../planar-region/planarRingFailure";
import type { ICutChart } from "./ICutChart";
import type { ICutInput } from "./ICutInput";
import { cutCross } from "./cutCross";
import { cutEdges } from "./cutEdges";
import { cutGaps } from "./cutGaps";
import { cutHoles } from "./cutHoles";
import { cutPresent } from "./cutPresent";

/**
 * Leave out each opening that does not lie on the cloth by itself, so that the rest can
 * be cut.
 *
 * A seam or an overlay that names a lip of it goes with it. The stretches that were sewn
 * there stay open under the name of the opening.
 */
export function leaveOpenings(
  garment: ICutInput["garment"],
  charts: ReadonlyMap<string, ICutChart>,
  values: ReadonlyMap<string, number>,
  near: number,
): {
  /** The pieces without the openings that are left out. */
  charts: ReadonlyMap<string, ICutChart>;
  /** Lost lips as `piece.lip`, with the opening of each. */
  runs: ReadonlyMap<string, string>;
  /** Names of openings that no edge bears any more. */
  openings: ReadonlySet<string>;
  seams: ReadonlySet<string>;
  overlays: ReadonlySet<string>;
  warnings: IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[];
} {
  const runs: Map<string, string> = new Map();
  const lost: { path: (string | number)[]; id: string; name: string; reason: string }[] = [];
  const names: Set<string> = new Set();
  const kept: Map<string, ICutChart> = new Map(charts);
  for (
    const [index, { id: piece, openings: drawn = [] }] of
    garment.pieces.entries()
  ) {
    const chart: ICutChart = charts.get(piece)!;
    const { openings = [], ...panel } = chart.panel;
    const clear: IAutoMovieGarmentPanelOpening[] = [];
    for (const opening of openings) {
      const reason: string | null = fault(opening, panel, clear, near);
      if (reason === null) {
        clear.push(opening);
        continue;
      }
      const name: string = `${piece}.${opening.id}`;
      lost.push({
        path: [
          "pieces",
          index,
          "openings",
          drawn.findIndex(
            ({ id, when }) => id === opening.id && cutPresent(values, when),
          ),
        ],
        id: opening.id,
        name,
        reason,
      });
      for (const lip of opening.lips) {
        runs.set(`${piece}.${lip.id}`, name);
        if (lip.opening !== undefined) names.add(lip.opening);
      }
    }
    if (clear.length < openings.length)
      kept.set(piece, { ...chart, panel: { ...panel, ...(clear.length && { openings: clear }) } });
  }
  const seams: Set<string> = new Set();
  const overlays: Set<string> = new Set();
  if (!lost.length)
    return { charts: kept, runs, openings: names, seams, overlays, warnings: [] };

  /** The stretches of each edge whose seam is lost. */
  const loose: Map<string, IAutoMovieGarmentEdge.ILoose[]> = new Map();
  /** What went with each opening, and the edges that stay open for it. */
  const hung: Map<string, { sewn: string[]; edges: string[] }> = new Map(
    lost.map(({ name }) => [name, { sewn: [], edges: [] }]),
  );
  /** Panels whose hanging seam to an opening on `piece` was lost (`panel\0piece -> opening`). */
  const hungPanels: Map<string, string> = new Map();
  const pieceOfOpening: Map<string, string> = new Map(
    lost.map(({ name }) => [name, name.slice(0, name.indexOf("."))]),
  );
  const drop = (
    kind: string, id: string, opening: string, present: readonly IAutoMovieGarmentSpan[], out: Set<string>,
  ): void => {
    out.add(id);
    const { sewn, edges } = hung.get(opening)!;
    sewn.push(`the ${kind} ${id}`);
    const hostPiece: string = pieceOfOpening.get(opening)!;
    for (const { panel, edge, from, to } of present) {
      const key: string = `${panel}.${edge}`;
      if (runs.has(key)) continue;
      if (kind === "seam" && panel !== hostPiece)
        hungPanels.set(`${panel}\0${hostPiece}`, opening);
      const stretches = loose.get(key) ?? [];
      loose.set(key, stretches);
      stretches.push({
        from: Math.min(from, to),
        to: Math.max(from, to),
        opening,
      });
      if (!edges.includes(key)) edges.push(key);
    }
  };
  for (const { id, a, b } of garment.seams) {
    const present = [...a, ...b].filter(({ when }) => cutPresent(values, when));
    const opening: string | undefined = present
      .map(({ panel, edge }) => runs.get(`${panel}.${edge}`))
      .find((name) => name !== undefined);
    if (opening !== undefined) drop("seam", id, opening, present, seams);
  }
  for (const { id, when, runs: spans, onto } of garment.overlays ?? []) {
    if (!cutPresent(values, when)) continue;
    const present = spans.filter(({ when: spanWhen }) =>
      cutPresent(values, spanWhen),
    );
    const opening: string | undefined =
      present.map(({ panel, edge }) => runs.get(`${panel}.${edge}`)).find((
        name,
      ) => name !== undefined) ??
      present.map(({ panel }) => hungPanels.get(`${panel}\0${onto.piece}`)).find((
        name,
      ) => name !== undefined);
    if (opening !== undefined) drop("overlay", id, opening, present, overlays);
  }

  const open = (panel: string) => (
    edge: IAutoMovieGarmentEdge,
  ): IAutoMovieGarmentEdge => {
    const stretches = loose.get(`${panel}.${edge.id}`);
    return stretches ? { ...edge, loose: stretches } : edge;
  };
  for (const [id, chart] of kept) {
    const { edges, openings, ...rest } = chart.panel;
    const free = open(id);
    kept.set(id, { ...chart, panel: {
      ...rest,
      edges: edges.map(free),
      ...(openings && {
        openings: openings.map(({ id: name, lips: [a, b] }) => ({ id: name, lips: [free(a), free(b)] as const })),
      }),
    } });
  }
  for (const { panel } of kept.values())
    for (const { opening } of cutEdges(panel))
      if (opening !== undefined) names.delete(opening);
  return {
    charts: kept,
    runs,
    openings: names,
    seams,
    overlays,
    warnings: lost.map(({ path, id, name, reason }) => {
      const { sewn, edges } = hung.get(name)!;
      return {
        ...familyFinding(
          "garment.cut",
          "conflict",
          path,
          id,
          `${reason}. It is left out${sewn.map((one) => `, with ${one}`).join("")}, and the rest is cut.${
            edges.length ? ` Nothing is sewn to ${edges.join(" and ")} there, which stays open.` : ""}`,
          "Draw both lips inside the outline, apart from each other between their ends and clear of the darts and the other openings.",
        ),
        severity: "warning" as const,
      };
    }),
  };
}

/** Why an opening does not lie on the cloth by itself, or null where it does. */
function fault(
  opening: IAutoMovieGarmentPanelOpening,
  panel: IAutoMovieGarmentPanel,
  others: readonly IAutoMovieGarmentPanelOpening[],
  near: number,
): string | null {
  const label: string = `Opening ${opening.id} of piece ${panel.id}`;
  const [ring] = cutGaps({ openings: [opening] }) as [IAutoMovieVector2[]];
  const failure: string | null = planarRingFailure(ring, label);
  if (failure) return failure;
  const outline: IAutoMovieVector2[] = panel.edges.flatMap(({ points }) =>
    points.slice(1),
  );
  if (
    crosses(ring, outline, near) ||
    ring.some((point) => placeInRing(point, outline, near) < 1)
  )
    return `${label} does not lie inside the outline`;
  if (cutHoles(panel).some((dart) => meets(ring, dart, near)))
    return `${label} meets a dart`;
  const met: number = cutGaps({ openings: others }).findIndex((other) =>
    meets(ring, other, near),
  );
  return met < 0 ? null : `${label} meets the opening ${others[met]!.id}`;
}

/** Whether two closed rings touch, cross or hold each other. */
function meets(
  a: readonly IAutoMovieVector2[], b: readonly IAutoMovieVector2[], near: number,
): boolean {
  return crosses(a, b, near) || a.some((point) => placeInRing(point, b, near) >= 0) ||
    b.some((point) => placeInRing(point, a, near) >= 0);
}

function crosses(
  a: readonly IAutoMovieVector2[], b: readonly IAutoMovieVector2[], near: number,
): boolean {
  const closed: IAutoMovieVector2[] = [...b, b[0]!];
  return a.some(
    (point, i) => cutCross(point, a[(i + 1) % a.length]!, [closed], near).length > 0,
  );
}
