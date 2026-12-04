import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeSword } from "../../weapons/AutoMovieArchetypeSword";
import { SWORD_BANDS } from "../../weapons/constants/SWORD_BANDS";
import { SWORD_MODELS } from "../../weapons/constants/SWORD_MODELS";
import { createSwordShapes } from "./createSwordShapes";

/*
 * The recipe values AutoMovieArchetypeSword publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
export namespace SwordRecipe {
  /* The moved constant {@link createSwordShapes.KINDS}. */
  export const KINDS: typeof createSwordShapes.KINDS = createSwordShapes.KINDS;

  /* The moved constant {@link createSwordShapes.NAMES}. */
  export const NAMES: typeof createSwordShapes.NAMES = createSwordShapes.NAMES;

  /* The moved constant {@link createSwordShapes.SHAPES}. */
  export const SHAPES: typeof createSwordShapes.SHAPES = createSwordShapes.SHAPES;

  /* How many boxes a blade is laid as. */
  export const SEGMENTS: number = 6;

  /*
   * A blade's thickness at the guard, metres: an estimate, not read at a
   * source.
   */
  export const THICKNESS: number = 0.005;

  /*
   * A blade's width and thickness at the point as a fraction of those at the
   * guard: an estimate that stands for profile and distal taper, not read at a
   * source.
   */
  export const TAPER: number = 0.4;

  /*
   * A guard's thickness along the blade, metres: an estimate, not read at a
   * source.
   */
  export const GUARD: number = 0.012;

  /*
   * A grip's diameter, metres, which is its `aperture`: an estimate, not read
   * at a source.
   */
  export const GRIP: number = 0.03;

  /* Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<
      AutoMovieArchetypeSword.Dimension,
      AutoMovieArchetypeDrawSession.Unit
    >
  > = {
    bladeLength: "m",
    bladeWidth: "m",
    hiltLength: "m",
    balance: "m",
    mass: "kg",
  };

  /* Each kind's read models whole, the default first. */
  export const MODELS: Readonly<{
    [K in AutoMovieArchetypeSword.Kind]?: Readonly<
      Record<
        AutoMovieArchetypeSword.IKindModels[K],
        Readonly<Partial<Record<AutoMovieArchetypeSword.Dimension, number>>>
      >
    >;
  }> = SWORD_MODELS;

  /* The band of each free dimension a model leaves, by kind. */
  export const BANDS: typeof SWORD_BANDS = SWORD_BANDS;
}
