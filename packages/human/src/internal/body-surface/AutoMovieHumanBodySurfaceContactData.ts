import { AutoMovieHumanBodySurfacePhases } from "../../generation/AutoMovieHumanBodySurfacePhases";
import { AutoMovieHumanBodySurfaceRead } from "../../generation/AutoMovieHumanBodySurfaceRead";

export namespace AutoMovieHumanBodySurfaceContactData {
  export const { chain, endHeight, ringVertices } = AutoMovieHumanBodySurfaceRead;

  export const { arcVertices, ownPhases } = AutoMovieHumanBodySurfacePhases;
}
