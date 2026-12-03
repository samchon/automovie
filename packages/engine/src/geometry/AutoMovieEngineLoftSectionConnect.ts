import type {
  IAutoMovieFamily,
  IAutoMovieLoftChain,
  IAutoMovieLoftSectionBoundary,
  IAutoMovieLoftSectionConnect,
  IAutoMovieLoftSectionLegacy,
  IAutoMovieLoftSectionSource,
  IAutoMovieLoftViewRead,
  IAutoMovieLoftViewSource,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieEngineLoftSectionBoundary } from "./AutoMovieEngineLoftSectionBoundary";
import { AutoMovieEngineLoftSectionLegacy } from "./AutoMovieEngineLoftSectionLegacy";
import { AutoMovieEngineLoftSectionSource } from "./AutoMovieEngineLoftSectionSource";
import { AutoMovieEngineLoftViewRead } from "./AutoMovieEngineLoftViewRead";
import { loftChainSampling } from "./internal/loftChainSampling";

/** Complete generating laws for the one span changed by continuation. */
export namespace AutoMovieEngineLoftSectionConnect {
  /** Capture the actual complete family at a regular station, oriented once. */
  export function capture(
    chain: IAutoMovieLoftChain,
    station: number,
    sign: 1 | -1 = 1,
  ): IAutoMovieResult<IAutoMovieFamily> {
    try {
      const [lo, hi]: [number, number] = loftChainSampling.bracket(
        chain,
        station,
      );
      const source: IAutoMovieLoftSectionSource.ISource | null =
        AutoMovieEngineLoftSectionSource.validate(chain, lo, hi);
      const layer: Layer | undefined = chain.layers.find(
        (value: IAutoMovieLoftChain.ILayer): boolean => value.y === station,
      );
      const endpoint: IAutoMovieLoftSectionSource.IEndpoint | null =
        layer === undefined
          ? null
          : AutoMovieEngineLoftSectionSource.endpoint(layer);
      let field: IAutoMovieFamily;
      if (endpoint !== null) field = endpoint.field;
      else {
        const span: IAutoMovieLoftSectionConnect.ISpan | null = active(
          chain,
          station,
        );
        if (span?.kind === "native") {
          const inputs: IAutoMovieResult<IAutoMovieLoftViewRead.IJets> =
            AutoMovieEngineLoftSectionBoundary.read(span.law, station);
          if (!inputs.success) return inputs;
          field = { kind: "native", inputs: inputs.value };
        } else if (span?.kind === "mixed") {
          if (station !== span.from && station !== span.to)
            return {
              success: false,
              reason:
                "A mixed generating-field interior cannot be captured as an eight-scalar native boundary.",
            };
          // Inside, the opposite law owns both ends.
          const native: boolean =
            span.nativeEnd !== "inside" &&
            station === (span.nativeEnd === "bottom" ? span.from : span.to);
          const law:
            | IAutoMovieLoftSectionBoundary.IBridge
            | IAutoMovieLoftViewSource.ISource
            | IAutoMovieLoftSectionSource.IEndpoint = native
              ? span.native
              : span.basis;
          if (law.kind === "endpoint") field = law.field;
          else {
            const inputs: IAutoMovieResult<IAutoMovieLoftViewRead.IJets> =
              law.kind === "view"
                ? AutoMovieEngineLoftViewRead.jets(law, station)
                : AutoMovieEngineLoftSectionBoundary.read(law, station);
            if (!inputs.success) return inputs;
            field = { kind: "native", inputs: inputs.value };
          }
        } else if (span?.kind === "basis" || source === null)
          field = basis(chain, station);
        else {
          const inputs: IAutoMovieResult<IAutoMovieLoftViewRead.IJets> =
            AutoMovieEngineLoftViewRead.jets(source.data, station);
          if (!inputs.success) return inputs;
          field = { kind: "native", inputs: inputs.value };
        }
      }
      return { success: true, value: orient(field, sign) };
    } catch (error: unknown) {
      return {
        success: false,
        reason: `Boundary of ${chain.name} at ${station} mm: ${error instanceof Error ? error.message : String(error)}`,
      };
    }
  }

