import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

/**
 * A grip centered on a round handle, with its +X toward the thumb side.
 */
export function gripPaddleBlade<Id extends string, Dimension extends string>(
  builder: AutoMovieArchetypeBuilder<Id, Dimension>,
  id: Id,
  at: IAutoMovieVector3,
  toward: IAutoMovieVector3,
  diameter: number,
  length: number,
  up: IAutoMovieVector3 = AutoMovieEngineVector3.create(0, 1, 0),
): void {
  builder.affordance({
    id,
    kind: "handle",
    symmetry: "round",
    frame: AutoMovieArchetypeFrame.facing(at, up, toward),
    extent: null,
    grip: "power",
    aperture: diameter,
    length,
  });
}
