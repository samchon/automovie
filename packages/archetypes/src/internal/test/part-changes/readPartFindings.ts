import type { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieErrorBase,
  IAutoMoviePart,
  IAutoMoviePartModel,
  IAutoMoviePartUse,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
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

/** Errors and warnings of one stage, separately and in order. */
export interface IFindingStage {
  readonly errors: readonly IFindingRecord[];
  readonly warnings: readonly IFindingRecord[];
}

/** Ordered findings of one part reading by public SDK stage. */
export interface IPartFindingStages {
  readonly admission: IFindingStage;
  readonly compile: IFindingStage;
  readonly prepare: IFindingStage;
  readonly pose: IFindingStage;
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
): IFindingStage {
  return {
    errors: result.success ? [] : result.errors.map(record),
    warnings: (result.warnings ?? []).map(record),
  };
}

/**
 * Read the ordered errors and warnings of a part use through each public SDK stage.
 *
 * Unlike {@link readPartProducts}, findings are kept per stage, in declaration order and
 * without de-duplication. Expected port and control names are requested explicitly; the
 * first failed preparation is kept and not retried with fewer names.
 */
export function readPartFindings(
  compiler: AutoMovieCompiler,
  thing: IAutoMoviePart | IAutoMoviePartUse,
  state: Readonly<Record<string, number>> = {},
  names?: { readonly ports?: readonly string[]; readonly controls?: readonly string[] },
): IPartFindingStages {
  const use: IAutoMoviePartUse = "part" in thing ? thing : AutoMovieArchetypePart.use(thing);
  const model: IAutoMoviePartModel = AutoMovieArchetypePart.model(ID, use);
  const admission = collect(compiler.parts.replace([model]));
  const source = { type: "reference", target: "part-model", id: ID } as const;
  const compile = collect(compiler.model.compile(source));
  const part = use.part.type === "reference" ? null : use.part;
  const ports = names?.ports ?? [
    ...new Set([
      ...(part === null ? [] : listPublicNames(part, "ports")),
      ...(compiler.model.product(source, { type: "affordances" }).value ?? [])
        .filter((place) => place.kind === undefined)
        .map(({ id }) => id),
    ]),
  ];
  const controls = names?.controls ?? (part === null ? [] : listPublicNames(part, "controls"));
  const prepared = compiler.parts.prepare(ID, { ports: [...ports], controls: [...controls] });
  const prepare = collect(prepared);
  let pose: IFindingStage = { errors: [], warnings: [] };
  if (prepared.value !== null) {
    try {
      pose = collect(prepared.value.pose(state));
    } finally {
      prepared.value.close();
    }
  }
  return { admission, compile, prepare, pose };
}

/** Compare every stage of two ordered finding readings. */
export function comparePartFindingStages(
  expected: IPartFindingStages,
  actual: IPartFindingStages,
): readonly string[] {
  return (["admission", "compile", "prepare", "pose"] as const).flatMap((stage) =>
    compareFindingStages(expected[stage], actual[stage]).map((difference) => `${stage}.${difference}`),
  );
}

/** Compare two finding stages exactly: severity, kind, path, value, reason and order. */
export function compareFindingStages(
  expected: IFindingStage,
  actual: IFindingStage,
): readonly string[] {
  const differences: string[] = [];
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
      if (
        a.severity !== b.severity ||
        a.domain !== b.domain ||
        a.producer !== b.producer ||
        a.kind !== b.kind ||
        a.path !== b.path ||
        !Object.is(a.value, b.value) ||
        a.reason !== b.reason ||
        JSON.stringify(a.segments ?? null) !== JSON.stringify(b.segments ?? null)
      ) {
        differences.push(`${kind}[${i}]: expected ${JSON.stringify(a)} actual ${JSON.stringify(b)}`);
      }
    }
  }
  return differences;
}
