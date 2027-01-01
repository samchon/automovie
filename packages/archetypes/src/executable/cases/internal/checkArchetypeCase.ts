import type {
  IAutoMovieModelReader,
  IAutoMoviePart,
  IAutoMoviePartModel,
} from "@automovie/interface";
import type { ArchetypeReading } from "../ArchetypeReading";
import type { AutoMovieCompiler } from "@automovie/compiler";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import type { IArchetypeCase } from "../IArchetypeCase";
import type { IArchetypePromise } from "../IArchetypePromise";
import { archetypeFamilyCompiler } from "./archetypeFamilyCompiler";
import { inspectArchetypeModel } from "./inspectArchetypeModel";
import { expandArchetypePromise } from "./expandArchetypePromise";
import type { IArchetypeObservation } from "./IArchetypeObservation";
import { explainArchetypeFaults } from "./explainArchetypeFaults";
import { listArchetypeFaults } from "./listArchetypeFaults";
import { readArchetypeMeasure } from "./readArchetypeMeasure";
import { readCaseState } from "./readCaseState";
import { asPartCase } from "./asPartCase";

/**
 * Compile one case, inspect the model and read its promises. A faulty case is
 * drawn as well, and has to name its fault.
 *
 * @returns One line per finding; empty when the case holds.
 */
export function checkArchetypeCase(
  one: IArchetypeCase,
  compiler: Pick<AutoMovieCompiler, "model"> = archetypeFamilyCompiler,
): string[] {
  const declaration: IAutoMoviePartModel = declaredCase(one.create());
  const built = compiler.model.compile(declaration);
  const publication =
    one.faults === undefined ? requireArchetypeFixture(built) : built.value;
  if (publication === null)
    return [`nothing is drawn: ${explainArchetypeFaults(built)}`];
  const prepared = compiler.model.prepare(publication, {
    tables: requestedTables(one.promises ?? [], one.faults === undefined),
    sites: publication.model.affordances.map(({ id }) => id),
  });
  const reader =
    one.faults === undefined ? requireArchetypeFixture(prepared) : prepared.value;
  if (reader === null)
    return [`nothing can be read: ${explainArchetypeFaults(prepared)}`];
  const state = readCaseState(one, reader);
  const posed = reader.read({ type: "pose", state });
  const observation = {
    compiler, publication, reader, state, faulty: one.faults !== undefined,
    drawPath: soleDrawPath(declaration.root),
  };
  if (one.faults === undefined) requireArchetypeFixture(posed);
  else if (posed.value === null)
    return [`no pose is drawn: ${explainArchetypeFaults(posed)}`];
  return [
    ...(one.faults === undefined
      ? inspectArchetypeModel(compiler, publication, reader)
      : compareFaults(
          one.faults,
          [
            ...listArchetypeFaults(built),
            ...listArchetypeFaults(prepared),
            ...listArchetypeFaults(posed),
          ],
          declaration,
        )),
    ...(one.promises ?? []).flatMap((promise) =>
      expandArchetypePromise(publication.model, promise).flatMap((each) =>
        keep(observation, each),
      ),
    ),
  ];
}

/** Follow only transparent single-use wrappers. Never guess among sibling draws. */
function soleDrawPath(root: IAutoMoviePartModel["root"]): string {
  let use = root;
  let path = "";
  const seen = new Set<IAutoMoviePart>();
  while (use.draw === undefined && "type" in use.part && use.part.type === "assembly") {
    const part = use.part;
    if (part.draw !== undefined || seen.has(part)) break;
    seen.add(part);
    const child = part.uses[part.base];
    if (!child || Object.keys(part.uses).length !== 1 || child.course || child.copies ||
        part.groups?.length || part.totalKg !== undefined || !part.joins ||
        Object.keys(part.joins).length) return "";
    path += part.base + "/";
    use = child;
  }
  return path;
}

/**
 * A faulty model holds when one of its findings states the case's reason, at
 * the statement the case names.
 */
