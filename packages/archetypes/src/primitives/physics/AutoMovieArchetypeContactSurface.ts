import type { AutoMovieArchetypeContact } from "./AutoMovieArchetypeContact";
import { declareContactOf } from "../../internal/primitives/contact/declareContactOf";

/** Shared declarations for contact surface composition. */
export namespace AutoMovieArchetypeContactSurface {
  /**
   * State a site from its frame and geometry.
   *
   * Lengths are in metres. A seat starts at its front edge and reaches toward -Z.
   * An opening starts at the middle of its sill, with +Y up and +Z the way through.
   * Without `depth` its surface is a span along +X; with it, a rectangle of width by depth.
   */
  export function of(input: AutoMovieArchetypeContact.IInput): AutoMovieArchetypeContact.Site {
    return declareContactOf(input);
  }
}
