import { refuseGeometry } from "../geometry-result/refuseGeometry";
import type {
  IAutoMovieResult,
  IAutoMovieFamily,
  IAutoMovieLoftChain,
  IAutoMovieGeometryError,
} from "@automovie/interface";

import { AutoMovieEngineLoftAdmissionError } from "../../geometry/AutoMovieEngineLoftAdmissionError";
import { AutoMovieEngineLoftChain } from "../../geometry/AutoMovieEngineLoftChain";
import { AutoMovieEngineLoftCoefficientSource } from "../../geometry/AutoMovieEngineLoftCoefficientSource";
import { AutoMovieEngineLoftFrameSource } from "../../geometry/AutoMovieEngineLoftFrameSource";
import { AutoMovieEngineLoftSection } from "../../geometry/AutoMovieEngineLoftSection";
import { AutoMovieEngineLoftSectionConnect } from "../../geometry/AutoMovieEngineLoftSectionConnect";
import { AutoMovieEngineLoftSectionSource } from "../../geometry/AutoMovieEngineLoftSectionSource";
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
  if (AutoMovieEngineLoftChain.closed(host, hostEnd))
    return refuseGeometry("construction", `the host's ${hostEnd} end closes in a pole`);
  if (AutoMovieEngineLoftChain.closed(part, partEnd))
    return refuseGeometry("construction", `the part's ${partEnd} end closes in a pole`);

  // An already shared native boundary keeps both original density-specific
  // representations and every adjacent interval; copying rows cannot do so.
  if (host.order !== part.order) {
    try {
      const reason: string | null = constructionBoundary(
        host,
        hostEnd,
        part,
        partEnd,
        signConstructionContinuation(hostEnd, partEnd),
      );
      return reason === null
        ? { success: true, value: part }
        : refuseGeometry("construction", reason);
    } catch (error: unknown) {
      if (!(error instanceof AutoMovieEngineLoftAdmissionError)) throw error;
      return refuseGeometry("construction", `Continuation source of ${part.name}: ${error.message}`);
    }
  }
  const source: IAutoMovieLoftChain.ILayer =
    hostEnd === "bottom"
      ? host.layers[0]!
      : host.layers[host.layers.length - 1]!;
  AutoMovieEngineLoftFrameSource.validate(source);
  AutoMovieEngineLoftCoefficientSource.controls(host, source.y);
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
    !AutoMovieEngineLoftSection.present(host) &&
    !AutoMovieEngineLoftSection.present(part)
  )
    return { success: true, value: { ...part, layers } };
  const field: IAutoMovieResult<IAutoMovieFamily, IAutoMovieGeometryError, null> =
    AutoMovieEngineLoftSectionConnect.capture(
      host,
      source.y,
      signConstructionContinuation(hostEnd, partEnd),
    );
  if (!field.success) return field;
  layer.sectionSource = AutoMovieEngineLoftSectionSource.bind(
    layer,
    field.value,
  );
  try {
    return {
      success: true,
      value: AutoMovieEngineLoftSectionConnect.finish({ ...part, layers }),
    };
  } catch (error: unknown) {
    return refuseGeometry("construction", `Continuation source of ${part.name}: ${error instanceof Error ? error.message : String(error)}`);
  }
}
