import { AutoMovieHumanBodySurfacePhases } from "../AutoMovieHumanBodySurfacePhases";
import { AutoMovieHumanBodySurfaceRead } from "../AutoMovieHumanBodySurfaceRead";

export namespace AutoMovieHumanBodySurfaceContactData {
  export const { chain, endHeight, ringVertices } = AutoMovieHumanBodySurfaceRead;

  export const { arcVertices, ownPhases } = AutoMovieHumanBodySurfacePhases;
}
