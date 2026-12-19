import type {
  IAutoMovieAffordance,
  IAutoMovieEnvironmentStation,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { orientBox } from "../../mesh-separation/orientBox";
import { ANGULAR } from "../../model-compiler/shapes/ANGULAR";
import { preparePoint } from "../../rigid-transforms/rigidTransform/preparePoint";
import { compose } from "../../rigid-transforms/transform/compose";
import { of } from "../../rigid-transforms/transform/of";
import { RAD2DEG } from "../../rotation/quaternion/RAD2DEG";
import { identity } from "../../rotation/quaternion/identity";
import { rotateVector } from "../../rotation/quaternion/rotateVector";
import { ENVIRONMENT_TOUCH } from "../ENVIRONMENT_TOUCH";
import type { IEnvironmentFinding } from "../IEnvironmentFinding";
import type { IRidePlatform } from "./IRidePlatform";

/**
 * Lay a station's platform beside the threshold of the car held there.
 *
 * Follows `createTrackedRide` of automovie `aae68a6b2c`
 * (`track-construction/createTrackedRide.ts`), whose platform began at the outer
 * edge of the boarding site. Its size and its gap are stated here.
 *
 * @param station The station, its numbers admitted.
 * @param path Where the ride states it.
 * @param held The car's frame there, in the ride's.
 * @param boarding The site that riders board over.
 * @param report Takes the findings.
 */
export function planRidePlatform(
  station: IAutoMovieEnvironmentStation,
  path: string,
  held: IAutoMovieTransform,
  boarding: IAutoMovieAffordance,
  report: (finding: IEnvironmentFinding) => void,
): IRidePlatform | null {
  const { width, thickness } = station;
  // The platform reaches along the whole threshold, so it is never shorter than
  // the boarding site. The archetypes' ride declaration raised it so before.
  const length: number = Math.max(station.length, boarding.depth!);
  const site: IAutoMovieVector3[] = corners(
    boarding.width!,
    boarding.depth!,
  ).map(placeIn(boarding.frame));
  const side: number = Math.sign(boarding.frame.translation.x);
  const edge: number =
    Math.max(...site.map(({ x }): number => side * x)) + (station.gap ?? 0);
  const frame: IAutoMovieTransform = compose(
    held,
    of(
      {
        x: side * (edge + width / 2),
        y: boarding.frame.translation.y,
        z: boarding.frame.translation.z,
      },
      identity(),
    ),
  );
  const threshold: IAutoMovieTransform = compose(held, boarding.frame);
  const lateral: IAutoMovieVector3 = rotateVector(threshold.rotation, {
    x: 1,
    y: 0,
    z: 0,
  });
  const forward: IAutoMovieVector3 = rotateVector(threshold.rotation, {
    x: 0,
    y: 0,
    z: 1,
  });
  const carSide: IAutoMovieVector3 = rotateVector(held.rotation, {
    x: 1,
    y: 0,
    z: 0,
  });
  const alignment: number =
    lateral.x * carSide.x + lateral.y * carSide.y + lateral.z * carSide.z;
  const crossY: number = lateral.z * forward.x - lateral.x * forward.z;
  let accepted: boolean = true;
  // The sine between the two unit sides.
  const askew: number = Math.hypot(
    lateral.y * carSide.z - lateral.z * carSide.y,
    lateral.z * carSide.x - lateral.x * carSide.z,
    lateral.x * carSide.y - lateral.y * carSide.x,
  );
  if (askew > ANGULAR || crossY >= 0) {
    accepted = false;
    report({
      kind: "parameter",
      axis: path,
      value: alignment,
      reason: `the car's boarding site "${boarding.id}" must be level, upward and side-aligned with the car`,
      fix: "turn the site so that its +Y is the car's and its +X lies along the car's side",
    });
  }
  // `bakeMotionPath` spreads the turn that a climbing loop makes about its own
  // tangent over its length, as Godot's `Curve3D::_bake` does, so a track may
  // lean where its author states no tilt.
  const lean: number =
    Math.asin(
      Math.max(
        -1,
        Math.min(1, rotateVector(held.rotation, { x: 1, y: 0, z: 0 }).y),
      ),
    ) * RAD2DEG;
  for (const [what, rise, fix] of [
    [
      "the track under it",
      climb(corners(width, length).map(placeIn(frame))),
      `stop where the path is level, and change its tilt there by ${-lean} degrees`,
    ],
    [
      `the car's boarding site "${boarding.id}"`,
      climb(site),
      "turn the site so that its +Y is the car's",
    ],
  ] as const) {
    if (rise <= ENVIRONMENT_TOUCH) continue;
    accepted = false;
    report({
      kind: "parameter",
      axis: path,
      value: rise,
      reason: `a platform is level, and ${what} rises by ${rise} m across it`,
      fix,
    });
  }
  return accepted
    ? {
        station: length === station.length ? station : { ...station, length },
        frame,
        threshold,
        box: orientBox(
          {
            min: { x: -width / 2, y: -thickness, z: -length / 2 },
            max: { x: width / 2, y: 0, z: length / 2 },
          },
          frame.translation,
          frame.rotation,
        ),
      }
    : null;
}

/** The corners of a level area about its middle. */
function corners(width: number, depth: number): IAutoMovieVector3[] {
  return [
    { x: -width / 2, y: 0, z: -depth / 2 },
    { x: width / 2, y: 0, z: -depth / 2 },
    { x: width / 2, y: 0, z: depth / 2 },
    { x: -width / 2, y: 0, z: depth / 2 },
  ];
}

function placeIn({
  translation,
  rotation,
}: IAutoMovieTransform): (local: IAutoMovieVector3) => IAutoMovieVector3 {
  return preparePoint({ position: translation, rotation });
}

function climb(points: readonly IAutoMovieVector3[]): number {
  const heights: number[] = points.map(({ y }): number => y);
  return Math.max(...heights) - Math.min(...heights);
}
