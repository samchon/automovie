import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { AutoMovieArchetypeSword } from "../../weapons/AutoMovieArchetypeSword";
import { SWORD_BANDS } from "../blade-geometry/SWORD_BANDS";
import { SWORD_MODELS } from "../blade-geometry/SWORD_MODELS";
import { CREATE_SWORD_SHAPES_KINDS } from "./CREATE_SWORD_SHAPES_KINDS";
import { CREATE_SWORD_SHAPES_NAMES } from "./CREATE_SWORD_SHAPES_NAMES";
import { CREATE_SWORD_SHAPES_SHAPES } from "./CREATE_SWORD_SHAPES_SHAPES";

/** The moved constant {@link createSwordShapes.KINDS}. */
const KINDS: typeof CREATE_SWORD_SHAPES_KINDS = CREATE_SWORD_SHAPES_KINDS;

/** The moved constant {@link createSwordShapes.NAMES}. */
const NAMES: typeof CREATE_SWORD_SHAPES_NAMES = CREATE_SWORD_SHAPES_NAMES;

/** The moved constant {@link createSwordShapes.SHAPES}. */
const SHAPES: typeof CREATE_SWORD_SHAPES_SHAPES = CREATE_SWORD_SHAPES_SHAPES;

/** How many boxes a blade is laid as. */
const SEGMENTS: number = 6;

/**
 * A blade's thickness at the guard, metres: an estimate, not read at a
 * source.
 */
const THICKNESS: number = 0.005;

/**
 * A blade's width and thickness at the point as a fraction of those at the
 * guard: an estimate that stands for profile and distal taper, not read at a
 * source.
 */
const TAPER: number = 0.4;

/**
 * A guard's thickness along the blade, metres: an estimate, not read at a
 * source.
 */
const GUARD: number = 0.012;

/**
 * A grip's diameter, metres, which is its `aperture`: an estimate, not read
 * at a source.
 */
const GRIP: number = 0.03;

/** Each dimension's unit, which its band and any model's figure for it share. */
const UNITS: Readonly<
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

/** Each kind's read models whole, the default first. */
const MODELS: Readonly<{
  [K in AutoMovieArchetypeSword.Kind]?: Readonly<
    Record<
      AutoMovieArchetypeSword.IKindModels[K],
      Readonly<Partial<Record<AutoMovieArchetypeSword.Dimension, number>>>
    >
  >;
}> = SWORD_MODELS;

/** The band of each free dimension a model leaves, by kind. */
const BANDS: typeof SWORD_BANDS = SWORD_BANDS;

/**
 * The recipe values `AutoMovieArchetypeSword` publishes. Its builders read
 * them here, so no builder imports the owner that imports it.
 */
export const SwordRecipe = {
  KINDS,
  NAMES,
  SHAPES,
  SEGMENTS,
  THICKNESS,
  TAPER,
  GUARD,
  GRIP,
  UNITS,
  MODELS,
  BANDS,
} as const;
