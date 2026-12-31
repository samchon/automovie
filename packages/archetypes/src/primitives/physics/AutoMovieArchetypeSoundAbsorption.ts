import type { IAutoMovieSoundAbsorption } from "@automovie/interface";

import { SOUND_ABSORPTION_MATERIALS } from "../../internal/primitives/sound-absorption/SOUND_ABSORPTION_MATERIALS";
import { SOUND_ABSORPTION_SURFACES } from "../../internal/primitives/sound-absorption/SOUND_ABSORPTION_SURFACES";

/** How much sound the surfaces of a room take in, band by band. */
export namespace AutoMovieArchetypeSoundAbsorption {
  /** A surface that was measured, named by how it is built. */
  export type Surface = keyof typeof SOUND_ABSORPTION_SURFACES;

  /**
   * Every measured surface with its share for each octave band from 125 Hz to
   * 4 or 8 kHz.
   */
  export const SURFACES: Readonly<Record<Surface, IAutoMovieSoundAbsorption>> =
    SOUND_ABSORPTION_SURFACES;

  /**
   * The measured surface that stands for each material the compiler knows by name
   * when no more is known of how it is built, or `null` where no source gives one.
   */
  export const MATERIALS: Readonly<Record<string, Surface | null>> =
    SOUND_ABSORPTION_MATERIALS;
}
