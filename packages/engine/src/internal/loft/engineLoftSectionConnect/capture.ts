import type { IAutoMovieFamily, IAutoMovieLoftChain, IAutoMovieLoftSectionBoundary, IAutoMovieLoftSectionConnect, IAutoMovieLoftSectionLegacy, IAutoMovieLoftSectionSource, IAutoMovieLoftViewRead, IAutoMovieLoftViewSource, IAutoMovieResult } from "@automovie/interface";
import { AutoMovieEngineLoftSectionBoundary } from "../../../geometry/AutoMovieEngineLoftSectionBoundary";
import { AutoMovieEngineLoftSectionLegacy } from "../../../geometry/AutoMovieEngineLoftSectionLegacy";
import { AutoMovieEngineLoftSectionSource } from "../../../geometry/AutoMovieEngineLoftSectionSource";
import { AutoMovieEngineLoftViewRead } from "../../../geometry/AutoMovieEngineLoftViewRead";
import { readLoftChainLayerBracket } from "../loftChainSampling";

import { active } from "./active";
import type { Basis } from "./Basis";
import type { Layer } from "./Layer";

/** Capture the complete endpoint family of a chain at a layer station. */
export function capture(
  chain: IAutoMovieLoftChain,
  station: number,
  sign: 1 | -1 = 1,
): IAutoMovieResult<IAutoMovieFamily> {
  try {
    const [lo, hi]: [number, number] = readLoftChainLayerBracket(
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

/** Capture a complete basis endpoint as functions, not phase samples. */
function basis(chain: IAutoMovieLoftChain, station: number): Basis {
  const prepared: IAutoMovieLoftSectionLegacy.IPrepared =
    AutoMovieEngineLoftSectionLegacy.prepare(chain, station, 2);
  if (prepared.kind !== "jet")
    throw new Error("The endpoint has no actual complete physical basis2.");
  return { kind: "basis", order: prepared.order, rows: prepared.rows };
}

/** Reflect a whole endpoint family once, including station derivative signs. */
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
