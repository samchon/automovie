import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieGarmentClosure,
  IAutoMovieGarmentCut,
  IAutoMovieGarmentDeclaration,
  IAutoMovieGarmentFinish,
  IAutoMovieGarmentLimit,
  IAutoMovieGarmentPanel,
  IAutoMovieGarmentSeam,
  IAutoMovieGarmentSpan,
  IAutoMovieGarmentTopology,
  IAutoMovieModelReader,
  IAutoMovieResult,
} from "@automovie/interface";

import { familyFinding } from "../family/familyFinding";
import { finiteInputs } from "../family/finiteInputs";
import type { ICutChart } from "./ICutChart";
import type { ICutInput } from "./ICutInput";
import { cutAmount } from "./cutAmount";
import { cutCoordinates } from "./cutCoordinates";
import { cutEdges } from "./cutEdges";
import { cutFold } from "./cutFold";
import { cutNear } from "./cutNear";
import { cutOutline } from "./cutOutline";
import { cutOverlay } from "./cutOverlay";
import { cutPlace } from "./cutPlace";
import { cutPresent } from "./cutPresent";
import { cutSite } from "./cutSite";
import { cutWidth } from "./cutWidth";
import { evaluateFigures } from "./evaluateFigures";
import { fitPanels } from "./fitPanels";
import { leaveOpenings } from "./leaveOpenings";
import { sewPanels } from "./sewPanels";

export function cutGarment(input: ICutInput): IAutoMovieResult<
  IAutoMovieGarmentCut, IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>, null
