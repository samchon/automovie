import type {
  IAutoMoviePanelValue,
  IAutoMoviePlanarPoint,
  IAutoMovieTransform,
  IAutoMovieTravelMotion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareSortedPlanarHull } from "../../convex-hull/prepareSortedPlanarHull";
import { modelRestParts } from "../../model-rest-geometry/modelRestParts";
import { preparePoint } from "../../rigid-transforms/rigidTransform/preparePoint";
import { compose } from "../../rigid-transforms/transform/compose";
import { of } from "../../rigid-transforms/transform/of";
import { axisAngle } from "../../rotation/quaternion/axisAngle";
import { DEG2RAD } from "../../rotation/quaternion/DEG2RAD";
import { identity } from "../../rotation/quaternion/identity";
import { rotateVector } from "../../rotation/quaternion/rotateVector";
import { ENVIRONMENT_TOUCH } from "../ENVIRONMENT_TOUCH";
import { measureEnvironmentGap } from "../measureEnvironmentGap";
import type { IBuildingFill } from "./IBuildingFill";
import type { IBuildingLeaf } from "./IBuildingLeaf";

/**
 * Whether the leaves leave a clear passage free at the given travels.
 *
 * Each leaf counts as the convex plan of its corners. One that lies wholly above
 * or below the passage does not block it.
 *
 * @param leaves The leaves, each after the one that carries it.
 * @param values Their travels, radians or metres.
 * @param clear The clear passage.
 * @param depth Thickness of the wall, metres.
 */
export function passBuildingFill(
  leaves: readonly IBuildingLeaf[],
  values: readonly IAutoMoviePanelValue[],
  clear: IBuildingFill.IClear,
  depth: number,
): boolean {
  const { center, foot, width, height } = clear;
  const way: IAutoMoviePlanarPoint[] = [
    { x: center - width / 2, y: -depth / 2 },
    { x: center + width / 2, y: -depth / 2 },
    { x: center + width / 2, y: depth / 2 },
    { x: center - width / 2, y: depth / 2 },
  ];
  const frames: Map<string | null, IMoved> = new Map([
    [
      null,
      { origin: ORIGIN, frame: of(ORIGIN, identity()) },
    ],
  ]);
  for (const { joint, parent, origin, motion, model } of leaves) {
    const carrier: IMoved = frames.get(parent)!;
    const value: number = values.find(({ panel }): boolean => panel === joint)!
      .value;
    const rest: IAutoMovieTransform = of(
      {
        x: origin.x - carrier.origin.x,
        y: origin.y - carrier.origin.y,
        z: origin.z - carrier.origin.z,
      },
      identity(),
    );
    const frame: IAutoMovieTransform = compose(
      compose(carrier.frame, rest),
      move(motion, value),
    );
    frames.set(joint, { origin, frame });
    const place = preparePoint({
      position: frame.translation,
      rotation: frame.rotation,
    });
    const corners: IAutoMovieVector3[] = modelRestParts(model)
      .flatMap(({ points }): IAutoMovieVector3[] => points)
      .map(place);
    const heights: number[] = corners.map(({ y }): number => y);
    const low: number = heights.reduce((a, b): number => Math.min(a, b));
    const high: number = heights.reduce((a, b): number => Math.max(a, b));
    if (
      low >= foot + height - ENVIRONMENT_TOUCH ||
      high <= foot + ENVIRONMENT_TOUCH
    )
      continue;
    const plan: IAutoMoviePlanarPoint[] = prepareSortedPlanarHull("x", "z")(
      corners.sort((a, b): number => a.x - b.x || a.z - b.z),
    ).map(({ x, z }): IAutoMoviePlanarPoint => ({ x, y: z }));
    if (measureEnvironmentGap(plan, way) < -ENVIRONMENT_TOUCH) return false;
  }
  return true;
}

/** The displacement of a leaf in its own frame at a travel. */
function move(motion: IAutoMovieTravelMotion, value: number): IAutoMovieTransform {
  if (motion.kind === "prismatic")
    return of(
      {
        x: motion.axis.x * value,
        y: motion.axis.y * value,
        z: motion.axis.z * value,
      },
      identity(),
    );
  const { axis, pivot } = motion;
  const rotation = axisAngle(axis, value / DEG2RAD);
  const turned: IAutoMovieVector3 = rotateVector(rotation, pivot);
  return of(
    { x: pivot.x - turned.x, y: pivot.y - turned.y, z: pivot.z - turned.z },
    rotation,
  );
}

/** A leaf's origin at rest and its frame as it stands, in the whole model. */
interface IMoved {
  readonly origin: IAutoMovieVector3;
  readonly frame: IAutoMovieTransform;
}

const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
