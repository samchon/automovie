import { AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

/**
 * A hinge on a door's vertical edge whose positive travel swings the door out
 * toward `+Z`.
 *
 * @param at A point of the hinge line, metres.
 * @param side `+1` for a hinge on the `+X` edge, the door reaching toward
 *   `-X`; `-1` for the mirror.
 * @returns The hinge frame, `+Y` along the line and `+X` toward the door.
 */
export function sideHingeApplianceConstruction(at: IAutoMovieVector3, side: 1 | -1): IAutoMovieTransform {
  return AutoMovieArchetypeFrame.facing(
    at,
    AutoMovieEngineVector3.create(0, side, 0),
    AutoMovieEngineVector3.create(-side, 0, 0),
  );
}
