import type {
  IAutoMovieFamily,
  IAutoMovieGeometryError,
  IAutoMovieLoftChain,
  IAutoMovieResult,
} from "@automovie/interface";

import { AutoMovieCoreLoftChain } from "../../geometry/loft/AutoMovieCoreLoftChain";
import { AutoMovieCoreLoftSection } from "../../geometry/loft/AutoMovieCoreLoftSection";
import { AutoMovieCoreLoftSectionConnect } from "../../geometry/loft/AutoMovieCoreLoftSectionConnect";
import { AutoMovieCoreLoftSectionSource } from "../../geometry/loft/AutoMovieCoreLoftSectionSource";
import { refuseGeometry } from "../geometry-result/refuseGeometry";
import { controls } from "../loft/engineLoftCoefficientSource/controls";
import { validate } from "../surface-frame/engineLoftFrameSource/validate";
import { applyConstructionContinuationTransform } from "./applyConstructionContinuationTransform";
import { constructionBoundary } from "./constructionBoundary";
import { signConstructionContinuation } from "./signConstructionContinuation";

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
    AutoMovieCoreLoftSectionConnect.capture(
      host,
      source.y,
      signConstructionContinuation(hostEnd, partEnd),
    );
  if (!field.success) return field;
  layer.sectionSource = AutoMovieCoreLoftSectionSource.bind(
    layer,
    field.value,
  );
  return AutoMovieCoreLoftSectionConnect.finish({ ...part, layers });
}
