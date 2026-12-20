import {
  AutoMovieGeometryMath,
  AutoMovieGeometryPlantingGrowthOperations,
} from "@automovie/geometry";
import type {
  IAutoMoviePlantingDomain,
  IAutoMovieVector3,
} from "@automovie/interface";

import { SALT_DIRECTION } from "../planting-salts/SALT_DIRECTION";
import type { IChildAxisFrame } from "./IChildAxisFrame";

import { unitOr } from "./unitOr";

const seededValue = AutoMovieGeometryMath.seededValue;
const perpendicularFrame = AutoMovieGeometryPlantingGrowthOperations.perpendicularFrame;

/** The world axis one child grows along. */
export function childAxis(
  domain: IAutoMoviePlantingDomain,
  parent: IAutoMovieVector3,
  local: IAutoMovieVector3,
  key: number,
): IAutoMovieVector3 {
  const frame: IChildAxisFrame = perpendicularFrame(parent);
  const directed: IAutoMovieVector3 = unitOr(
    {
      x: frame.u.x * local.x + parent.x * local.y + frame.v.x * local.z,
      y: frame.u.y * local.x + parent.y * local.y + frame.v.y * local.z,
      z: frame.u.z * local.x + parent.z * local.y + frame.v.z * local.z,
    },
    parent,
  );
  const bias: number = domain.structure.gravitropism;
  const weight: number = bias < 0 ? -bias : bias;
  const pull: number = bias > 0 ? -1 : 1;
  const bent: IAutoMovieVector3 = unitOr(
    {
      x: directed.x * (1 - weight),
      y: directed.y * (1 - weight) + pull * weight,
      z: directed.z * (1 - weight),
    },
    parent,
  );
  const spread: number = domain.structure.directionJitter;
  return unitOr(
    {
      x:
        bent.x +
        spread *
          (2 *
            seededValue(
              domain.seed,
              key,
              SALT_DIRECTION,
              0,
            ) -
            1),
      y:
        bent.y +
        spread *
          (2 *
            seededValue(
              domain.seed,
              key,
              SALT_DIRECTION,
              1,
            ) -
            1),
      z:
        bent.z +
        spread *
          (2 *
            seededValue(
              domain.seed,
              key,
              SALT_DIRECTION,
              2,
            ) -
            1),
    },
    bent,
  );
}
