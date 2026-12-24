import type { IAutoMovieLoftChain } from "../../../geometry/loft/IAutoMovieLoftChain";
import type { IAutoMovieLoftSectionConnect } from "../../../geometry/loft/IAutoMovieLoftSectionConnect";
import * as AutoMovieGeometryLoftSectionConnectOperations from "../../../operations/AutoMovieGeometryLoftSectionConnectOperations";
import * as AutoMovieGeometryLoftSectionSourceOperations from "../../../operations/AutoMovieGeometryLoftSectionSourceOperations";
import { present } from "./present";

const bounds = AutoMovieGeometryLoftSectionConnectOperations.bounds;
const available = AutoMovieGeometryLoftSectionSourceOperations.regular;

/** Tell whether every layer span of a chain has a second-order section law. */
export function regular(chain: IAutoMovieLoftChain): boolean {
  if (!available(chain)) return false;
  if (!present(chain))
    return chain.layers.every(
      (layer: IAutoMovieLoftChain.ILayer): boolean =>
        layer.curvatures !== undefined,
    );
  for (let q: number = 0; q + 1 < chain.layers.length; q++) {
    const a: IAutoMovieLoftChain.ILayer = chain.layers[q]!;
    const b: IAutoMovieLoftChain.ILayer = chain.layers[q + 1]!;
    const law: IAutoMovieLoftSectionConnect.ISpan | undefined =
      chain.sectionSpans?.find(
        (span: IAutoMovieLoftSectionConnect.ISpan): boolean => {
          const [from, to]: readonly [number, number] = bounds(span);
          return from <= a.y && to >= b.y;
        },
      );
    if (
      law === undefined &&
      (a.sectionSource !== undefined || b.sectionSource !== undefined)
    )
      return false;
    const legacy: boolean =
      law?.kind === "basis" ||
      (law === undefined && chain.nativeSource === undefined);
    if (legacy && (a.curvatures === undefined || b.curvatures === undefined))
      return false;
  }
  return true;
}
