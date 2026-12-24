import type { IAutoMovieColor } from "../color/IAutoMovieColor";
import type { IAutoMovieVector3 } from "../geometry/primitive/IAutoMovieVector3";
import type { IAutoMovieHeightRule } from "../geometry/surface/IAutoMovieHeightRule";
import type { AutoMovieAcousticMaterial } from "../material/AutoMovieAcousticMaterial";
import type { AutoMovieModelMaterial } from "../model/declaration/AutoMovieModelMaterial";

/**
 * One standable surface patch of a space: the semantic ground the engine
 * queries where it previously assumed a single scalar plane.
 *
 * One outer XZ ring with optional holes defines the footprint, and one height
 * rule defines support over it. A patch may supply its own opaque
 * surface color when it defines the visible ground. A patch without color
 * supplies semantic support and structural guides, so a separately authored
 * model can own the visible floor.
 *
 * The {@link height} rule is the same one a production world's terrain carries.
 * A ramp between two points is `AutoMovieGeometrySpace.slopeBetween`.
 *
 * **The ground over a footprint is single-valued, and that is a stated limit
 * rather than an omission.** An overhanging balcony soffit, a vertical face,
 * and a ramp that spirals over its own lower flight all have two heights at one
 * plan position, and no {@link height} rule can say two. Author each level as a
 * patch of its own. A ground query that states the height from which it asks is
 * answered by the topmost patch at or below it, and one that states none by the
 * topmost patch of all.
 */
export interface IAutoMovieSurface {
  /** Stable id; `IAutoMovieSpace.walkable` cites surfaces by this. */
  id: string;

  /**
   * What the author calls the patch, such as a floor, a ramp or a deck. It
   * changes no height: a query may select patches by it, and nothing else reads
   * it.
   */
  kind: string;

  /**
   * Outer footprint ring on the ground plan, at least three non-collinear
   * points. Only `x` and `z` are used: the vertical extent comes from the
   * height statement, so `y` here is ignored (write `0`).
   *
   * The ring is a simple polygon and **may be concave**: an L-shaped floor
   * plate keeps its notch, because the ground query classifies against the ring
   * itself rather than against its convex hull. What it may not do is cross
   * itself, because a self-crossing ring has no inside for a foot to be on, and
   * `validateSpace` refuses one.
   *
   * A curved edge has no spelling here. Author it as chords and read it as
   * exactly those chords: the footprint is never resampled, so what the ground
   * query answers is what was written rather than a curve somebody assumed.
   *
   * @minItems 3
   */
  polygon: IAutoMovieVector3[];

  /**
   * Voids cut in the footprint: the atrium opening through a floor plate, a
   * stairwell, a light well.
   *
   * This is what lets a slab with an atrium void be **one** support patch. Cut
   * as a ring of separate patches instead, the void's edge becomes a seam
   * between records that can be edited apart, and a foot planted on the seam
   * asks two patches which ground it is on.
   *
   * Each hole is its own simple ring of at least three points, lying strictly
   * inside {@link polygon} and disjoint from every other hole; `validateSpace`
   * refuses anything else. A plan point strictly inside a hole is **off** the
   * surface, exactly as a point outside the outer ring is, while a point on a
   * hole's own rim is still on the slab: the rings bound a closed region.
   *
   * The rings say where the surface is, never how high it is. What stands under
   * a hole is whatever other patch is authored there, or nothing.
   */
  holes?: IAutoMovieVector3[][];

  /**
   * The general ground rule: a `constant` level, a `plane` slope, a
   * `heightfield` lattice the surface interpolates bilinearly, or `graded`
   * ground cut and filled around beds.
   *
   * Constant and plane rules cover level and tilted ground; a heightfield
   * describes sampled relief, and a graded rule a terrain by what shapes it.
   * World terrain and scene support share this evaluator, with the same
   * interpolation and finite-derived-arithmetic limits.
   */
  height: IAutoMovieHeightRule;

  /**
   * Optional opaque linear RGB for the tessellated patch in beauty frames.
   *
   * Alpha is null or one. Omission preserves the guide-only support mesh.
   */
  color?: IAutoMovieColor;

  /**
   * The class this patch sounds as when a foot or a body strikes it: a parquet
   * floor is `"wood"`, a paved yard `"stone"`. Omitted, the class of its
   * `material` counts, and without one the patch is not heard, with a warning.
   */
  acoustic?: AutoMovieAcousticMaterial;

  /** Physical finish, independent of the sound class. Unknown when omitted. */
  material?: AutoMovieModelMaterial;

  /**
   * Greatest weight the patch bears in all, newtons. A finding tells what lies on it with
   * a larger one. Unknown when omitted, and then nothing is told.
   *
   * @exclusiveMinimum 0
   */
  load?: number;

  /**
   * Greatest weight the patch bears on each square metre, newtons, such as thin ice or a
   * floor of boards. Unknown when omitted.
   *
   * @exclusiveMinimum 0
   */
  pressure?: number;

  /**
   * Inclusive shot-local second at which this patch becomes eligible for a
   * scoped performer crossing. A generated doorway sets this from its open leaf
   * clearance. Omission leaves a scoped patch eligible throughout. Timeless
   * height and rendering queries continue to read the geometry.
   */
  availableStart?: number;
}
