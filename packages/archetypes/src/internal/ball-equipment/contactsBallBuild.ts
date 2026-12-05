import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import type { AutoMovieArchetypeBall } from "../../sport/AutoMovieArchetypeBall";

import { BALL_BUILD_TWO_HANDS } from "./BALL_BUILD_TWO_HANDS";

/**
 * Declare a centre grip and upper contact for a shape whose lowest point lies
 * at the ground origin.
 * Parameter builder: The ball or puck builder that receives the contacts.
 * Parameter diameter: The short diameter in metres. It selects the grip pattern.
 * Parameter high: The model's height from the floor in metres. It sets the grip
 * aperture and top coordinate.
 */
export function contactsBallBuild(
  builder: AutoMovieArchetypeBuilder<
    AutoMovieArchetypeBall.Affordance,
    AutoMovieArchetypeBall.Dimension
  >,
  diameter: number,
  high: number,
): void {
  const centre: IAutoMovieVector3 = AutoMovieEngineVector3.create(
    0,
    high / 2,
    0,
  );
  builder.affordance({
    id: "grip",
    kind: "handle",
    symmetry: "round",
    frame: AutoMovieArchetypeFrame.facing(
      centre,
      AutoMovieEngineVector3.create(0, 1, 0),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    grip: diameter > BALL_BUILD_TWO_HANDS ? "two-hand" : "power",
    aperture: high,
  });
  builder.affordance({
    id: "top",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, high, 0),
    ),
    extent: null,
  });
}
