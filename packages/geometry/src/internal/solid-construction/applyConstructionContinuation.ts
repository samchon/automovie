import type {
  IAutoMovieGeometryError,
  IAutoMovieResult,
} from "@automovie/interface";

import type { IAutoMovieFamily } from "../../geometry/construction/IAutoMovieFamily";
import { AutoMovieGeometryLoftChain } from "../../geometry/loft/AutoMovieGeometryLoftChain";
import { AutoMovieGeometryLoftSection } from "../../geometry/loft/AutoMovieGeometryLoftSection";
import { AutoMovieGeometryLoftSectionConnect } from "../../geometry/loft/AutoMovieGeometryLoftSectionConnect";
import { AutoMovieGeometryLoftSectionSource } from "../../geometry/loft/AutoMovieGeometryLoftSectionSource";
import type { IAutoMovieLoftChain } from "../../geometry/loft/IAutoMovieLoftChain";
import * as AutoMovieGeometryLoftCoefficientSourceOperations from "../../operations/AutoMovieGeometryLoftCoefficientSourceOperations";
import * as AutoMovieGeometryResultOperations from "../../operations/AutoMovieGeometryResultOperations";
import * as AutoMovieGeometrySurfaceFrameOperations from "../../operations/AutoMovieGeometrySurfaceFrameOperations";
import { applyConstructionContinuationTransform } from "./applyConstructionContinuationTransform";
import { constructionBoundary } from "./constructionBoundary";
import { signConstructionContinuation } from "./signConstructionContinuation";

const refuseGeometry = AutoMovieGeometryResultOperations.refuseGeometry;
const controls = AutoMovieGeometryLoftCoefficientSourceOperations.controls;
const validate = AutoMovieGeometrySurfaceFrameOperations.validate;

export function applyConstructionContinuation(
  host: IAutoMovieLoftChain,
  hostEnd: "bottom" | "top",
  part: IAutoMovieLoftChain,
  partEnd: "bottom" | "top",
): IAutoMovieResult<IAutoMovieLoftChain, IAutoMovieGeometryError, null> {
  if (host.basis !== "spline" || part.basis !== "spline")
    return refuseGeometry("construction", "both chains must carry spline sections");
  if (AutoMovieGeometryLoftChain.closed(host, hostEnd))
    return refuseGeometry("construction", `the host's ${hostEnd} end closes in a pole`);
  if (AutoMovieGeometryLoftChain.closed(part, partEnd))
    return refuseGeometry("construction", `the part's ${partEnd} end closes in a pole`);

  // An already shared native boundary keeps both original density-specific
  // representations and every adjacent interval; copying rows cannot do so.
  if (host.order !== part.order) {
    const boundary = constructionBoundary(
      host,
      hostEnd,
      part,
      partEnd,
      signConstructionContinuation(hostEnd, partEnd),
    );
    return boundary.success ? { success: true, value: part } : boundary;
  }
  const source: IAutoMovieLoftChain.ILayer =
    hostEnd === "bottom"
      ? host.layers[0]!
      : host.layers[host.layers.length - 1]!;
  validate(source);
  controls(host, source.y);
  const index: number = partEnd === "bottom" ? 0 : part.layers.length - 1;
  const layer: IAutoMovieLoftChain.ILayer = applyConstructionContinuationTransform(
    source,
    part.layers[index]!.y,
    part.order,
    signConstructionContinuation(hostEnd, partEnd),
  );
  const layers: IAutoMovieLoftChain.ILayer[] = part.layers.slice();
  layers[index] = layer;
  if (
    !AutoMovieGeometryLoftSection.present(host) &&
    !AutoMovieGeometryLoftSection.present(part)
  )
    return { success: true, value: { ...part, layers } };
  const field: IAutoMovieResult<IAutoMovieFamily, IAutoMovieGeometryError, null> =
    AutoMovieGeometryLoftSectionConnect.capture(
      host,
      source.y,
      signConstructionContinuation(hostEnd, partEnd),
    );
  if (!field.success) return field;
  layer.sectionSource = AutoMovieGeometryLoftSectionSource.bind(
    layer,
    field.value,
  );
  return AutoMovieGeometryLoftSectionConnect.finish({ ...part, layers });
}
