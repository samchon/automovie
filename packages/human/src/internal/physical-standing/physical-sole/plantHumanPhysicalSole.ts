import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanPhysicalSoleVertex } from "./IHumanPhysicalSoleVertex";
import { findLowestHumanPhysicalSoleVertex } from "./findLowestHumanPhysicalSoleVertex";

/**
 * The foot turned in the direction of the given axis (the ankle's flexion
 * axis) about its forefoot's bearing point until the lowest heel and
 * forefoot hull points share a height, then set down so they lie on the
 * floor. The bearing point keeps its horizontal place.
 */
export function plantHumanPhysicalSole(
  pose: IAutoMovieRigidTransform,
  own: readonly IHumanPhysicalSoleVertex[],
  floor: number,
  axis: IAutoMovieVector3,
): IAutoMovieRigidTransform | undefined {
  const heel: IHumanPhysicalSoleVertex[] = own.filter(
    (point) => point.region === "heel",
  );
  const forefoot: IHumanPhysicalSoleVertex[] = own.filter(
    (point) => point.region === "forefoot",
  );
  function at(
    placed: IAutoMovieRigidTransform,
    points: readonly IHumanPhysicalSoleVertex[],
  ): number {
    return Math.min(
      ...points.map((point: IHumanPhysicalSoleVertex): number => point.world(placed).y),
    );
  }
  const pivot: IAutoMovieVector3 =
    findLowestHumanPhysicalSoleVertex(own, { [own[0]!.bone]: pose }, "forefoot")!.world(
      pose,
    );
  const turnBy = AutoMovieGeometryQuaternion.prepareAxisAngle(axis);
  function turned(degrees: number): IAutoMovieRigidTransform {
    const turn: IAutoMovieQuaternion = turnBy(degrees);
    return {
      position: AutoMovieGeometryVector3.add(
        pivot,
        AutoMovieGeometryQuaternion.rotateVector(
          turn,
          AutoMovieGeometryVector3.subtract(pose.position, pivot),
        ),
      ),
      rotation: AutoMovieGeometryQuaternion.multiply(turn, pose.rotation),
    };
  }
  function gap(degrees: number): number {
    const placed: IAutoMovieRigidTransform = turned(degrees);
    return at(placed, heel) - at(placed, forefoot);
  }

  // The heel's height over the forefoot changes sign within the searched
  // turn for a foot whose two regions both lie under the ankle.
  const start: number = gap(0);
  const end: number | undefined = [-PLANT_RANGE, PLANT_RANGE].find(
    (degrees: number): boolean =>
      Math.sign(gap(degrees)) !== Math.sign(start),
  );
  if (end === undefined) return start === 0 ? pose : undefined;
  let near: number = 0;
  let far: number = end;
  while (Math.abs(far - near) > PLANT_RESOLUTION) {
    const middle: number = (near + far) / 2;
    if (Math.sign(gap(middle)) === Math.sign(start)) near = middle;
    else far = middle;
  }
  const placed: IAutoMovieRigidTransform = turned(far);
  const lift: number =
    floor - Math.min(at(placed, heel), at(placed, forefoot));
  return {
    position: { ...placed.position, y: placed.position.y + lift },
    rotation: placed.rotation,
  };
}

/**
 * The widest foot turn searched when planting the hull soles, degrees.
 */
const PLANT_RANGE: number = 45;

/**
 * The planting turn's resolution, degrees.
 */
const PLANT_RESOLUTION: number = 1e-9;
