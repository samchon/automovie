import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieVector3,
} from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";
import type { CarDimension } from "./CarDimension";

/**
 * A place of the car in the axes of a side panel's outline, which reads an
 * anchor's X and Y: the car turned a quarter about its upright, so that X runs
 * along it. The place is measured from the model's origin by an offset, a lean
 * about the car's `+X`, a reach and a line to a plane, the fields a car's
 * stations use.
 */
export function viewCarAnchor(
  anchor: Bind<IAutoMovieModelAnchor>,
): Bind<IAutoMovieModelAnchor> {
  const { cast, offset, turn, reach } = anchor;
  return {
    part: null,
    ...(cast && {
      cast: {
        from: viewCarAnchor(cast.from),
        ...(cast.toward && {
          toward:
            "to" in cast.toward
              ? { to: viewCarAnchor(cast.toward.to) }
              : quarter(cast.toward),
        }),
        ...(typeof cast.stop === "object" &&
          "plane" in cast.stop && {
            stop: { ...cast.stop, plane: viewCarAnchor(cast.stop.plane) },
          }),
      },
    }),
    ...(offset && { offset: quarter(offset) }),
    ...(turn && { turn: { z: scaled(-1, turn.x ?? 0) } }),
    ...(reach && { reach: quarter(reach) }),
  };
}

type Bind<T> = IAutoMovieModelDeclaration.IBind<T, CarDimension>;

/** A vector turned the same quarter: along the car onto X, across it onto `-Z`. */
function quarter({
  x = 0,
  y = 0,
  z = 0,
}: Bind<Partial<IAutoMovieVector3>>): Bind<IAutoMovieVector3> {
  return { x: z, y, z: scaled(-1, x) };
}
