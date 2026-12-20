import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieViewAxis,
} from "@automovie/interface";

import type { AutoMovieHumanSkinDatum } from "../../../generation/body/surface/AutoMovieHumanSkinDatum";
import { humanSkinDatumSkin } from "../../body-surface/skin-datum/humanSkinDatumSkin";
import { humanSegmentFrameUnit } from "../../kinematics/segment-frame/humanSegmentFrameUnit";

/**
 * Scale a wall landmark in its own section, preserving its axial component.
 * Reference stations use the original section normal. On a placed straight
 * axis the physical distance must first be inverted to a material station.
 */
export function prepareHumanWallPoint(
  axis: IAutoMovieViewAxis.IAxis,
  scaleAt: (station: number) => AutoMovieVector2Tuple,
  projection:
    | {
        readonly type: "reference";
        readonly origin: AutoMovieVector3Tuple;
        readonly tangent: AutoMovieVector3Tuple;
      }
    | {
        readonly type: "placed";
        /** Physical station of material section zero on this axis, mm. */
        readonly distanceAtZero: number;
        readonly preimage: (distance: number) => number;
      },
): (point: AutoMovieVector3Tuple) => AutoMovieVector3Tuple {
  const origin: AutoMovieVector3Tuple =
    projection.type === "reference" ? projection.origin : axis.at(0).origin;
  const tangent: AutoMovieVector3Tuple =
    projection.type === "reference"
      ? projection.tangent
      : humanSegmentFrameUnit(
          AutoMovieGeometrySolidVector.sub(axis.at(1).origin, origin),
        );
  const wall: AutoMovieHumanSkinDatum.IWall = {
    at: (station: number): AutoMovieHumanSkinDatum.IFrame => axis.at(station),
    ratio: scaleAt,
    station(point: AutoMovieVector3Tuple): number {
      const distance: number = AutoMovieGeometrySolidVector.dot(
        AutoMovieGeometrySolidVector.sub(point, origin),
        tangent,
      );
      // On a placed axis the origin is at M(0). The projection measures
      // M(s) - M(0), whereas the inverse expects the absolute M(s).
      return projection.type === "reference"
        ? distance
        : projection.preimage(distance + projection.distanceAtZero);
    },
  };
  return (point: AutoMovieVector3Tuple): AutoMovieVector3Tuple =>
    humanSkinDatumSkin(point, wall);
}
