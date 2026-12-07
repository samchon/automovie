import { IAutoMovieVector3, type IAutoMovieSunDirection } from "@automovie/interface";
import { add } from "../vectors/vector3/add";
import { cross } from "../vectors/vector3/cross";
import { dot } from "../vectors/vector3/dot";
import { length } from "../vectors/vector3/length";
import { normalize } from "../vectors/vector3/normalize";
import { scale } from "../vectors/vector3/scale";
import { subtract } from "../vectors/vector3/subtract";
import { PARALLEL } from "./PARALLEL";

export function sunDirection(
  props: IAutoMovieSunDirection.IProps,
): IAutoMovieVector3 {
  const up: IAutoMovieVector3 = normalize(
    props.context.ground.up,
  );
  const north: IAutoMovieVector3 = props.context.north;
  const horizontal: IAutoMovieVector3 = subtract(
    north,
    scale(up, dot(north, up)),
  );
  if (
    length(horizontal) <=
    PARALLEL * length(north)
  )
    throw new Error(
      "autoMovieSunDirection: context.north is parallel to context.ground.up, so it names no heading on the ground plane.",
    );

  const heading: IAutoMovieVector3 =
    normalize(horizontal);
  const east: IAutoMovieVector3 = cross(heading, up);
  const azimuth: number = (props.position.azimuth * Math.PI) / 180;
  const elevation: number = (props.position.elevation * Math.PI) / 180;
  const level: number = Math.cos(elevation);
  return add(
    add(
      scale(heading, level * Math.cos(azimuth)),
      scale(east, level * Math.sin(azimuth)),
    ),
    scale(up, Math.sin(elevation)),
  );
}
