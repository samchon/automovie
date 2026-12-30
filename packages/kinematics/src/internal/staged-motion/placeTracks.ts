import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryLooseSiteOperations,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryRigidTransform,
  AutoMovieGeometryRotationVectorOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieStagedLoose,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";
import { quaternionAt } from "../frame-reading/quaternionAt";
import { vectorAt } from "../frame-reading/vectorAt";
import type { ILooseTrack } from "./ILooseTrack";
import type { IPlayedMoment } from "./IPlayedMoment";
import { holdsAt } from "./holdsAt";
import { locateLooseStep } from "./locateLooseStep";
import { writeLoosePiece } from "./writeLoosePiece";

/** Place every frame on a loose part that has a place at a moment. */
export function placeTracks(
  tracks: readonly ILooseTrack[],
  { second, side: facing, bodies }: IPlayedMoment,
): readonly AutoMovieKinematicsFrameReading.ILoose[] {
  return tracks.flatMap(
    (
      { body, frames, blocks, sites, slide },
    ): readonly AutoMovieKinematicsFrameReading.ILoose[] => {
      const placedBody = bodies.get(body);
      const side = placedBody?.entered ? "right" : facing;
      const links = placedBody?.links;
      const at: number = blocks.findIndex(({ block }) =>
        holdsAt(block.interval, second, side),
      );
      const moving = at >= 0 ? slide?.(at, second, side) : null;
      const site = slide ? moving?.site : sites[at];
      if (!links || !site) return [];
      const { frames: turned, velocities } = links;
      const rates: Float64Array = velocities!;
      const [places, speeds] = [
        new Float64Array(3 * site.points.length),
        new Float64Array(3 * site.points.length),
      ];
      const { block } = blocks[at]!;
      readPoints(
        block,
        site.points,
        locateLooseStep(block, second, side),
        second,
        places,
        speeds,
      );
      if (block.link >= 0)
        carryPoints(turned, rates, block.link, places, speeds);
      // A changing material coordinate adds the rate of the weights times the
      // points' places to the weighted sum of their own velocities.
      if (moving)
        for (let axis = 0; axis < 3; ++axis) {
          let extra = 0;
          for (let i = 0; i < moving.rates.length; ++i)
            extra += moving.rates[i]! * places[3 * i + axis]!;
          for (let i = axis; i < speeds.length; i += 3) speeds[i] = speeds[i]! + extra;
        }
      const placed = AutoMovieGeometryLooseSiteOperations.placeLooseSite(
        site,
        places,
        speeds,
        { rotation: quaternionAt(turned, 3), angular: vectorAt(rates, 3) },
      );
      if (!placed) return [];
      return frames.map((frame) => {
        const arm: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
          placed.at.rotation,
          frame.transform.position,
        );
        const { linear, angular } = placed.velocity;
        const swung: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
          AutoMovieGeometryVector3.cross(angular, arm),
          AutoMovieGeometryQuaternion.DEG2RAD,
        );
        return {
          frame,
          at: AutoMovieGeometryRigidTransform.prepareCompose(placed.at)(
            frame.transform,
          ),
          velocity: {
            linear: AutoMovieGeometryVector3.add(linear, swung),
            angular,
          },
        };
      });
    },
  );
}

/** Write the places and speeds of some points of a block in its own axes. */
function readPoints(
  block: IAutoMovieStagedLoose,
  points: Int32Array,
  step: number,
  second: number,
  places: Float64Array,
  speeds: Float64Array,
): void {
  const seconds: number = second - (block.interval.start + step * block.step);
  const pieces: Float64Array = new Float64Array(12);
  for (const [index, point] of points.entries()) {
    writeLoosePiece(block, step, point, pieces);
    for (let axis: number = 0; axis < 3; ++axis) {
      places[3 * index +
        axis] =
        AutoMovieGeometryCubicPieceOperations.cubicValue(pieces, 4 * axis, seconds);
      speeds[3 * index +
        axis] =
        AutoMovieGeometryCubicPieceOperations.cubicRate(pieces, 4 * axis, seconds);
    }
  }
}

/** Turn points from the axes of a link into the world, and add to their speeds what the link does. */
function carryPoints(
  frames: Float64Array,
  velocities: Float64Array,
  link: number,
  places: Float64Array,
  speeds: Float64Array,
): void {
  const { turnVector } = AutoMovieGeometryRotationVectorOperations;
  const spin: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
    vectorAt(velocities, 6 * link + 3),
    AutoMovieGeometryQuaternion.DEG2RAD,
  );
  for (let first: number = 0; first < places.length; first += 3) {
    turnVector(
      frames,
      7 * link + 3,
      places[first]!,
      places[first + 1]!,
      places[first + 2]!,
      places,
      first,
    );
    turnVector(
      frames,
      7 * link + 3,
      speeds[first]!,
      speeds[first + 1]!,
      speeds[first + 2]!,
      speeds,
      first,
    );
    const carried: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(
      spin,
      vectorAt(places, first),
    );
    [carried.x, carried.y, carried.z].forEach((one, axis) => {
      places[first + axis] = places[first + axis]! + frames[7 * link + axis]!;
      speeds[first + axis] = speeds[first + axis]! + velocities[6 * link + axis]! + one;
    });
  }
}