> {
  const { garment } = input;
  const errors: IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[] = [];
  const warnings: IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>[] = [];
  const invalid = finiteInputs("garment.cut", garment);
  if (invalid.length) {
    // A formula may copy a public input to several pieces. Name the declared
    // source once before evaluating any of its dependents.
    const figures = new Set<string>();
    for (const { segments } of invalid)
      if (segments[0] === "figures" && typeof segments[1] === "number")
        figures.add(garment.figures![segments[1]]!.id);
    const sources = new Set<string>();
    for (const limit of garment.limits ?? []) {
      const value = limit.value;
      if (sources.has(limit.path)) continue;
      if (typeof value === "number"
        ? !Number.isFinite(value)
        : "plus" in value && Object.keys(value.plus ?? {}).some((id) => figures.has(id))) {
        sources.add(limit.path);
        errors.push(
          familyFinding(
            "garment.cut",
            "range",
            fieldPath(limit.path),
            null,
            "The declared measurement is not finite.",
            "Supply a finite value for " + limit.path + ".",
          ),
        );
      } else if (
        !limit.when &&
        typeof value === "number" &&
        outside(limit, value)
      ) {
        sources.add(limit.path);
        errors.push(
          familyFinding(
            "garment.cut",
            "range",
            fieldPath(limit.path),
            value,
            limit.reason,
            `Adjust ${limit.path} to the specified range.`,
          ),
        );
      }
    }
    return {
      success: false,
      value: null,
      errors: errors.length ? errors : invalid,
    };
  }
  const figures: ReturnType<typeof evaluateFigures> = evaluateFigures(input);
  if (!figures.success) return figures;
  const values: Map<string, number> = figures.value;
  let path: (string | number)[] = ["pieces"];
  try {
    const { read } = cutCoordinates(values, new Map());
    const pending: IAutoMovieGarmentLimit[] = [];
    const unknowns = new Set(garment.unknowns?.map((item) => item.id));
    for (const limit of garment.limits ?? []) {
      const value = limit.value;
      if ((typeof value === "object" && ("across" in value ||
          Object.keys(value.plus ?? {}).some((id) => unknowns.has(id)))) ||
          [limit.when?.figure, limit.above, limit.below, limit.minimum, limit.maximum]
            .some((key) => typeof key === "string" && unknowns.has(key))) pending.push(limit);
      else check(limit);
    }
    for (const field of ["density", "spacing"] as const) {
      const value = garment[field];
      if (
        value !== undefined &&
        value !== null &&
        value <= 0 &&
        !errors.some((
        error,
      ) => error.segments[0] === field)
      )
        errors.push(familyFinding("garment.cut", "range", [field], value,
          "Invalid material " + field + ".", "Choose a positive " + field + "."));
    }
    for (const [i, { spacing, plies }] of garment.pieces.entries()) {
      if (spacing !== undefined && spacing <= 0)
        errors.push(familyFinding("garment.cut", "range", ["pieces", i, "spacing"], spacing,
          "Invalid spacing of a piece.", "Choose a positive spacing, or leave it to the garment."));
      if (plies !== undefined && plies < 1)
        errors.push(familyFinding("garment.cut", "range", ["pieces", i, "plies"], plies,
          "A piece has at least its own cloth.", "Count the cloths that the piece is made of."));
    }
    if (errors.length) return { success: false, value: null, errors };
    path = ["pieces"];
    const fitted: Map<string, ICutChart> = fitPanels(garment, values);
    for (const limit of pending) check(limit, fitted);
    if (errors.length) return { success: false, value: null, errors };
    const near: number = cutNear([...fitted.values()].map(({ panel }) => panel));
    const left: ReturnType<typeof leaveOpenings> = leaveOpenings(garment, fitted, values, near);
    warnings.push(...left.warnings);
    const { charts } = left;

    function check(
      limit: IAutoMovieGarmentLimit,
      drawn?: Map<string, ICutChart>,
    ): void {
      path = fieldPath(limit.path);
      if (!cutPresent(values, limit.when)) return;
      const value: number = typeof limit.value === "object" && "across" in limit.value
        ? cutWidth(limit.value, drawn!, values)
        : read(limit.value);
      if (outside(limit, value, values))
        // Computed figure or span expression can overflow to Infinity.
        errors.push(familyFinding("garment.cut", "range", path, Math.abs(value) === Infinity ? null : value,
          limit.reason, `Adjust ${limit.path} to the specified range.`));
    }
    const panels: IAutoMovieGarmentPanel[] = [];
    const outlines: IAutoMovieGarmentCut.IOutline[] = [];
    const placements: Map<string, IAutoMovieGarmentCut.IPlacement> = new Map();
    const openings: Map<string, number> = new Map();
    for (const [id, chart] of charts) {
      path = ["pieces", panels.length, "runs"];
      panels.push(chart.panel);
      outlines.push(cutOutline(chart.panel));
      if (chart.placement) placements.set(id, chart.placement);
      for (const edge of cutEdges(chart.panel))
        if (edge.opening !== undefined) {
          const length: number = (openings.get(edge.opening) ??
            0) +
            chart.lengths.get(edge.id)!;
          // Sum of run lengths on an opening can overflow to Infinity.
          if (Math.abs(length) === Infinity) {
            const run: number = garment.pieces[panels.length - 1]!.runs.findIndex(
              (r) => r.id === edge.id,
            );
            errors.push(
              familyFinding(
                "garment.cut",
                "range",
                run < 0 ? [...path.slice(0, -1), "openings"] : [...path, run, "opening"],
                edge.opening,
                "The total rim length overflowed.",
                "Reduce the lengths of the runs on this opening.",
              ),
            );
          }
          openings.set(edge.opening, length);
        }
    }
    const holds: IAutoMovieGarmentCut.IHold[] = [];
    for (const [i, { level, ...hold }] of (garment.holds ?? []).entries()) {
      if (left.openings.has(hold.opening)) continue;
      path = ["holds", i, "level"];
      holds.push(level === undefined ? hold : { ...hold, level: read(level) });
      if (!openings.has(hold.opening) || (hold.depth ?? 0) < 0)
        errors.push(familyFinding("garment.cut", "reference", ["holds", i], hold.opening,
          "The support has no matching rim or has negative depth.", "Select a cut opening and a nonnegative depth."));
    }
    for (
      const [i, { opening, girth, stretch }] of
      (garment.passages ?? []).entries()
    )
      if (left.openings.has(opening)) continue;
      else if (stretch && stretch.share <= 0)
        errors.push(familyFinding("garment.cut", "range", ["passages", i, "stretch", "share"], stretch.share,
          "An edge that stretches has a positive extension.", "State the measured extension, or leave out the stretch."));
      else if (
        girth <= 0 ||
        (openings.get(opening) ??
        0) * (1 +
        (stretch?.share ??
        0)) < girth
      )
        errors.push(familyFinding("garment.cut", "range", ["passages", i], openings.get(opening) ?? null,
          "The finished rim does not admit the specified girth.",
          "Provide a positive girth and an opening that reaches it, at its measured stretch if it has one."));
    const mirrored: Set<string> = new Set(
      garment.pieces.filter((piece) => piece.mirror).map((piece) => piece.id),
    );
    const reversed = (piece: string): boolean => mirrored.has(piece);
    const folds: Map<string, IAutoMovieGarmentCut.IFold> = new Map();
    for (const [i, fold] of (garment.folds ?? []).entries()) {
      path = ["folds", i];
      if (!cutPresent(values, fold.when)) continue;
      if ("runs" in fold.points && fold.points.runs.some(
        (run) => left.runs.has(`${fold.piece}.${run}`),
      )) continue;
      if (!fold.id || folds.has(fold.id))
        errors.push(familyFinding("garment.cut", "reference", [...path, "id"], fold.id,
          "The fold has a repeated or empty name.", "Name each fold of the garment once."));
      else folds.set(fold.id, cutFold(fold, reversed, charts, values, near));
    }
    const overlays: Map<string, IAutoMovieGarmentCut.IOverlay> = new Map();
    for (const [i, overlay] of (garment.overlays ?? []).entries()) {
      path = ["overlays", i];
      if (!cutPresent(values, overlay.when) || left.overlays.has(overlay.id))
        continue;
      if (!overlay.id || overlays.has(overlay.id))
        errors.push(familyFinding("garment.cut", "reference", [...path, "id"], overlay.id,
          "The overlay has a repeated or empty name.", "Name each overlay of the garment once."));
      else overlays.set(overlay.id, cutOverlay(overlay, reversed, charts, values, near));
    }
    const sites: Map<string, IAutoMovieGarmentCut.ISite> = new Map();
    for (const [i, site] of (garment.sites ?? []).entries()) {
      path = ["sites", i];
      if (!cutPresent(values, site.when)) continue;
      if (site.at.type === "opening" && left.openings.has(site.at.opening) ||
        site.at.type === "run" && left.runs.has(`${site.at.piece}.${site.at.run}`))
        continue;
      if (!site.id || sites.has(site.id))
        errors.push(familyFinding("garment.cut", "reference", [...path, "id"], site.id,
          "The site has a repeated or empty name.", "Name each site of the garment once."));
      else sites.set(site.id, cutSite(site, reversed, charts, new Set(openings.keys()), values, near));
    }
    const lost = ({ opening }: IAutoMovieGarmentFinish): boolean =>
      left.openings.has(opening) || left.overlays.has(opening);
    const finishes: readonly IAutoMovieGarmentFinish[] = garment.finishes ?? [];
    for (const [i, finish] of finishes.entries()) {
      if (lost(finish)) continue;
      const { opening, plies } = finish;
      if (
        (!openings.has(opening) &&
        !overlays.has(opening)) ||
        finishes.findIndex((
        one,
      ) => one.opening === opening) !== i
      )
        errors.push(familyFinding("garment.cut", "reference", ["finishes", i, "opening"], opening,
          "The finish names no edge of this cut, or one that is finished already.", "Name each finished opening or overlay once."));
      if (plies < 1)
        errors.push(familyFinding("garment.cut", "range", ["finishes", i, "plies"], plies,
          "An edge has at least its own cloth.", "Count the cloths that lie on each other at the edge."));
    }
    if (errors.length)
      return { success: false, value: null, errors, ...(warnings.length && { warnings }) };
    const seams: IAutoMovieGarmentSeam[] = garment.seams.filter(({ id }) => !left.seams.has(id)).map(
      (seam: IAutoMovieGarmentSeam): IAutoMovieGarmentSeam => ({
        ...seam,
        a: seam.a.filter(active),
        b: seam.b.filter(active),
      }),
    );
    path = ["closures"];
    const site = (
      { panel, point }: IAutoMovieGarmentDeclaration.IClosureSite,
    ): IAutoMovieGarmentClosure.ISite => {
      const { x, y } = cutCoordinates(values, charts.get(panel)?.landmarks ?? new Map()).point(
        point,
      );
      return { panel, point: { x: reversed(panel) ? -x : x, y } };
    };
    const closures: IAutoMovieGarmentClosure[] = (garment.closures ?? []).map(
      ({ id, left, right }) => ({ id, left: site(left), right: site(right) }),
    );
    path = ["seams"];
    const sewn: ReturnType<typeof sewPanels> = sewPanels(
      panels,
      seams,
      [...overlays.values()],
      [...folds.values()],
      closures,
      finishes.filter((finish) => !lost(finish)),
      garment.density,
      garment.spacing,
    );
    const places: IAutoMovieGarmentTopology.ISite[] = [];
    if (sewn.topology) for (const [id, site] of sites) {
      path =
        ["sites", garment.sites!.findIndex((row) => row.id === id && cutPresent(values, row.when))];
      places.push(cutPlace(site, sewn.topology, panels, near));
    }
    return {
      success: true,
      value: {
        name: garment.name,
        pattern: { panels: sewn.panels },
        outlines,
        solution: Object.fromEntries(values),
        seams,
        overlays: [...overlays.values()],
        folds: [...folds.values()],
        closures,
        density: garment.density,
        ...(garment.fabric && { fabric: garment.fabric }),
        topology: sewn.topology && { ...sewn.topology, ...(places.length && { sites: places }) },
        holds,
        sites: [...sites.values()],
        placements: Object.fromEntries(placements),
      },
      ...(warnings.length && { warnings }),
    };
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    errors.push(
      familyFinding(
        "garment.cut",
        "range",
        path,
        null,
        error.message,
        path[0] === "sites"
          ? "Place the site on a cut piece, by a run, a line with its cloth to the left or an opening in one part."
          : path[0] === "folds"
            ? "Draw the fold on a cut piece and state the angle that it rests at."
            : path[0] === "overlays"
              ? "Draw the line on a cut piece other than the one sewn onto it."
              : "Adjust the named dimensions or runs to make the stitch lines and seam correspondences consistent.",
      ),
    );
    return { success: false, value: null, errors, ...(warnings.length && { warnings }) };
  }

  function active(span: IAutoMovieGarmentSpan): boolean {
    return cutPresent(values, span.when);
  }
}

/** Before all figures are available, check independent numeric bounds only. */
function outside(
  limit: IAutoMovieGarmentLimit,
  value: number,
  values?: ReadonlyMap<string, number>,
): boolean {
  const bound = (amount: string | number): number | undefined => typeof amount === "number"
    ? amount
    : values
      ? cutAmount(values, amount)
      : undefined;
  const above = limit.above !== undefined ? bound(limit.above) : undefined;
  const below = limit.below !== undefined ? bound(limit.below) : undefined;
  const minimum = limit.minimum !== undefined
    ? bound(limit.minimum)
    : undefined;
  const maximum = limit.maximum !== undefined
    ? bound(limit.maximum)
    : undefined;
  // Computed figure or span expression can overflow to Infinity.
  return Math.abs(value) === Infinity
    || (above !== undefined && value <= above)
    || (below !== undefined && value >= below)
    || (minimum !== undefined && value < minimum)
    || (maximum !== undefined && value > maximum);
}

/** Resolve authored fields such as darts[0].depth in the compiler's path syntax. */
function fieldPath(path: string): (string | number)[] {
  return Array.from(path.matchAll(/[^.[\]]+|\[(\d+)\]/g), ([part, index]) =>
    index === undefined ? part : Number(index),
  );
}
