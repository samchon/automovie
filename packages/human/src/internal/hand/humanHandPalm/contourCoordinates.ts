import type { AutoMovieVector3Tuple, IAutoMovieHumanHandPalm } from "@automovie/interface";
import { AutoMovieHumanArmCurveSpec } from "../../../generation/AutoMovieHumanArmCurveSpec";

import { world } from "./world";
import { added } from "./added";
import { scaled } from "./scaled";
import { difference } from "./difference";
import type { IPhysicalPlane } from "./IPhysicalPlane";

export function contourCoordinates(
  rows: readonly IAutoMovieHumanHandPalm.IFixedSection[],
  worldCollar: boolean,
): IAutoMovieHumanHandPalm.IContourCoordinates {
  const planes: IPhysicalPlane[] = rows.map(physicalPlane);
  const stations: number[] = [0];
  for (let i: number = 1; i < planes.length; ++i)
    stations.push(
      stations[i - 1]! +
        Math.hypot(...difference(planes[i]!.origin, planes[i - 1]!.origin)),
    );
  return {
    stations,
    worldCollar,
    into(i: number, point: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
      const p: IPhysicalPlane = planes[i]!;
      const relative: AutoMovieVector3Tuple = difference(point, p.origin);
      if (Math.abs(AutoMovieHumanArmCurveSpec.dot(relative, p.normal)) > 1e-6)
        throw new Error(
          `original contour leaves its plane at row ${rows[i]!.station}`,
        );
      return [
        AutoMovieHumanArmCurveSpec.dot(relative, p.u),
        stations[i]!,
        AutoMovieHumanArmCurveSpec.dot(relative, p.v),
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
      const p: IPhysicalPlane = planes[i]!;
      return added(p.origin, added(scaled(p.u, x), scaled(p.v, z)));
    },
  };
}

/*
 * The recorded chart after converting its handedness to capture world.
 */
function physicalPlane(
  row: IAutoMovieHumanHandPalm.IFixedSection,
): IPhysicalPlane {
  const u: AutoMovieVector3Tuple = world(row.u);
  const v: AutoMovieVector3Tuple = scaled(world(row.v), -1);
  return {
    origin: world(row.originMm),
    u,
    v,
    normal: AutoMovieHumanArmCurveSpec.cross(v, u),
  };
}
