import type {
  AutoMovieAcousticMaterial,
  IAutoMovieCompiledEnvironment,
  IAutoMovieEnvironmentRide,
  IAutoMovieModel,
  IAutoMovieMotionSpatialPath,
  IAutoMovieSpace,
  IAutoMovieSurface,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { MODEL_ACOUSTIC } from "../../model-compiler/properties/MODEL_ACOUSTIC";
import { preparePoint } from "../../rigid-transforms/rigidTransform/preparePoint";
import { compose } from "../../rigid-transforms/transform/compose";
import { rotateVector } from "../../rotation/quaternion/rotateVector";
import type { IEnvironmentFinding } from "../IEnvironmentFinding";
import type { IEnvironmentForm } from "../IEnvironmentForm";
import { placeEnvironmentSpace } from "../placeEnvironmentSpace";
import type { IRideCar } from "./IRideCar";
import type { IRidePlatform } from "./IRidePlatform";

/**
 * Write a drafted ride in the world.
 *
 * The rails stand at the ride's own node, and each car and platform at the node
 * of its anchor.
 */
export function publishRide(
  name: string,
  content: IAutoMovieEnvironmentRide,
  parts: {
    rails: IAutoMovieModel;
    cars: readonly IRideCar[];
    platforms: readonly IRidePlatform[];
    /** The model of each platform. */
    solids: readonly IAutoMovieModel[];
  },
  frame: IAutoMovieTransform,
  report: (finding: IEnvironmentFinding) => void,
): IEnvironmentForm | null {
  const { rails, cars, platforms, solids } = parts;
  const space: IAutoMovieSpace | null | undefined =
    platforms.length === 0
      ? undefined
      : placeEnvironmentSpace(name, standOn(platforms), frame, report);
  if (space === null) return null;
  return {
    placements: [
      { node: name, model: rails, frame },
      ...platforms.map(({ station, frame: local }, i) => ({
        node: `${name}/${station.id}`,
        model: solids[i]!,
        frame: compose(frame, local),
      })),
      ...cars.map(({ source, model, rest }) => ({
        node: `${name}/${source.id}`,
        model,
        frame: compose(frame, rest),
        prop: { articulation: null },
      })),
    ],
    ...(space === undefined ? {} : { spaces: [space] }),
    track: layTrack(content, frame),
  };
}

/** The platforms' faces in the ride's frame. */
function standOn(platforms: readonly IRidePlatform[]): IAutoMovieSpace {
  return {
    id: "stations",
    surfaces: platforms.map(({ station, frame }): IAutoMovieSurface => {
      const { id, width, length, finish } = station;
      const acoustic: AutoMovieAcousticMaterial | null =
        finish.material === undefined ? null : MODEL_ACOUSTIC[finish.material];
      return {
        id,
        kind: "platform",
        polygon: [
          { x: -width / 2, y: 0, z: -length / 2 },
          { x: width / 2, y: 0, z: -length / 2 },
          { x: width / 2, y: 0, z: length / 2 },
          { x: -width / 2, y: 0, z: length / 2 },
        ].map(
          preparePoint({
            position: frame.translation,
            rotation: frame.rotation,
          }),
        ),
        height: { kind: "constant", value: frame.translation.y },
        ...(acoustic === null ? {} : { acoustic }),
      };
    }),
    walkable: platforms.map(({ station }): string => station.id),
  };
}

/** The path in the world, with the places on it that motions read. */
function layTrack(
  { path, cars, stations }: IAutoMovieEnvironmentRide,
  frame: IAutoMovieTransform,
): IAutoMovieCompiledEnvironment.ITrack {
  const place: (point: IAutoMovieVector3) => IAutoMovieVector3 = preparePoint({
    position: frame.translation,
    rotation: frame.rotation,
  });
  const world: IAutoMovieMotionSpatialPath = {
    ...path,
    points: path.points.map(place),
    // Without a stated one the frame leans toward the ride's own +Y.
    up: rotateVector(frame.rotation, path.up ?? { x: 0, y: 1, z: 0 }),
  };
  return {
    path: world,
    rest: Object.fromEntries(cars.map(({ id, rest }) => [id, rest])),
    stops: Object.fromEntries((stations ?? []).map(({ id, at }) => [id, at])),
  };
}
