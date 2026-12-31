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
import { beside } from "../family/beside";
import { overflowsBinary64 } from "../binary64/overflowsBinary64";
import { CutFault } from "./CutFault";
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
import { cutSolid } from "./cutSolid";
import { cutWidth } from "./cutWidth";
import { evaluateFigures } from "./evaluateFigures";
import { expandGarmentGroups } from "./expandGarmentGroups";
import { fieldPath } from "./fieldPath";
import { fitPanels } from "./fitPanels";
import { leaveOpenings } from "./leaveOpenings";
import { nameGarmentPart } from "./nameGarmentPart";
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
  if (stated.groups) {
    const expanded = expandGarmentGroups(stated);
    return beside(expanded, cutGarment({ ...input, garment: expanded.value }));
  }
  const errors: Finding[] = [];
  const warnings: Finding[] = [];
  const figures: ReturnType<typeof evaluateFigures> = evaluateFigures(input);
  if (!figures.success) errors.push(...figures.errors);
  const values: Map<string, number> = figures.value;
  /** Whether a figure or a size is told already, so that what comes later may follow from it. */
  let strained: boolean = !figures.success;
  let path: Path = ["pieces"];
  try {
    const { read } = cutCoordinates(values);
    const pending: IAutoMovieGarmentLimit[] = [];
    const unknowns = new Set(stated.unknowns?.map((item) => item.id));
    for (const limit of stated.limits ?? []) {
      const value = limit.value;
      if ((typeof value === "object" && ("across" in value ||
          Object.entries(value.plus ?? {}).some(([id, factor]) =>
            unknowns.has(id) || (typeof factor === "string" && unknowns.has(factor))))) ||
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
      density: stated.density === null || stated.density <= 0
        ? null
        : stated.density,
      spacing: positive(stated.spacing),
      pieces: stated.pieces.map((piece) => ({
        ...piece,
        spacing: positive(piece.spacing),
        plies: piece.plies === undefined || piece.plies < 1
          ? undefined
          : piece.plies,
      })),
    };
    strained ||= errors.length > 0;
    const { charts: fitted, faults, undrawn } = fitPanels(garment, values);
    for (const fault of faults)
      leave(path, `${fault}. ${undrawn.length ? "The unknowns keep their last values." : "The pieces are drawn at the last values."}`);
    if (undrawn.length) {
      strained ||= errors.length > 0;
      for (const reason of undrawn) leave(path, reason);
      return uncut();
    }
    for (const limit of pending) check(limit, fitted);
    strained ||= errors.length > 0;
    const near: number = cutNear(
      [...fitted.values()].map(({ panel }) => panel),
    );
    const clear: ReturnType<typeof leaveOpenings> = leaveOpenings(
      garment,
      fitted,
      values,
      near,
    );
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
    for (
      const [i, { level, depth, ...hold }] of
      (garment.holds ?? []).entries()
    ) {
      if (clear.openings.has(hold.opening)) continue;
      if (!openings.has(hold.opening)) {
        tell(
          "reference",
          ["holds", i],
          hold.opening,
          "The support has no matching rim. It is left out, and the rest is cut.",
          "Select a cut opening.",
        );
        continue;
      }
      if (depth !== undefined && depth < 0)
        tell("range", ["holds", i, "depth"], depth, "The support has a negative depth. It holds only the rim.",
          "State a nonnegative depth.");
      attempt(["holds", i, "level"], () =>
        holds.push({
          ...hold,
          ...(depth !== undefined && depth >= 0 && { depth }),
          ...(level !== undefined && { level: read(level) }),
        }),
      );
    }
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
    const undo = (
      name: string,
      spans: readonly IAutoMovieGarmentSpan[],
    ): void => {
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
                if (
                  stop.at.type === "run" && clear.runs.has(`${stop.at.piece}.${stop.at.run}`)
                )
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
            if (!failed.has(index))
              stopIndex.set(cut.stops[k++]!, keptIndices[index]!);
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
      const { x, y } = cutCoordinates(values, charts.get(panel)).point(point);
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
    const sew: ReturnType<typeof sewPanels> = sewPanels();
    let sewn: ReturnType<typeof sew> | undefined;
    while (!sewn) {
      const { panels: open, opened } = openEdges(
        panels,
        [
          ...seams.flatMap(({ a, b }) => [...a, ...b]),
          ...[...overlays.values()].flatMap(({ runs }) => runs),
        ],
        undone,
      );
      for (const name of opened) if (!unsewn.has(name)) {
        unsewn.add(name);
        leave(["seams"], `Unsewn edge ${name}. It is left open.`);
      }
      try {
        sewn = sew(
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
          leave(
            ["seams"],
            `${error.message}. The pieces are cut and not sewn.`,
          );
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
    const closureIds: ReadonlySet<string> = new Set(
      closures.map(({ id }) => id),
    );
    for (const [i, passage] of (garment.passages ?? []).entries()) {
      const { opening, girth, stretch, fit } = passage;
      const at: Path = ["passages", i];
      const length: number | undefined = openings.get(opening);
      if (length === undefined) {
        if (fit || !clear.openings.has(opening))
          tell("undecided", [...at, "opening"], opening,
            "There is no finished rim to measure.", "Select an opening retained in the cut.");
        continue;
      }
      if (stretch && stretch.share <= 0) {
        tell("range", [...at, "stretch", "share"], stretch.share,
          "An edge that stretches has a positive extension.", "State the measured extension, or leave out the stretch.");
        continue;
      }
      const reach: number = length * (1 + (stretch?.share ?? 0));
      // Extension of a representable edge can overflow.
      if (overflowsBinary64(reach))
        tell("undecided", at, length, "The extended rim length exceeds the numerical range.",
          "Use a representable edge length and extension.");
      else if (girth <= 0 || reach < girth)
        tell("range", at, reach,
          "The finished rim does not admit the specified girth.",
          "Provide a positive girth and an opening that reaches it, at its measured stretch if it has one.");
      if (fit) checkFit(fit, [...at, "fit"]);
    }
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
      if (!attempt(origin, () =>
        places.push(
          cutPlace(checked, topology, panels, near, (stop, error) => {
            dropped.add(stop);
            leaveOut([...origin, "stops", stopIndex.get(stop)!], error);
          }),
        ),
      )) {
        sites.delete(id);
      } else if (dropped.size > 0 && checked.stops) {
        const kept = checked.stops.filter((stop) => !dropped.has(stop));
        const { stops: _old, ...rest } = checked;
        sites.set(id, kept.length > 0 ? { ...rest, stops: kept } : rest);
      }
    }
    const solids: Map<string, IAutoMovieGarmentCut.ISolid> = new Map();
    /** The names that the forms of the solids get as parts of a model. */
    const parts: Set<string> = new Set();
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
        const { mass, density } = solid;
        if (mass === undefined && density === undefined)
          tell("range", [...at, "mass"], null, "A solid weighs something; state either its mass or its density. It is drawn and weighs nothing.", "State either mass in kilograms or density in kilograms per cubic metre.");
        else if (mass !== undefined && density !== undefined)
          tell("range", [...at, "density"], density, "A solid states either its mass or its density, not both. Its mass is used.", "Remove either mass or density.");
        if (mass !== undefined && mass <= 0)
          tell("range", [...at, "mass"], mass, "A solid weighs something. It is drawn and weighs nothing.", "State its mass in kilograms.");
        if (mass === undefined && density !== undefined && density <= 0)
          tell("range", [...at, "density"], density, "A solid's density is positive. It is drawn and weighs nothing.", "State its bulk density in kilograms per cubic metre.");
        const cut: IAutoMovieGarmentCut.ISolid = cutSolid(
          solid,
          ({ segments, reason, fix }) =>
            tell("range", [...at, "shape", ...segments], null, reason, fix),
          (amount) => cutAmount(values, amount),
        );
        const names: readonly string[] = cut.forms.map((_, form) =>
          nameGarmentPart(garment.name, solid.id, form),
        );
        if (names.some((name) => parts.has(name))) {
          tell("reference", [...at, "id"], solid.id,
            "A form of this solid gets the same part name as a form of another. The solid is left out, and the rest is cut.",
            "Give the solid an id that is not the id of another with a number after a point.");
          return;
        }
        for (const name of names) parts.add(name);
        solids.set(solid.id, cut);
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

    function checkFit(fit: IAutoMovieGarmentDeclaration.IPassageFit, at: Path): void {
      const { section, shape, aperture, layers, fastened } = fit;
      const { wearing } = input;
      const measured = wearing?.sections ?? input.sections;
      const spans = section !== undefined && Object.hasOwn(measured, section)
        ? measured[section]!.shape : undefined;
      if (section !== undefined && !spans)
        tell("undecided", [...at, "section"], section,
          "The named wearer section has no measured spans.",
          "Select a section measured across and front to back on this wearer.");
      if (section === undefined && !shape)
        tell("undecided", [...at, "shape"], null,
          "Circumference does not determine the shape that must pass.",
          "Name a wearer section or state its width and depth in metres.");
      if (!aperture)
        tell("undecided", [...at, "aperture"], null,
          "Rim length does not determine the clear opening.",
          "Measure the clear rectangle in metres at this extension and closure state.");

      const shut: Set<string> = new Set();
      let applicable: boolean = true;
      for (const [j, id] of fastened.entries()) {
        if (!closureIds.has(id) || shut.has(id)) {
          tell("reference", [...at, "fastened", j], id,
            "The measured state names a missing or repeated closure.",
            "Name each shut closure of the cut once.");
          applicable = false;
        }
        shut.add(id);
      }
      if (wearing && applicable) {
        const actual: readonly string[] | undefined = wearing.fastened ??
          (closureIds.size === 0 ? [] : undefined);
        if (!actual || actual.length !== shut.size ||
          actual.some((id) => !shut.delete(id))) {
          tell("undecided", [...at, "fastened"], null,
            "The measured opening does not describe the dressing's closure state.",
            "State the shut closures and measure the opening with those closures shut.");
          applicable = false;
        }
      }

      let previous: number = -1;
      let extra: number = 0;
      for (const [j, id] of layers.entries()) {
        const index: number = wearing?.layers.findIndex((layer) => layer.id === id) ?? -1;
        if (index <= previous) {
          tell("undecided", [...at, "layers", j], id,
            "The intervening layer is absent, repeated or out of dressing order.",
            "List each intervening layer once in order from the skin outward.");
          applicable = false;
          continue;
        }
        previous = index;
        const { thickness, clearance } = wearing!.layers[index]!;
        // Count both sides. Clearance runs from skin to the material midplane.
        extra = Math.max(extra + 2 * thickness, 2 * clearance + thickness);
      }
      // An unrepresentable stack cannot provide a measured span.
      if (overflowsBinary64(extra)) {
        tell("undecided", [...at, "layers"], null,
          "The intervening material exceeds the numerical range.",
          "Use representable thicknesses and clearances in metres.");
        applicable = false;
      }
      for (const axis of ["width", "depth"] as const) {
        if (shape && shape[axis] <= 0)
          tell("range", [...at, "shape", axis], shape[axis],
            "The stated section span is not positive.", "State a positive span in metres.");
        if (aperture && aperture[axis] <= 0) {
          tell("range", [...at, "aperture", axis], aperture[axis],
            "The clear span is not positive.", "State a positive span in metres.");
          continue;
        }
        const bare: number = Math.max(shape?.[axis] ?? 0, spans?.[axis] ?? 0);
        if (!applicable || !aperture || bare <= 0) continue;
        const required: number = bare + extra;
        // Adding the material allowance can overflow a measured span.
        if (overflowsBinary64(required))
          tell("undecided", [...at, "aperture", axis], null,
            "The dressed span exceeds the numerical range.",
            "Use representable spans and material thicknesses in metres.");
        else if (required > aperture[axis])
          tell("contact", [...at, "aperture", axis], aperture[axis],
            `The section needs ${required} m of ${axis}, exceeding the opening by ${required - aperture[axis]} m.`,
            `Provide at least ${required} m of clear ${axis} in this state.`);
      }
    }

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
            limit.reason, `Adjust ${limit.path} to the specified range.`, limit.severity === "warning" || (drawn !== undefined && strained));
      });
    }
  } catch (error) {
    if (!(error instanceof RangeError)) throw error;
    leave(path, error.message);
    return uncut();
  }

  /** What is told where a piece cannot be drawn. */
  function uncut(): IAutoMovieResult.IFailure<null, Finding> {
    return {
      success: false,
      value: null,
      errors,
      ...(warnings.length && { warnings }),
    };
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

  function leaveOut(
    at: Path,
    { message }: RangeError,
    follows?: boolean,
  ): void {
    leave(
      at,
      `${message}. It is left out, and the rest is cut.`,
      follows || undefined,
    );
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
    tell(
      "reference",
      [...at, "id"],
      id,
      `The ${kind} has a repeated or empty name. It is left out, and the rest is cut.`,
      `Name each ${kind} of the garment once.`,
    );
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

/** Whether a value lies outside its limit. */
function outside(
  limit: IAutoMovieGarmentLimit,
  value: number,
  values: ReadonlyMap<string, number>,
): boolean {
  const bound = (amount: string | number): number => cutAmount(values, amount);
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
    || (limit.whole === true && !Number.isInteger(value))
    || (above !== undefined && value <= above)
    || (below !== undefined && value >= below)
    || (minimum !== undefined && value < minimum)
    || (maximum !== undefined && value > maximum);
}

