import type {
  IAutoMovieCompilerQueryContext,
  IAutoMovieCompilerRegistry,
  IAutoMovieGarmentDeclaration,
  IAutoMovieModelReader,
  IAutoMovieResult,
} from "@automovie/interface";

import { familyFinding } from "../family/familyFinding";
import { visitCountedGroups } from "../model-runtime/visitCountedGroups";
import type { ICutInput } from "./ICutInput";
import { fieldPath } from "./fieldPath";

type Garment = IAutoMovieCompilerQueryContext.IData<IAutoMovieGarmentDeclaration>;
type Body = IAutoMovieGarmentDeclaration.IGroupBody;
type Finding = IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>;

// A garment's material name is a label. Its chart points, figures and
// external wearer sections are references even inside a formula or a site.
const REFERENCES: ReadonlySet<string> = new Set([
  "id", "piece", "panel", "run", "edge", "opening", "openings", "site", "closure",
  "from", "to", "through", "bend", "middle", "point", "points", "toward", "about",
  "a", "b", "tip", "at", "pivot", "around", "section", "figure", "value", "values",
  "by", "numerator", "denominator", "degrees", "plus", "times", "x", "y", "z",
]);

interface IChart {
  points: IAutoMovieGarmentDeclaration.Construction[];
  runs: IAutoMovieGarmentDeclaration.IRun[];
  openings: Map<string, string | null>;
}

/** Resolve a chart before callers read its section dependencies, ports or stitch loops. */
export function expandGarmentGroups(input: Garment): IAutoMovieResult<Garment, Finding>;
export function expandGarmentGroups(input: ICutInput["garment"]): IAutoMovieResult<ICutInput["garment"], Finding>;
export function expandGarmentGroups(input: Body): IAutoMovieResult<Body, Finding>;
export function expandGarmentGroups(input: Body): IAutoMovieResult<Body, Finding> {
  if (!input.groups && !input.points && !input.runs && !input.openings)
    return { success: true, value: input };
  const { groups, points, runs, openings, ...base } = input;
  const pieces = [...(base.pieces ?? [])];
  const figures = [...(base.figures ?? [])];
  const seams = [...(base.seams ?? [])];
  const closures = [...(base.closures ?? [])];
  const sites = [...(base.sites ?? [])];
  const solids = [...(base.solids ?? [])];
  const ports = new Map(Object.entries(base.ports ?? {}));
  const charts = new Map<string, IChart>();
  const errors: Finding[] = [];
  function chart(piece: string): IChart {
    if (!charts.has(piece)) charts.set(piece, { points: [], runs: [], openings: new Map() });
    return charts.get(piece)!;
  }
  function contribute(body: Body): void {
    if (body.figures) for (const entry of body.figures) figures.push(entry);
    if (body.pieces) for (const entry of body.pieces) pieces.push(entry);
    if (body.seams) for (const entry of body.seams) seams.push(entry);
    if (body.closures) for (const entry of body.closures) closures.push(entry);
    if (body.sites) for (const entry of body.sites) sites.push(entry);
    if (body.solids) for (const entry of body.solids) solids.push(entry);
    if (body.ports)
      for (const [key, port] of Object.entries(body.ports)) {
        if (ports.has(key))
          errors.push(familyFinding("garment.cut", "duplicate", ["ports", key], key,
            "This edge port already exists.", "Give each port a distinct name."));
        else ports.set(key, port);
      }
    if (body.points)
      for (const [piece, rows] of Object.entries(body.points))
        for (const point of rows) chart(piece).points.push(point);
    if (body.runs)
      for (const [piece, rows] of Object.entries(body.runs))
        for (const run of rows) chart(piece).runs.push(run);
    if (body.openings)
      for (const [piece, entries] of Object.entries(body.openings))
        for (const [run, opening] of Object.entries(entries))
          chart(piece).openings.set(run, opening);
  }
  contribute({ points, runs, openings });
  visitCountedGroups<Body>(groups ?? [], "garment.cut", (finding) => {
    // A full cut will read its original limit at the original authored path.
    // A standalone chart has no such pass, so keep the group finding there.
    const limit = finding.feasible;
    if ("limits" in input && limit?.kind === "range" && limit.whole &&
        (input as ICutInput["garment"]).limits?.some((row) =>
          !row.when && row.severity !== "warning" && row.whole &&
          row.path === finding.segments.at(-1) && row.reason === finding.reason &&
          Object.is(row.value, finding.value) &&
          row.minimum === limit.minimum && row.maximum === limit.maximum)) return;
    const name = finding.segments.at(-1);
    errors.push(finding.segments.at(-2) === "count" && typeof name === "string"
      ? { ...finding, segments: fieldPath(name) }
      : finding);
  }, contribute, undefined, REFERENCES);
  for (const [index, piece] of pieces.entries()) {
    const extension = charts.get(piece.id);
    if (!extension) continue;
    charts.delete(piece.id);
    const loop = [...piece.runs, ...extension.runs];
    for (const [at, run] of loop.entries()) {
      const opening = extension.openings.get(run.id);
      if (opening === undefined) continue;
      extension.openings.delete(run.id);
      const { opening: _previous, ...rest } = run;
      loop[at] = opening === null ? rest : { ...rest, opening };
    }
    for (const run of extension.openings.keys())
      errors.push(familyFinding("garment.cut", "reference", ["openings", piece.id, run], run,
        "No such run on this piece.", "Select a run from this loop."));
    pieces[index] = {
      ...piece, runs: loop,
      ...(extension.points.length && { points: [...(piece.points ?? []), ...extension.points] }),
    };
  }
  for (const piece of charts.keys())
    errors.push(familyFinding("garment.cut", "reference", ["pieces", piece], piece,
      "No such piece for this chart.", "Name a declared piece."));
  const value: Body = {
    ...base,
    ...(pieces.length && { pieces }),
    ...(figures.length && { figures }),
    ...(seams.length && { seams }),
    ...(closures.length && { closures }),
    ...(sites.length && { sites }),
    ...(solids.length && { solids }),
    ...(ports.size && { ports: Object.fromEntries(ports) }),
  };
  return errors.length ? { success: false, value, errors } : { success: true, value };
}
