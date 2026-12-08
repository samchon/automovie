import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanHandPalm,
} from "@automovie/interface";

import type { IHumanHandPalmPhysicalPlane } from "./IHumanHandPalmPhysicalPlane";
import { humanHandPalmWorld } from "./humanHandPalmWorld";

/**
 * Read each exact observed plane in the contour loft's common numerical
 * chart.
 */
export function humanHandPalmContourCoordinates(
  rows: readonly IAutoMovieHumanHandPalm.IFixedSection[],
  worldCollar: boolean,
): IAutoMovieHumanHandPalm.IContourCoordinates {
  const planes: IHumanHandPalmPhysicalPlane[] = rows.map(physicalPlane);
  const stations: number[] = [0];
  for (let i: number = 1; i < planes.length; ++i)
    stations.push(
      stations[i - 1]! +
        Math.hypot(...AutoMovieEngineSolidVector.sub(planes[i]!.origin, planes[i - 1]!.origin)),
    );
  return {
    stations,
    worldCollar,
    into(i: number, point: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
      const p: IHumanHandPalmPhysicalPlane = planes[i]!;
      const relative: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.sub(point, p.origin);
      if (Math.abs(AutoMovieEngineSolidVector.dot(relative, p.normal)) > 1e-6)
        throw new Error(
          `original contour leaves its plane at row ${rows[i]!.station}`,
        );
      return [
        AutoMovieEngineSolidVector.dot(relative, p.u),
        stations[i]!,
        AutoMovieEngineSolidVector.dot(relative, p.v),
      ];
    },
    out([x, y, z]: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
      const i: number = stations.findIndex(
        (s: number): boolean => Math.abs(s - y) <= 1e-6,
      );
      if (i < 0)
        throw new Error(
          "ordinary strip produced a vertex away from its original section planes",
        );
      const p: IHumanHandPalmPhysicalPlane = planes[i]!;
      return AutoMovieEngineSolidVector.add(p.origin, AutoMovieEngineSolidVector.add(AutoMovieEngineSolidVector.scale(p.u, x), AutoMovieEngineSolidVector.scale(p.v, z)));
    },
  };
}

/**
 * The recorded chart after converting its handedness to capture world.
 */
function physicalPlane(
  row: IAutoMovieHumanHandPalm.IFixedSection,
): IHumanHandPalmPhysicalPlane {
  const u: AutoMovieVector3Tuple = humanHandPalmWorld(row.u);
  const v: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.scale(
    humanHandPalmWorld(row.v),
    -1,
  );
  return {
    origin: humanHandPalmWorld(row.originMm),
    u,
    v,
    normal: AutoMovieEngineSolidVector.cross(v, u),
  };
}
