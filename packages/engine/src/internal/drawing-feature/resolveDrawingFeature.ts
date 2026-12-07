import type { IAutoMovieBuiltElement, IAutoMovieBuiltEnvironment, IAutoMovieDrawingDesignIndex, IAutoMovieDrawingFeature, IAutoMovieDrawingFeatureResolution, IAutoMovieDrawingTriangle, IAutoMovieModel, IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";

import type { IWelded } from "./IWelded";
import type { IWeldedEdge } from "./IWeldedEdge";
import { FEATURE_AXIS_INDICES } from "./FEATURE_AXIS_INDICES";
import { add as addVector3 } from "../vectors/vector3/add";
import { canonicalEdges } from "./canonicalEdges";
import { canonicalVertices } from "./canonicalVertices";
import { checkFeatureCount } from "./checkFeatureCount";
import { create as createVector3 } from "../vectors/vector3/create";
import { drawingElementTriangles } from "../drawing-triangles/drawingElementTriangles";
import { drawingPartDemand } from "../drawing-design/drawingPartDemand";
import { elementOf } from "../drawing-design/elementOf";
import { indexDrawingDesign } from "../drawing-design/indexDrawingDesign";
import { length as lengthVector3 } from "../vectors/vector3/length";
import { modelOf } from "../drawing-design/modelOf";
import { normalize as normalizeVector3 } from "../vectors/vector3/normalize";
import { scale as scaleVector3 } from "../vectors/vector3/scale";
import { staleFeature } from "./staleFeature";
import { subtract as subtractVector3 } from "../vectors/vector3/subtract";
import { transformPoint as transformPointMatrix4 } from "../matrix/matrix4/transformPoint";

export function resolveDrawingFeature(
  environment: IAutoMovieBuiltEnvironment,
  feature: IAutoMovieDrawingFeature,
  design: IAutoMovieDrawingDesignIndex = indexDrawingDesign(
    environment,
    drawingPartDemand(environment, [], [feature]),
  ),
): IAutoMovieDrawingFeatureResolution {
  const element: IAutoMovieBuiltElement | undefined =
    elementOf(design, feature.element);
  if (element === undefined)
    return staleFeature(
      `built environment "${environment.id}" has no element "${feature.element}"`,
    );

  if (feature.kind === "axis") {
    // Integral on purpose: a fractional index names no axis, and would
    // otherwise produce a zero direction reported as a collapsed scale.
    if (!FEATURE_AXIS_INDICES.includes(feature.index))
      return staleFeature(
        `element "${element.id}" axis index must be 0, 1 or 2, but was ${feature.index}`,
      );
    if (feature.count !== null && feature.count !== 3)
      return staleFeature(
        `element "${element.id}" has 3 axes, but the target was authored against ${feature.count}`,
        3,
      );
    const matrix: number[] = design.matrices[
      design.elements.findIndex(
        (candidate: IAutoMovieBuiltElement): boolean =>
          candidate.id === element.id,
      )
    ]!;
    const origin: IAutoMovieVector3 = transformPointMatrix4(
      matrix,
      createVector3(),
    );
    const tip: IAutoMovieVector3 = transformPointMatrix4(
      matrix,
      createVector3(
        feature.index === 0 ? 1 : 0,
        feature.index === 1 ? 1 : 0,
        feature.index === 2 ? 1 : 0,
      ),
    );
    const direction: IAutoMovieVector3 = subtractVector3(
      tip,
      origin,
    );
    if (lengthVector3(direction) === 0)
      return staleFeature(
        `element "${element.id}" axis ${feature.index} is collapsed by its own scale, so it has no direction`,
      );
    return {
      status: "resolved",
      point: origin,
      direction: normalizeVector3(direction),
      count: 3,
      reason: null,
    };
  }

  if (element.model === null)
    return staleFeature(
      `element "${element.id}" has no model, so it carries no "${feature.kind}" feature`,
    );
  const model: IAutoMovieModel | undefined = modelOf(design, element.model);
  if (model === undefined)
    return staleFeature(
      `element "${element.id}" cites runtime model "${element.model}", whose geometry this design does not carry`,
    );
  const parts: IAutoMovieModelPart[] =
    feature.part === null
      ? model.parts
      : model.parts.filter(
          (part: IAutoMovieModelPart): boolean => part.id === feature.part,
        );
  if (parts.length === 0)
    return staleFeature(`model "${model.id}" has no part "${String(feature.part)}"`);
  const triangles: IAutoMovieDrawingTriangle[] = drawingElementTriangles(
    design,
    element,
    model,
    parts,
  );

  if (feature.kind === "centroid") {
    if (feature.index !== 0)
      return staleFeature(
        `element "${element.id}" centroid index must be 0, but was ${feature.index}`,
      );
    if (feature.count !== null && feature.count !== 1)
      return staleFeature(
        `element "${element.id}" has 1 centroid, but the target was authored against ${feature.count}`,
        1,
      );
    const vertices: IWelded[] = canonicalVertices(triangles);
    if (vertices.length === 0)
      return staleFeature(
        `element "${element.id}" has no geometry, so it has no centroid`,
      );
    return {
      status: "resolved",
      point: scaleVector3(
        vertices.reduce(
          (sum: IAutoMovieVector3, vertex: IWelded): IAutoMovieVector3 =>
            addVector3(sum, vertex.point),
          createVector3(),
        ),
        1 / vertices.length,
      ),
      direction: null,
      count: 1,
      reason: null,
    };
  }

  if (feature.kind === "vertex") {
    const vertices: IWelded[] = canonicalVertices(triangles);
    const guard: IAutoMovieDrawingFeatureResolution | null = checkFeatureCount(
      feature,
      vertices,
      element.id,
      "vertex",
    );
    if (guard !== null) return guard;
    return {
      status: "resolved",
      point: vertices[feature.index]!.point,
      direction: null,
      count: vertices.length,
      reason: null,
    };
  }

  if (feature.kind === "edge") {
    const edges: IWeldedEdge[] = canonicalEdges(triangles);
    const guard: IAutoMovieDrawingFeatureResolution | null = checkFeatureCount(
      feature,
      edges,
      element.id,
      "edge",
    );
    if (guard !== null) return guard;
    const edge: IWeldedEdge = edges[feature.index]!;
    return {
      status: "resolved",
      point: scaleVector3(
        addVector3(edge.from.point, edge.to.point),
        0.5,
      ),
      direction: normalizeVector3(
        subtractVector3(edge.to.point, edge.from.point),
      ),
      count: edges.length,
      reason: null,
    };
  }

  const guard: IAutoMovieDrawingFeatureResolution | null = checkFeatureCount(
    feature,
    triangles,
    element.id,
    "face",
  );
  if (guard !== null) return guard;
  const face: IAutoMovieDrawingTriangle = triangles[feature.index]!;
  return {
    status: "resolved",
    point: scaleVector3(
      addVector3(
        addVector3(face.a, face.b),
        face.c,
      ),
      1 / 3,
    ),
    direction: null,
    count: triangles.length,
    reason: null,
  };
}