  /**
   * Publish complete changed-span laws after kept/transformed endpoint rows
   * exist.
   */
  export function finish(chain: IAutoMovieLoftChain): IAutoMovieLoftChain {
    let spans: IAutoMovieLoftSectionConnect.ISpan[] =
      chain.sectionSpans?.slice() ?? [];
    let changed: boolean = false;
    for (let index: number = 0; index + 1 < chain.layers.length; index++) {
      const a: Layer = chain.layers[index]!;
      const b: Layer = chain.layers[index + 1]!;
      if (a.sectionSource === undefined && b.sectionSource === undefined)
        continue;
      const first: IAutoMovieResult<IAutoMovieFamily> = capture(chain, a.y);
      const last: IAutoMovieResult<IAutoMovieFamily> = capture(chain, b.y);
      if (!first.success) throw new Error(first.reason);
      if (!last.success) throw new Error(last.reason);
      const law: IAutoMovieResult<IAutoMovieLoftSectionConnect.ISpan> = create(
        first.value,
        a,
        last.value,
        b,
      );
      if (!law.success) throw new Error(law.reason);
      spans = spans.filter(
        (old: IAutoMovieLoftSectionConnect.ISpan): boolean => {
          const [low, high]: readonly [number, number] = bounds(old);
          if (low === a.y && high === b.y) return false;
          if (low < b.y && high > a.y)
            throw new Error(
              "A changed native boundary overlaps an existing composed span without re-expression.",
            );
          return true;
        },
      );
      spans.push(law.value);
      changed = true;
    }
    return changed ? { ...chain, sectionSpans: spans } : chain;
  }

  /** The declared changed-span law at a station, or genuine absence. */
  export function active(
    chain: IAutoMovieLoftChain,
    station: number,
  ): IAutoMovieLoftSectionConnect.ISpan | null {
    if (chain.sectionSpans === undefined) return null;
    for (const span of chain.sectionSpans) {
      const [first, last]: readonly [number, number] = bounds(span);
      if (last <= first)
        throw new Error("A present native span has invalid physical bounds.");
      // A mixed law's opposite law is a view source, read at every station, or an endpoint bound to one of the chain's layers.
      if (span.kind === "mixed" && span.basis?.kind !== "view") {
        const endpoint:
          | IAutoMovieLoftSectionSource.IEndpoint
          | IAutoMovieLoftViewSource.ISource
          | null
          | undefined = span.basis;
        if (
          endpoint === null ||
          endpoint === undefined ||
          endpoint.kind !== "endpoint" ||
          endpoint.field?.kind !== "basis"
        )
          throw new Error(
            "The present mixed law has no complete basis endpoint.",
          );
        const bound: IAutoMovieLoftSectionSource.IEndpoint = endpoint;
        const layer: IAutoMovieLoftChain.ILayer | undefined = chain.layers.find(
          (entry: IAutoMovieLoftChain.ILayer): boolean =>
            entry.y === bound.binding.station,
        );
        if (layer !== undefined)
          AutoMovieEngineLoftSectionSource.endpoint({
            ...layer,
            sectionSource: bound,
          });
      }
      if (station >= first && station <= last) return span;
    }
    return null;
  }

  /** Physical station bounds of a declared generating law. */
  export function bounds(
    span: IAutoMovieLoftSectionConnect.ISpan,
  ): readonly [number, number] {
    if (span?.kind === "native")
      return [span.law.ends[0].station, span.law.ends[1].station];
    if (span?.kind === "basis" || span?.kind === "mixed")
      return [span.from, span.to];
    throw new Error("The present native span kind is unsupported.");
  }
}

/*
 * Complete actual basis functions for one regular endpoint.
 */
type Basis = Extract<IAutoMovieFamily, { kind: "basis" }>;

/*
 * A kept/transformed layer may retain an explicit endpoint family.
 */
type Layer = IAutoMovieLoftChain.ILayer & {
  sectionSource?: IAutoMovieLoftSectionSource.IEndpoint;
};