function compareFaults(
  expected: IArchetypeCase.IFaulty["faults"],
  found: readonly {
    readonly reason: string;
    readonly segments: readonly (string | number)[];
  }[],
  declaration: IAutoMoviePartModel,
): string[] {
  if (found.length === 0) return ["the model names no fault"];
  if (expected === true) return [];
  const { reason: stated, at } =
    typeof expected === "string" ? { reason: expected, at: undefined } : expected;
  return found.some(
    ({ reason, segments }) =>
      reason.includes(stated) &&
      (at === undefined || listPassedIds(declaration, segments).includes(at)),
  )
    ? []
    : [
        `the model has another fault than "${stated}"${
          at === undefined ? "" : ` at ${at}`
        }: ${found
          .map(({ reason, segments }) =>
            at === undefined ? reason : `${reason} (${segments.join(".")})`,
          )
          .join(" | ")}`,
      ];
}

/** The ids of the declared entries a finding's path runs through. */
function listPassedIds(
  declaration: IAutoMoviePartModel,
  segments: readonly (string | number)[],
): string[] {
  const ids: string[] = [];
  let entry: unknown = declaration;
  for (const segment of segments) {
    if (typeof entry !== "object" || entry === null) break;
    entry = Reflect.get(entry, segment);
    if (
      typeof entry === "object" &&
      entry !== null &&
      "id" in entry &&
      typeof entry.id === "string"
    )
      ids.push(entry.id);
  }
  return ids;
}

/** Include measurements used only by a bound, including nested comparisons. */
function requestedTables(
  promises: readonly IArchetypePromise[],
  inspectSites: boolean,
): IAutoMovieModelReader.IPreparation["tables"] {
  const tables = new Set<IAutoMovieModelReader.IRequest["type"]>(
    inspectSites ? ["pose", "site"] : ["pose"],
  );
  for (const { read, equals, least, most } of promises) {
    include(read);
    for (let bound of [equals, least, most])
      while (bound !== undefined && typeof bound !== "number") {
        include(bound.read);
        bound = bound.plus;
      }
  }
  return [...tables];

  function include(read: ArchetypeReading): void {
    switch (read.type) {
      case "extent":
        tables.add("extent");
        tables.add("direction");
        break;
      case "angle":
      case "moment":
        tables.add("direction");
        break;
      case "travel":
        tables.add("state");
        break;
      case "fragments":
        tables.add("broken");
        break;
      case "distance":
      case "gap":
      case "crossings":
      case "siteExtent":
        tables.add(read.type);
        break;
      case "dimension":
      case "stop":
      case "mass":
      case "size":
        break;
    }
  }
}

function declaredCase(
  built: IAutoMoviePartModel | IAutoMoviePart,
): IAutoMoviePartModel {
  if (
    typeof built === "object" &&
    built !== null &&
    "type" in built &&
    (built.type === "leaf" ||
      built.type === "frame" ||
      built.type === "import" ||
      built.type === "assembly")
  )
    return asPartCase("case", built);
  return built;
}

function keep(
  model: IArchetypeObservation,
  { name, read, equals, least, most, within = 1e-9 }: IArchetypePromise,
): string[] {
  if (equals === undefined && least === undefined && most === undefined)
    return [`${name}: it states no bound`];
  function resolve(bound: IArchetypePromise.Bound): number {
    return typeof bound === "number"
      ? bound
      : readArchetypeMeasure(model, bound.read) * (bound.times ?? 1) +
          (bound.plus === undefined ? 0 : resolve(bound.plus));
  }
  try {
    const measured: number = readArchetypeMeasure(model, read);
    const findings: string[] = [];
    if (equals !== undefined) {
      const expected: number = resolve(equals);
      if (Math.abs(measured - expected) > within)
        findings.push(
          `${name}: measured ${measured}, not ${expected} within ${within}`,
        );
    }
    if (least !== undefined) {
      const expected: number = resolve(least);
      if (measured < expected)
        findings.push(`${name}: measured ${measured}, below ${expected}`);
    }
    if (most !== undefined) {
      const expected: number = resolve(most);
      if (measured > expected)
        findings.push(`${name}: measured ${measured}, above ${expected}`);
    }
    return findings;
  } catch (error) {
    // Each other promise of the case still reports.
    return [`${name}: ${error instanceof Error ? error.message : error}`];
  }
}
