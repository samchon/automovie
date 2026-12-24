import { AutoMovieGeometryPhysicalInertiaTensor } from "@automovie/geometry";
import type {
  IAutoMoviePhysicalSegment,
  IAutoMovieRigLink,
  IAutoMovieRigMass,
} from "@automovie/interface";

import type { IHumanFigure } from "./IHumanFigure";

/**
 * Make a link of each rigid part, with its inertia in the axes of the link.
 *
 * The solids of a rig share one namespace, so each takes the id of its link before its
 * own.
 */
export function figureLinks(
  { solids, segments }: Pick<IHumanFigure, "solids" | "segments">,
): readonly IAutoMovieRigLink[] {
  const weighed: ReadonlyMap<string, IAutoMoviePhysicalSegment> = new Map(
    (segments ?? []).map((segment) => [segment.bone, segment]),
  );
  return solids.map(({ carrier, shapes }): IAutoMovieRigLink => {
    const segment: IAutoMoviePhysicalSegment | undefined = weighed.get(
      carrier.bone,
    );
    return {
      id: carrier.bone,
      mass: segment === undefined ? null : massOf(segment),
      solids: shapes.map((shape) => ({
        ...shape,
        id: `${carrier.bone}/${shape.id}`,
      })),
    };
  });
}

function massOf(segment: IAutoMoviePhysicalSegment): IAutoMovieRigMass {
  const [x, y, z] = AutoMovieGeometryPhysicalInertiaTensor.prepareCompute([segment])(
    [segment],
    segment.centerOfMass,
  ) as [
    [number, number, number],
    [number, number, number],
    [number, number, number],
  ];
  return {
    mass: segment.mass,
    centre: segment.centerOfMass,
    moments: { x: x[0], y: y[1], z: z[2] },
    products: { x: y[2], y: z[0], z: x[1] },
  };
}
