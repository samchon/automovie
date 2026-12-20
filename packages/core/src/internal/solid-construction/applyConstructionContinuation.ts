import {
  AutoMovieGeometryLoftCoefficientSourceOperations,
  AutoMovieGeometryLoftSectionConnect,
  AutoMovieGeometryLoftSectionSource,
  AutoMovieGeometryResultOperations,
  AutoMovieGeometrySurfaceFrameOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieFamily,
  IAutoMovieGeometryError,
  IAutoMovieLoftChain,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieCoreLoftChain } from "../../geometry/loft/AutoMovieCoreLoftChain";
import { AutoMovieCoreLoftSection } from "../../geometry/loft/AutoMovieCoreLoftSection";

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
  if (AutoMovieCoreLoftChain.closed(host, hostEnd))
    return refuseGeometry("construction", `the host's ${hostEnd} end closes in a pole`);
  if (AutoMovieCoreLoftChain.closed(part, partEnd))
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
    !AutoMovieCoreLoftSection.present(host) &&
    !AutoMovieCoreLoftSection.present(part)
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
