import { refuseGeometry } from "../../geometry-result/refuseGeometry";
import type {
  IAutoMovieFamily,
  IAutoMovieLoftChain,
  IAutoMovieLoftSectionBoundary,
  IAutoMovieLoftSectionConnect,
  IAutoMovieLoftSectionSource,
  IAutoMovieLoftViewRead,
  IAutoMovieLoftViewSource,
  IAutoMovieGeometryError,
} from "@automovie/interface";

import { read } from "../engineLoftSectionBoundary/read";
import { endpoint as readEndpoint } from "../engineLoftSectionSource/endpoint";
import { validate } from "../engineLoftSectionSource/validate";
import { jets } from "../engineLoftViewRead/jets";
import { readLoftChainLayerBracket } from "../loftChainSampling";
import type { Layer } from "./Layer";
import { active } from "./active";
import { captureBasis } from "./captureBasis";
import { orientFamily } from "./orientFamily";

/** Capture the complete endpoint family of a chain at a layer station. */
export function capture(
  chain: IAutoMovieLoftChain,
  station: number,
  sign: 1 | -1 = 1,
): IAutoMovieGeometryError.IResult<IAutoMovieFamily> {
  try {
    const [lo, hi]: [number, number] = readLoftChainLayerBracket(
      chain,
      station,
    );
    const source: IAutoMovieLoftSectionSource.ISource | null = validate(
      chain,
      lo,
      hi,
    );
    const layer: Layer | undefined = chain.layers.find(
      (value: IAutoMovieLoftChain.ILayer): boolean => value.y === station,
    );
    const endpoint: IAutoMovieLoftSectionSource.IEndpoint | null =
      layer === undefined ? null : readEndpoint(layer);
    let field: IAutoMovieFamily;
    let warnings: readonly IAutoMovieGeometryError[] | undefined;
    if (endpoint !== null) field = endpoint.field;
    else {
      const span: IAutoMovieLoftSectionConnect.ISpan | null = active(
        chain,
        station,
      );
      if (span?.kind === "native") {
        const inputs: IAutoMovieGeometryError.IResult<IAutoMovieLoftViewRead.IJets> = read(
          span.law,
          station,
        );
        if (!inputs.success) return { ...inputs, value: null };
        if (inputs.value === null)
          return refuseGeometry("surface", "The endpoint has no admitted native section.");
        warnings = inputs.warnings;
        field = { kind: "native", inputs: inputs.value };
      } else if (span?.kind === "mixed") {
        if (station !== span.from && station !== span.to)
          return refuseGeometry("surface", "A mixed generating-field interior cannot be captured as an eight-scalar native boundary.");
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
          const inputs: IAutoMovieGeometryError.IResult<IAutoMovieLoftViewRead.IJets> =
            law.kind === "view" ? jets(law, station) : read(law, station);
          if (!inputs.success) return { ...inputs, value: null };
          if (inputs.value === null)
            return refuseGeometry("surface", "The endpoint has no admitted native section.");
          warnings = inputs.warnings;
          field = { kind: "native", inputs: inputs.value };
        }
      } else if (span?.kind === "basis" || source === null)
        field = captureBasis(chain, station);
      else {
        const inputs: IAutoMovieGeometryError.IResult<IAutoMovieLoftViewRead.IJets> = jets(
          source.data,
          station,
        );
        if (!inputs.success) return { ...inputs, value: null };
        if (inputs.value === null)
          return refuseGeometry("surface", "The endpoint has no admitted native section.");
        warnings = inputs.warnings;
        field = { kind: "native", inputs: inputs.value };
      }
    }
    return {
      success: true,
      value: orientFamily(field, sign),
      ...(warnings === undefined ? {} : { warnings }),
    };
  } catch (error: unknown) {
    return refuseGeometry("surface", `Boundary of ${chain.name} at ${station} mm: ${error instanceof Error ? error.message : String(error)}`);
  }
}
