import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { IFixtureDrawContactWriter } from "../mounted-fixtures/IFixtureDrawContactWriter";

/**
 * Place a round bar contact on the centreline of its vertical shaft.
 * Parameter builder: The street builder with the shaft geometry.
 * Parameter low: The lower end of the shaft from the ground, metres.
 * Parameter high: The upper end of the shaft from the ground, metres.
 * Parameter diameter: The exposed shaft diameter, metres.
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
      AutoMovieEngineVector3.create(0, (low + high) / 2, 0),
      AutoMovieEngineVector3.create(0, 0, 1),
      AutoMovieEngineVector3.create(0, 1, 0),
    ),
    extent: null,
    grip: "power",
    aperture: diameter,
    length: high - low,
  });
}
