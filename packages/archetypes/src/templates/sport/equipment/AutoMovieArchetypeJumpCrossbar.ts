import type { AutoMovieArchetypeHighJump } from "./AutoMovieArchetypeHighJump";
import type { IAutoMoviePartAssembly } from "@automovie/interface";
import { declareCrossbarPart } from "../../../internal/templates/sport-equipment/declareCrossbarPart";

/** Shared declarations for jump crossbar composition. */
export namespace AutoMovieArchetypeJumpCrossbar {
  /** Declare the shared part without its enclosing assembly. */
  export function part(params?: AutoMovieArchetypeHighJump.IBarParams): IAutoMoviePartAssembly {
    return declareCrossbarPart(params);
  }
}
