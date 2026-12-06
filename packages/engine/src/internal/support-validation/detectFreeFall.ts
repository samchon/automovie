import type {
  IAutoMovieClip,
  IAutoMovieDetectFreeFall,
  IAutoMovieFreeFallResult,
  IAutoMovieInteractionEvent,
  IAutoMovieViolationCollector,
} from "@automovie/interface";

import { AutoMovieEngineAir } from "../../physics/AutoMovieEngineAir";
import { prepareConvexHull2D } from "../convex-hull/hullQueries/prepareConvexHull2D";
import { preparePointHullDistance } from "../convex-hull/hullQueries/preparePointHullDistance";
import { GRAVITY_DOWN } from "../physical-gravity/GRAVITY_DOWN";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { DEFAULT_FALL_DURATION } from "./DEFAULT_FALL_DURATION";
import { DEFAULT_MARGIN } from "./DEFAULT_MARGIN";
import { DEFAULT_VELOCITY } from "./DEFAULT_VELOCITY";
import { empty } from "./empty";

/**
 * Advise free fall for an unsupported, unattached body that is not already
 * falling.
 */
export function detectFreeFall(
  props: IAutoMovieDetectFreeFall.IProps,
): IAutoMovieFreeFallResult {
  const collector: IAutoMovieViolationCollector =
    new AutoMovieEngineViolationCollector();
  const path: string = props.path ?? "$input";
  const margin: number =
    props.margin === undefined ? DEFAULT_MARGIN : props.margin;
  const fallDuration: number =
    props.fallDuration === undefined
      ? DEFAULT_FALL_DURATION
      : props.fallDuration;
  const node: string | null = props.node ?? null;

  if (margin < 0) {
    collector.push(
      "range",
      `${path}.margin`,
      `margin must be >= 0, but was ${margin}`,
      margin,
    );
    return empty(collector);
  }
  if (fallDuration <= 0) {
    collector.push(
      "range",
      `${path}.fallDuration`,
      `fallDuration must be > 0, but was ${fallDuration}`,
      fallDuration,
    );
    return empty(collector);
  }

  const supported: boolean =
    props.support.length > 0 &&
    preparePointHullDistance(prepareConvexHull2D()(props.support))(
      props.centerOfMass,
    ) <= margin;
  const expectedToFall: boolean =
    props.body !== null && !supported && !props.attached && !props.falling;
  if (!expectedToFall) return empty(collector);

  const event: IAutoMovieInteractionEvent = {
    id: "fall:0",
    kind: "fall",
    source: "sampledProximity",
    time: 0,
    actor: node,
    target: null,
    object: null,
    point: props.centerOfMass,
    actionIndex: null,
    reaction: null,
  };
  if (props.physicsIntent !== undefined)
    return {
      validation: collector.toValidation(),
      events: [event],
      trajectory: null,
    };

  collector.warn(
    "physics",
    `${path}.gravity`,
    `object${node === null ? "" : ` "${node}"`} is unsupported and would fall`,
    props.centerOfMass,
  );
  const trajectory: IAutoMovieClip = AutoMovieEngineAir.projectileTrajectory(
    node ?? "object",
    {
      origin: props.centerOfMass,
      velocity: props.velocity ?? DEFAULT_VELOCITY,
      gravity: props.gravity ?? GRAVITY_DOWN,
    },
    fallDuration,
    props.fps,
  );
  return {
    validation: collector.toValidation(),
    events: [event],
    trajectory,
  };
}
