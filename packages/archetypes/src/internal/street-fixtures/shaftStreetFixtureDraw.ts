import { AutoMovieCoreVector3 } from "@automovie/core";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { IFixtureDrawContactWriter } from "../mounted-fixtures/IFixtureDrawContactWriter";

/**
 * Place a round bar contact on the centreline of its vertical shaft.
 *
 * @param builder The street builder with the shaft geometry.
 * @param low The lower end of the shaft from the ground, metres.
 * @param high The upper end of the shaft from the ground, metres.
 * @param diameter The exposed shaft diameter, metres.
 */
export function shaftStreetFixtureDraw(
  builder: IFixtureDrawContactWriter<"post">,
  low: number,
  high: number,
  diameter: number,
): void {
  builder.affordance({
    id: "post",
    kind: "bar",
    symmetry: "round",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieCoreVector3.create(0, (low + high) / 2, 0),
      AutoMovieCoreVector3.create(0, 0, 1),
      AutoMovieCoreVector3.create(0, 1, 0),
    ),
    extent: null,
    grip: "power",
    aperture: diameter,
    length: high - low,
  });
}
