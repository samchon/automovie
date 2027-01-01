import type { AutoMovieArchetypeGarmentSeam } from "./AutoMovieArchetypeGarmentSeam";
import { joinPorts } from "../../internal/primitives/garment-seam/joinPorts";

/** Shared declarations for seam join composition. */
export namespace AutoMovieArchetypeSeamJoin {
  /** Join matching ports, reversing the second port's span order and directions. */
  export function join(params: AutoMovieArchetypeGarmentSeam.IJoin): AutoMovieArchetypeGarmentSeam.IPart {
    return joinPorts(params);
  }
}
