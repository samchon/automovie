import type {
  IAutoMovieDetectSupportToppling,
  IAutoMovieHullEdge,
  IAutoMovieInteractionEvent,
  IAutoMovieSupportResult,
  IAutoMovieVector3,
  IAutoMovieViolationCollector,
} from "@automovie/interface";

import { prepareConvexHull2D } from "../convex-hull/hullQueries/prepareConvexHull2D";
import { prepareNearestHullEdge } from "../convex-hull/hullQueries/prepareNearestHullEdge";
import { preparePointHullDistance } from "../convex-hull/hullQueries/preparePointHullDistance";
import { roundToThousandths } from "../scalar-arithmetic/scalarArithmetic/roundToThousandths";
import { prepareClosestPointOnSegmentXZ } from "../segment-geometry/segmentDistanceOperations/prepareClosestPointOnSegmentXZ";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { normalize } from "../vectors/vector3/normalize";
import { DEFAULT_MARGIN } from "./DEFAULT_MARGIN";

/** Advise a topple when an XZ center lies beyond a support hull and margin. */
export function detectSupportToppling(
  props: IAutoMovieDetectSupportToppling.IProps,
): IAutoMovieSupportResult {
  const collector: IAutoMovieViolationCollector =
    new AutoMovieEngineViolationCollector();
  const path: string = props.path ?? "$input";
  const margin: number =
    props.margin === undefined ? DEFAULT_MARGIN : props.margin;
  const node: string | null = props.node ?? null;

  if (props.support.length === 0) {
    collector.push(
      "type",
      `${path}.support`,
      "support must contain at least one contact point",
      props.support,
    );
    return {
      validation: collector.toValidation(),
      events: [],
      toppling: null,
    };
  }
  if (margin < 0) {
    collector.push(
      "range",
      `${path}.margin`,
      `margin must be >= 0, but was ${margin}`,
      margin,
    );
    return {
      validation: collector.toValidation(),
      events: [],
      toppling: null,
    };
  }

  const hull: IAutoMovieVector3[] = prepareConvexHull2D()(props.support);
  const distance: number = preparePointHullDistance(hull)(props.centerOfMass);
  if (distance <= margin)
    return { validation: collector.toValidation(), events: [], toppling: null };

  const edge: IAutoMovieHullEdge = prepareNearestHullEdge(hull)(
    props.centerOfMass,
  );
  const nearest: IAutoMovieVector3 = prepareClosestPointOnSegmentXZ(
    edge.start,
    edge.end,
  )(props.centerOfMass);
  const fallDirection: IAutoMovieVector3 = normalize({
    x: props.centerOfMass.x - nearest.x,
    y: 0,
    z: props.centerOfMass.z - nearest.z,
  });
  const overshoot: number = distance - margin;
  const event: IAutoMovieInteractionEvent = {
    id: "fall:0",
    kind: "fall",
    source: "sampledProximity",
    time: 0,
    actor: node,
    target: null,
    object: null,
    point: { x: nearest.x, y: props.centerOfMass.y, z: nearest.z },
    actionIndex: null,
    reaction: null,
  };

  if (props.physicsIntent !== undefined)
    return {
      validation: collector.toValidation(),
      events: [event],
      toppling: null,
    };

  collector.warn(
    "physics",
    `${path}.support.overshoot`,
    `object${node === null ? "" : ` "${node}"`} center of mass overhangs its support by ${roundToThousandths(overshoot)}m and would topple`,
    overshoot,
    overshoot,
  );
  return {
    validation: collector.toValidation(),
    events: [event],
    toppling: {
      tipEdgeStart: edge.start,
      tipEdgeEnd: edge.end,
      fallDirection,
      overshoot,
    },
  };
}
