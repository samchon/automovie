import type { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompilerParts,
  IAutoMovieErrorBase,
  IAutoMoviePart,
  IAutoMoviePartModel,
  IAutoMoviePartUse,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { sameExact, showExact } from "./exactValue";
import { listPublicNames } from "./listPublicNames";

/** One finding in declaration order, with the stage that told it. */
export interface IFindingRecord {
  readonly severity: "error" | "warning";
  readonly domain: string;
  readonly producer?: string;
  readonly kind: string;
  readonly path: string;
  readonly segments?: readonly (string | number)[];
  readonly value: unknown;
  readonly reason: string;
}

/** Errors and warnings of one stage, separately and in order. `ran` is false for a skipped stage. */
export interface IFindingStage {
  readonly errors: readonly IFindingRecord[];
  readonly warnings: readonly IFindingRecord[];
  readonly ran?: boolean;
}

/** Ordered findings of one part reading by public SDK stage. */
export interface IPartFindingStages {
  readonly admission: IFindingStage;
  readonly compile: IFindingStage;
  readonly prepare: IFindingStage;
  readonly pose: IFindingStage;
  readonly products: IFindingStage;
}

/** Outcome of a stage or scene request, keeping a failed motion separate. */
export interface IPlayInspection {
  readonly success: boolean;
  readonly value: IAutoMovieCompilerParts.PlayResult["value"];
  readonly liveHandle: boolean;
  readonly motion: unknown;
  readonly findings: IFindingStage;
}

const ID = "thing";

function record(finding: IAutoMovieErrorBase): IFindingRecord {
  const extra = finding as IAutoMovieErrorBase & {
    readonly producer?: string;
    readonly segments?: readonly (string | number)[];
  };
  return {
    severity: finding.severity,
    domain: finding.domain,
    ...(extra.producer === undefined ? {} : { producer: extra.producer }),
    kind: finding.kind,
    path: finding.path,
    ...(extra.segments === undefined ? {} : { segments: extra.segments }),
    value: finding.value,
    reason: finding.reason,
  };
}

function collect<Value, Fallback>(
  result: IAutoMovieResult<Value, IAutoMovieErrorBase, Fallback>,
  ran: boolean = true,
): IFindingStage {
  return {
    errors: result.success ? [] : result.errors.map(record),
    warnings: (result.warnings ?? []).map(record),
    ran,
  };
}

function append(target: IFindingStage, next: IFindingStage): IFindingStage {
  return {
    errors: [...target.errors, ...next.errors],
    warnings: [...target.warnings, ...next.warnings],
    ran: target.ran !== false || next.ran !== false,
  };
}

/**
 * Read the ordered errors and warnings of a part use through each public SDK stage.
 *
 * The full forest (dependencies plus the root) is installed together. Expected port and
 * control names are requested explicitly; the first failed preparation is kept and never
 * retried with fewer names. A skipped pose is marked `ran: false`, and findings of each
 * product request are collected in request order.
 */
export function readPartFindings(
  compiler: AutoMovieCompiler,
  thing: IAutoMoviePart | IAutoMoviePartUse,
  state: Readonly<Record<string, number>> = {},
  names?: { readonly ports?: readonly string[]; readonly controls?: readonly string[] },
  dependencies: readonly IAutoMoviePartModel[] = [],
): IPartFindingStages {
  const use: IAutoMoviePartUse = "part" in thing ? thing : AutoMovieArchetypePart.use(thing);
  const model: IAutoMoviePartModel = AutoMovieArchetypePart.model(ID, use);
  const admission = collect(compiler.parts.replace([...dependencies, model]));
  const source = { type: "reference", target: "part-model", id: ID } as const;
  const partSource = { target: "part-model", id: ID } as const;
  const compile = collect(compiler.model.compile(source));
  const part = use.part.type === "reference" ? null : use.part;
  const ports = names?.ports ?? (part === null ? [] : listPublicNames(part, "ports"));
  const controls = names?.controls ?? (part === null ? [] : listPublicNames(part, "controls"));
  const prepared = compiler.parts.prepare(ID, { ports: [...ports], controls: [...controls] });
  const prepare = collect(prepared);

  let products: IFindingStage = { errors: [], warnings: [], ran: true };
  const take = <Value, Fallback>(
    result: IAutoMovieResult<Value, IAutoMovieErrorBase, Fallback>,
  ): Value | Fallback => {
    products = append(products, collect(result));
    return result.value;
  };
  take(compiler.model.product(source, { type: "solids" }));
  take(compiler.model.product(source, { type: "joints" }));
  take(compiler.model.product(source, { type: "affordances" }));
  take(compiler.model.product(source, { type: "restExtent" }));
  take(compiler.model.product(source, { type: "statedRig" }));
  if (part !== null) {
    take(compiler.model.product(partSource, { type: "fits" }));
    take(compiler.model.product(partSource, { type: "relations" }));
  }
  take(compiler.model.product(source, { type: "contacts" }));
  take(compiler.model.product(source, { type: "scene" }));
  take(compiler.model.product(source, { type: "properties" }));
  take(compiler.model.product(source, { type: "masses" }));
  take(compiler.model.product(source, { type: "yields" }));
  take(compiler.model.product(source, { type: "lines" }));
  take(compiler.model.product(source, { type: "drag" }));
  take(compiler.model.product(source, { type: "restitution" }));
  take(compiler.model.product(source, { type: "outcome" }));
  take(compiler.model.product(source, { type: "fractures" }));
  take(compiler.model.product(source, { type: "dimensions" }));

  let pose: IFindingStage = { errors: [], warnings: [], ran: false };
  if (prepared.value !== null) {
    try {
      pose = collect(prepared.value.pose(state));
    } finally {
      prepared.value.close();
    }
  }
  return { admission, compile, prepare, pose, products };
}

/** Inspect a failed or successful stage/scene result without losing its motion or findings. */
export function inspectPlayResult(result: IAutoMovieCompilerParts.PlayResult): IPlayInspection {
  const findings: IFindingStage = {
    errors: result.success ? [] : result.errors.map(record),
    warnings: (result.warnings ?? []).map(record),
    ran: true,
  };
  return {
    success: result.success,
    value: result.value,
    liveHandle: result.success && result.value !== null,
    motion: "motion" in result ? result.motion : undefined,
    findings,
  };
}

/** Compare every stage of two ordered finding readings. */
export function comparePartFindingStages(
  expected: IPartFindingStages,
  actual: IPartFindingStages,
): readonly string[] {
  return (["admission", "compile", "prepare", "pose", "products"] as const).flatMap((stage) =>
    compareFindingStages(expected[stage], actual[stage]).map((difference) => `${stage}.${difference}`),
  );
}

/** Compare two finding stages exactly: severity, kind, path, value, reason, ran and order. */
export function compareFindingStages(
  expected: IFindingStage,
  actual: IFindingStage,
): readonly string[] {
  const differences: string[] = [];
  if (expected.ran !== actual.ran) {
    differences.push(`ran: expected ${showExact(expected.ran)} actual ${showExact(actual.ran)}`);
  }
  for (const kind of ["errors", "warnings"] as const) {
    const left = expected[kind];
    const right = actual[kind];
    const length = Math.max(left.length, right.length);
    for (let i = 0; i < length; ++i) {
      const a = left[i];
      const b = right[i];
      if (a === undefined || b === undefined) {
        differences.push(`${kind}[${i}]: expected ${a === undefined ? "none" : "present"} actual ${b === undefined ? "none" : "present"}`);
        continue;
      }
      if (!sameExact(a, b)) {
        differences.push(`${kind}[${i}]: expected ${showExact(a)} actual ${showExact(b)}`);
      }
    }
  }
  return differences;
}
