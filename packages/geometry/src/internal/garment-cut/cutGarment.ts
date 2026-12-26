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
import { CutFault } from "./CutFault";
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
import { cutSolid } from "./cutSolid";
import { cutWidth } from "./cutWidth";
import { evaluateFigures } from "./evaluateFigures";
import { fitPanels } from "./fitPanels";
import { leaveOpenings } from "./leaveOpenings";
import { openEdges } from "./openEdges";
import { sewPanels } from "./sewPanels";

/**
 * Cut and sew a garment as it is stated.
 *
 * A size outside its declared range is drawn as stated, and a statement that this cloth
 * cannot have, such as a fold off its piece, is left out by itself. Both are told as errors
 * beside the cut, or as a warning where the range asks for one. What follows from a size or a figure that is told already is told as a
 * warning. There is no cut only where a piece cannot be drawn.
 */
export function cutGarment(input: ICutInput): IAutoMovieResult<
  IAutoMovieGarmentCut, Finding, IAutoMovieGarmentCut | null
> {
  const { garment: stated } = input;
  const errors: Finding[] = [];
  const warnings: Finding[] = [];
  const invalid = finiteInputs("garment.cut", stated);
  if (invalid.length) {
    // A formula may copy a public input to several pieces. Name the declared
    // source once before evaluating any of its dependents.
    const figures = new Set<string>();
    for (const { segments } of invalid)
      if (segments[0] === "figures" && typeof segments[1] === "number")
        figures.add(stated.figures![segments[1]]!.id);
    const sources = new Set<string>();
    for (const limit of stated.limits ?? []) {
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
        limit.severity !== "warning" &&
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
  if (!figures.success) errors.push(...figures.errors);
  const values: Map<string, number> = figures.value;
  /** Whether a figure or a size is told already, so that what comes later may follow from it. */
  let strained: boolean = !figures.success;
  let path: Path = ["pieces"];
  try {
    const { read } = cutCoordinates(values, new Map());
    const pending: IAutoMovieGarmentLimit[] = [];
    const unknowns = new Set(stated.unknowns?.map((item) => item.id));
    for (const limit of stated.limits ?? []) {
      const value = limit.value;
      if ((typeof value === "object" && ("across" in value ||
          Object.keys(value.plus ?? {}).some((id) => unknowns.has(id)))) ||
          [limit.when?.figure, limit.above, limit.below, limit.minimum, limit.maximum]
            .some((key) => typeof key === "string" && unknowns.has(key))) pending.push(limit);
      else check(limit);
    }
    for (const field of ["density", "spacing"] as const) {
      const value = stated[field];
      if (
        value !== undefined &&
        value !== null &&
        value <= 0 &&
        !errors.some((error) => error.segments[0] === field)
      )
        tell("range", [field], value, `Invalid material ${field}. The garment is cut without it.`, `Choose a positive ${field}.`);
    }
    for (const [i, { spacing, plies }] of stated.pieces.entries()) {
      if (spacing !== undefined && spacing <= 0)
        tell("range", ["pieces", i, "spacing"], spacing,
          "Invalid spacing of a piece. It takes that of the garment.", "Choose a positive spacing, or leave it to the garment.");
      if (plies !== undefined && plies < 1)
        tell("range", ["pieces", i, "plies"], plies,
          "A piece has at least its own cloth. It is cut from one.", "Count the cloths that the piece is made of.");
    }
    const garment: ICutInput["garment"] = {
      ...stated,
      density: stated.density === null || stated.density <= 0 ? null : stated.density,
      spacing: positive(stated.spacing),
      pieces: stated.pieces.map((piece) => ({
        ...piece,
        spacing: positive(piece.spacing),
        plies: piece.plies === undefined || piece.plies < 1 ? undefined : piece.plies,
      })),
    };
    strained ||= errors.length > 0;
    const { charts: fitted, faults } = fitPanels(garment, values);
    for (const fault of faults)
      leave(path, `${fault}. The pieces are drawn at the last values.`);
    for (const limit of pending) check(limit, fitted);
    strained ||= errors.length > 0;
    const near: number = cutNear([...fitted.values()].map(({ panel }) => panel));
    const clear: ReturnType<typeof leaveOpenings> = leaveOpenings(garment, fitted, values, near);
    warnings.push(...clear.warnings);
    const { charts } = clear;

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
        if (edge.opening !== undefined)
          openings.set(edge.opening, (openings.get(edge.opening) ?? 0) + chart.lengths.get(edge.id)!);
    }
    const holds: IAutoMovieGarmentCut.IHold[] = [];
    for (const [i, { level, depth, ...hold }] of (garment.holds ?? []).entries()) {
      if (clear.openings.has(hold.opening)) continue;
      if (!openings.has(hold.opening)) {
        tell("reference", ["holds", i], hold.opening, "The support has no matching rim. It is left out, and the rest is cut.",
          "Select a cut opening.");
        continue;
      }
      if (depth !== undefined && depth < 0)
        tell("range", ["holds", i, "depth"], depth, "The support has a negative depth. It holds only the rim.",
          "State a nonnegative depth.");
      attempt(["holds", i, "level"], () => holds.push({
        ...hold,
        ...(depth !== undefined && depth >= 0 && { depth }),
        ...(level !== undefined && { level: read(level) }),
      }));
    }
    for (
      const [i, { opening, girth, stretch }] of
      (garment.passages ?? []).entries()
    )
      if (clear.openings.has(opening)) continue;
      else if (stretch && stretch.share <= 0)
        tell("range", ["passages", i, "stretch", "share"], stretch.share,
          "An edge that stretches has a positive extension.", "State the measured extension, or leave out the stretch.");
      else if (
        girth <= 0 ||
        (openings.get(opening) ?? 0) * (1 + (stretch?.share ?? 0)) < girth
      )
        tell("range", ["passages", i], openings.get(opening) ?? null,
          "The finished rim does not admit the specified girth.",
          "Provide a positive girth and an opening that reaches it, at its measured stretch if it has one.");

    const mirrored: Set<string> = new Set(
      garment.pieces.filter((piece) => piece.mirror).map((piece) => piece.id),
    );
    const reversed = (piece: string): boolean => mirrored.has(piece);
    /** Where each statement that goes into the cut was declared. */
    const origins: Map<object, Path> = new Map();
    const keep = <T extends object>(at: Path, statement: T): T => {
      origins.set(statement, at);
      return statement;
    };
    /** What seams and overlays that are left out would have sewn. */
    const undone: { span: IAutoMovieGarmentSpan; name: string }[] = [];
    /** Overlays that are left out, whose finishes go with them. */
    const gone: Set<string> = new Set(clear.overlays);
    const undo = (name: string, spans: readonly IAutoMovieGarmentSpan[]): void => {
      for (const span of spans) undone.push({ span, name });
    };

    const folds: Map<string, IAutoMovieGarmentCut.IFold> = new Map();
    for (const [i, fold] of (garment.folds ?? []).entries()) {
      const at: Path = ["folds", i];
      attempt(at, () => {
        if (!cutPresent(values, fold.when)) return;
        if ("runs" in fold.points && fold.points.runs.some(
          (run) => clear.runs.has(`${fold.piece}.${run}`),
        )) return;
        if (named("fold", at, fold.id, folds))
          folds.set(fold.id, keep(at, cutFold(fold, reversed, charts, values, near)));
      });
    }
    const overlays: Map<string, IAutoMovieGarmentCut.IOverlay> = new Map();
    for (const [i, overlay] of (garment.overlays ?? []).entries()) {
      const at: Path = ["overlays", i];
      const cut: boolean = attempt(at, () => {
        if (!cutPresent(values, overlay.when) || clear.overlays.has(overlay.id))
          return;
        if (named("overlay", at, overlay.id, overlays))
          overlays.set(overlay.id, keep(at, cutOverlay(overlay, reversed, charts, values, near)));
        else undo(overlay.id, overlay.runs);
      });
      if (cut) continue;
      undo(overlay.id, overlay.runs);
      gone.add(overlay.id);
    }
    const sites: Map<string, IAutoMovieGarmentCut.ISite> = new Map();
    const stopIndex: Map<IAutoMovieGarmentCut.ISiteStop, number> = new Map();
    for (const [i, site] of (garment.sites ?? []).entries()) {
      const at: Path = ["sites", i];
      attempt(at, () => {
        if (!cutPresent(values, site.when)) return;
        if (site.at.type === "opening" && clear.openings.has(site.at.opening) ||
          site.at.type === "run" && clear.runs.has(`${site.at.piece}.${site.at.run}`))
          return;
        if (!named("site", at, site.id, sites)) return;
        const keptIndices: number[] = [];
        const prepared = site.type === "ledge" && site.stops
          ? {
              ...site,
              stops: site.stops.filter((stop, j) => {
                if (stop.at.type === "run" && clear.runs.has(`${stop.at.piece}.${stop.at.run}`))
                  return false;
                keptIndices.push(j);
                return true;
              }),
            }
          : site;
        const failed: Set<number> = new Set();
        const cut = cutSite(
          prepared,
          reversed,
          charts,
          new Set(openings.keys()),
          values,
          near,
          (index, error) => {
            failed.add(index);
            leaveOut([...at, "stops", keptIndices[index]!], error);
          },
        );
        if (cut.stops) {
          let k: number = 0;
          for (let index: number = 0; index < keptIndices.length; ++index)
            if (!failed.has(index)) stopIndex.set(cut.stops[k++]!, keptIndices[index]!);
        }
        sites.set(site.id, keep(at, cut));
      });
    }
    const lost = ({ opening }: IAutoMovieGarmentFinish): boolean =>
      clear.openings.has(opening) || gone.has(opening);
    const declared: readonly IAutoMovieGarmentFinish[] = garment.finishes ?? [];
    const finishes: IAutoMovieGarmentFinish[] = declared.filter((finish, i) => {
      if (lost(finish)) return false;
      const { opening, plies } = finish;
      const once: boolean = (openings.has(opening) || overlays.has(opening)) &&
        declared.findIndex((one) => one.opening === opening) === i;
      if (!once)
        tell("reference", ["finishes", i, "opening"], opening,
          "The finish names no edge of this cut, or one that is finished already. It is left out, and the rest is cut.",
          "Name each finished opening or overlay once.");
      if (plies < 1)
        tell("range", ["finishes", i, "plies"], plies, "An edge has at least its own cloth. It is left as it is cut.",
          "Count the cloths that lie on each other at the edge.");
      return once && plies >= 1;
    });
    let seams: IAutoMovieGarmentSeam[] = [];
    for (const [i, seam] of garment.seams.entries()) {
      if (clear.seams.has(seam.id)) continue;
      const at: Path = ["seams", i];
      if (!attempt(at, () => {
        seams.push(keep(at, { ...seam, a: seam.a.filter(active), b: seam.b.filter(active) }));
      })) undo(seam.id, [...seam.a, ...seam.b]);
    }
    const place = (
      { panel, point }: IAutoMovieGarmentDeclaration.IClosureSite,
    ): IAutoMovieGarmentClosure.ISite => {
      const { x, y } = cutCoordinates(values, charts.get(panel)?.landmarks ?? new Map()).point(
        point,
      );
      return { panel, point: { x: reversed(panel) ? -x : x, y } };
    };
    let closures: IAutoMovieGarmentClosure[] = [];
    for (const [i, { id, left, right }] of (garment.closures ?? []).entries()) {
      const at: Path = ["closures", i];
      attempt(at, () => {
        closures.push(keep(at, { id, left: place(left), right: place(right) }));
      });
    }

    const unsewn: Set<string> = new Set();
    let sewn: ReturnType<typeof sewPanels> | undefined;
    while (!sewn) {
      const { panels: open, opened } = openEdges(panels, [
        ...seams.flatMap(({ a, b }) => [...a, ...b]),
        ...[...overlays.values()].flatMap(({ runs }) => runs),
      ], undone);
      for (const name of opened) if (!unsewn.has(name)) {
        unsewn.add(name);
        leave(["seams"], `Unsewn edge ${name}. It is left open.`);
      }
      try {
        sewn = sewPanels(
          open,
          seams,
          [...overlays.values()],
          [...folds.values()],
          closures,
          finishes.filter((finish) => !lost(finish)),
          garment.density,
          garment.spacing,
        );
      } catch (error) {
        if (!(error instanceof RangeError)) throw error;
        const fault: object | null = error instanceof CutFault
          ? error.statement
          : null;
        if (!fault) {
          leave(["seams"], `${error.message}. The pieces are cut and not sewn.`);
          sewn = { panels: open, topology: null };
          break;
        }
        // A fold along an edge whose seam went with an opening follows from what is told of it.
        const follows: boolean = [...folds.values()].some((fold) => fold === fault &&
          panels.some((panel) => panel.id === fold.panel &&
            cutEdges(panel).some(({ id, loose }) => loose && fold.runs?.includes(id))));
        leaveOut(origins.get(fault)!, error, follows);
        // Each turn takes one statement away, so the turns end.
        for (const [id, fold] of folds) if (fold === fault) folds.delete(id);
        for (const [id, overlay] of overlays) if (overlay === fault) {
          overlays.delete(id);
          gone.add(id);
          undo(id, overlay.runs);
        }
        for (const seam of seams)
          if (seam === fault) undo(seam.id, [...seam.a, ...seam.b]);
        seams = seams.filter((seam) => seam !== fault);
        closures = closures.filter((closure) => closure !== fault);
      }
    }
    const { panels: marked, topology } = sewn;
    const closureIds: ReadonlySet<string> = new Set(closures.map(({ id }) => id));
    const places: IAutoMovieGarmentTopology.ISite[] = [];
    for (const [id, site] of sites) {
      const origin: Path = origins.get(site)!;
      let checked: IAutoMovieGarmentCut.ISite = site;
      if (site.stops?.length) {
        const valid: IAutoMovieGarmentCut.ISiteStop[] = [];
        for (const stop of site.stops) {
          if (closureIds.has(stop.closure)) valid.push(stop);
          else
            tell(
              "reference",
              [...origin, "stops", stopIndex.get(stop)!, "closure"],
              stop.closure,
              "The stop names no closure of this cut. It is left out, and the rest is cut.",
              "Name a closure of the garment.",
            );
        }
        if (valid.length !== site.stops.length) {
          const { stops: _dropped, ...rest } = site;
          checked = valid.length > 0 ? { ...rest, stops: valid } : rest;
          sites.set(id, checked);
        }
      }
      if (!topology) continue;
      const dropped: Set<IAutoMovieGarmentCut.ISiteStop> = new Set();
      if (!attempt(origin, () => places.push(
        cutPlace(checked, topology, panels, near, (stop, error) => {
          dropped.add(stop);
          leaveOut([...origin, "stops", stopIndex.get(stop)!], error);
        }),
      ))) {
        sites.delete(id);
      } else if (dropped.size > 0 && checked.stops) {
        const kept = checked.stops.filter((stop) => !dropped.has(stop));
        const { stops: _old, ...rest } = checked;
        sites.set(id, kept.length > 0 ? { ...rest, stops: kept } : rest);
      }
    }
    const solids: Map<string, IAutoMovieGarmentCut.ISolid> = new Map();
    for (const [i, solid] of (garment.solids ?? []).entries()) {
      const at: Path = ["solids", i];
      attempt(at, () => {
        if (!cutPresent(values, solid.when)) return;
        if (!sites.has(solid.site)) {
          // Without a declared site it goes too: the site is told already, or its own condition leaves it out.
          if (!garment.sites?.some(({ id }) => id === solid.site))
            tell("reference", [...at, "site"], solid.site, "The solid follows no site of the garment. It is left out, and the rest is cut.",
              "Name a site of the garment.");
          return;
        }
        if (!named("solid", at, solid.id, solids)) return;
        const hasMass: boolean = solid.mass !== undefined;
        const hasDensity: boolean = solid.density !== undefined;
        if (!hasMass && !hasDensity)
          tell("range", [...at, "mass"], null, "A solid weighs something; state either its mass or its density. It is drawn and weighs nothing.", "State either mass in kilograms or density in kilograms per cubic metre.");
        else if (hasMass && hasDensity)
          tell("range", [...at, "density"], solid.density! > -Infinity && solid.density! < Infinity ? solid.density! : null, "A solid states either its mass or its density, not both. Its mass is used.", "Remove either mass or density.");
        if (hasMass && !(solid.mass! > 0 && solid.mass! < Infinity))
          tell("range", [...at, "mass"], solid.mass! > -Infinity && solid.mass! < Infinity ? solid.mass! : null, "A solid weighs something. It is drawn and weighs nothing.", "State its mass in kilograms.");
        if (!hasMass && hasDensity && !(solid.density! > 0 && solid.density! < Infinity))
          tell("range", [...at, "density"], solid.density! > -Infinity && solid.density! < Infinity ? solid.density! : null, "A solid's density is positive. It is drawn and weighs nothing.", "State its bulk density in kilograms per cubic metre.");
        solids.set(solid.id, cutSolid(solid, ({ segments, reason, fix }) =>
          tell("range", [...at, "shape", ...segments], null, reason, fix)));
      });
    }
    const value: IAutoMovieGarmentCut = {
      name: garment.name,
      pattern: { panels: marked },
      outlines,
      solution: Object.fromEntries(values),
      seams,
      overlays: [...overlays.values()],
      folds: [...folds.values()],
      closures,
      density: garment.density,
      ...(garment.fabric && { fabric: garment.fabric }),
      topology: topology && { ...topology, ...(places.length && { sites: places }) },
      holds,
      sites: [...sites.values()],
      ...(solids.size > 0 && { solids: [...solids.values()] }),
      placements: Object.fromEntries(placements),
    };
    const told = warnings.length ? { warnings } : {};
    return errors.length
      ? { success: false, value, errors, ...told }
      : { success: true, value, ...told };

    function check(
      limit: IAutoMovieGarmentLimit,
      drawn?: Map<string, ICutChart>,
    ): void {
      const at: Path = fieldPath(limit.path);
      attempt(at, () => {
        if (!cutPresent(values, limit.when)) return;
        const amount: number = typeof limit.value === "object" && "across" in limit.value
          ? cutWidth(limit.value, drawn!, values)
          : read(limit.value);
        if (outside(limit, amount, values))
          // Computed figure or span expression can overflow to Infinity.
          tell("range", at, Math.abs(amount) === Infinity ? null : amount,
            limit.reason, `Adjust ${limit.path} to the specified range.`, limit.severity === "warning" || undefined);
      });
    }
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    leave(path, error.message);
    return { success: false, value: null, errors, ...(warnings.length && { warnings }) };
  }

  function active(span: IAutoMovieGarmentSpan): boolean {
    return cutPresent(values, span.when);
  }

  function tell(
    kind: IAutoMovieModelReader.Finding, at: Path, value: Finding["value"], reason: string, fix: string,
    follows: boolean = strained,
  ): void {
    const finding: Finding = familyFinding(
      "garment.cut",
      kind,
      at,
      value,
      reason,
      fix,
    );
    if (follows) warnings.push({ ...finding, severity: "warning" });
    else errors.push(finding);
  }

  /** Tell why something cannot be had as it is stated. */
  function leave(at: Path, reason: string, follows?: boolean): void {
    tell("range", at, null, reason, FIXES[at[0]!] ??
      "Adjust the named dimensions or runs to make the stitch lines and seam correspondences consistent.", follows);
  }

  function leaveOut(at: Path, { message }: RangeError, follows?: boolean): void {
    leave(at, `${message}. It is left out, and the rest is cut.`, follows || undefined);
  }

  /** Do what one statement asks. Where that is out of range, tell it and go on without it. */
  function attempt(at: Path, run: () => void): boolean {
    try {
      run();
      return true;
    } catch (error) {
      if (!(error instanceof RangeError)) throw error;
      leaveOut(at, error);
      return false;
    }
  }

  /** Whether a statement has a name that none before it has. */
  function named(
    kind: string, at: Path, id: string, others: ReadonlyMap<string, unknown>,
  ): boolean {
    if (id && !others.has(id)) return true;
    tell("reference", [...at, "id"], id,
      `The ${kind} has a repeated or empty name. It is left out, and the rest is cut.`, `Name each ${kind} of the garment once.`);
    return false;
  }
}

type Finding = IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>;
type Path = (string | number)[];

/** What to change where a statement of each kind cannot be had. */
const FIXES: Readonly<Record<string, string>> = {
  sites: "Place the site on a cut piece, by a run, a line with its cloth to the left or an opening in one part.",
  solids: "State a shape with positive measures.",
  folds: "Draw the fold on a cut piece and state the angle that it rests at.",
  overlays: "Draw the line on a cut piece other than the one sewn onto it.",
};

function positive(value: number | undefined): number | undefined {
  return value !== undefined && value > 0 ? value : undefined;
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
