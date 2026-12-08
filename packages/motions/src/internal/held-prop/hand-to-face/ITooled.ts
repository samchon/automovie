import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
} from "@automovie/interface";

import { prepareHandToFaceRegion } from "../../face-gestures/prepareHandToFaceRegion";
import type { IGrasped } from "./IGrasped";

/**
 * A hand with its tool and the distance of the tool to its place.
 */
export interface ITooled extends IGrasped {
  side: AutoMovieHumanSide;
  name: AutoMovieHumanoidRegion | null;
  place: ReturnType<ReturnType<typeof prepareHandToFaceRegion>>;
  distance: number;
}