/*
 * Capture a complete actual basis endpoint rather than a finite collection of
 * phase samples.
 */
function basis(chain: IAutoMovieLoftChain, station: number): Basis {
  const prepared: IAutoMovieLoftSectionLegacy.IPrepared =
    AutoMovieEngineLoftSectionLegacy.prepare(chain, station, 2);
  if (prepared.kind !== "jet")
    throw new Error("The endpoint has no actual complete physical basis2.");
  return { kind: "basis", order: prepared.order, rows: prepared.rows };
}

/*
 * Reflect a whole function once, including actual station derivative signs.
 */
function orient(field: IAutoMovieFamily, sign: 1 | -1): IAutoMovieFamily {
  if (sign !== 1 && sign !== -1)
    throw new Error("A boundary direction must be 1 or -1.");
  if (field.kind === "native")
    return {
      kind: "native",
      inputs: AutoMovieEngineLoftSectionBoundary.orient(field.inputs, sign),
    };
  if (sign === 1) return structuredClone(field);
  const n: number = field.order;
  const rows: number[][] = field.rows.map(
    (row: number[], derivative: number): number[] => {
      const values: number[] = new Array<number>(2 * n);
      const stationSign: number = derivative === 1 ? -1 : 1;
      for (let q: number = 0; q < n; q++) {
        const reversed: number = (n - q) % n;
        values[q] = stationSign * row[reversed]!;
        values[n + q] = -stationSign * row[n + reversed]!;
      }
      return values;
    },
  );
  return { kind: "basis", order: n, rows: [rows[0]!, rows[1]!, rows[2]!] };
}

/*
 * Actual native endpoint2 defines a positive extension whose free far end is
 * explicitly constant.
 */
function create(
  first: IAutoMovieFamily,
  lower: IAutoMovieLoftChain.ILayer,
  last: IAutoMovieFamily,
  upper: IAutoMovieLoftChain.ILayer,
): IAutoMovieResult<IAutoMovieLoftSectionConnect.ISpan> {
  const from: number = lower.y;
  const to: number = upper.y;
  if (to <= from)
    return {
      success: false,
      reason: "A continuation span needs increasing physical bounds.",
    };
  if (first.kind === "basis" && last.kind === "basis")
    return { success: true, value: { kind: "basis", from, to } };
  const nativeEnd: "bottom" | "top" =
    first.kind === "native" ? "bottom" : "top";
  const native: Extract<IAutoMovieFamily, { kind: "native" }> =
    first.kind === "native"
      ? first
      : (last as Extract<IAutoMovieFamily, { kind: "native" }>);
  const start: IAutoMovieLoftViewRead.IJets =
    first.kind === "native" ? first.inputs : constant(native.inputs);
  const end: IAutoMovieLoftViewRead.IJets =
    last.kind === "native" ? last.inputs : constant(native.inputs);
  const law: IAutoMovieResult<IAutoMovieLoftSectionBoundary.IBridge> =
    AutoMovieEngineLoftSectionBoundary.create(
      { station: from, inputs: start },
      { station: to, inputs: end },
    );
  if (!law.success) return law;
  if (first.kind === "native" && last.kind === "native")
    return { success: true, value: { kind: "native", law: law.value } };
  const other: Basis = first.kind === "basis" ? first : (last as Basis);
  return {
    success: true,
    value: {
      kind: "mixed",
      from,
      to,
      native: law.value,
      nativeEnd,
      basis: AutoMovieEngineLoftSectionSource.bind(
        nativeEnd === "bottom" ? upper : lower,
        other,
      ),
    },
  };
}

/*
 * These zero derivatives define the free constant extension, never an
 * unavailable actual source.
 */
function constant(
  inputs: IAutoMovieLoftViewRead.IJets,
): IAutoMovieLoftViewRead.IJets {
  return {
    extents: inputs.extents.map(
      (jet: readonly number[]): [number, number, number] => [jet[0]!, 0, 0],
    ),
    shoulders: inputs.shoulders.map(
      (jet: readonly number[]): [number, number, number] => [jet[0]!, 0, 0],
    ),
  };
}
