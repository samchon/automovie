import type { AutoMovieModelMaterial } from "./AutoMovieModelMaterial";
import type { IAutoMovieModelFriction } from "./IAutoMovieModelFriction";
import type { IAutoMovieModelMassRate } from "./IAutoMovieModelMassRate";
import type { IAutoMovieModelShape } from "./IAutoMovieModelShape";
import type { IAutoMovieModelYield } from "./IAutoMovieModelYield";

/**
 * One declared part: its shape in its own frame, its look and its weight beside
 * the other parts. Connections place it.
 */
export interface IAutoMovieModelElement {
  /**
   * Literal part id, unique in the model.
   *
   * A joint, fragment or mass request names all of its convex cells. Keep cell ordinals separate from the id.
   */
  id: string;

  /** Names for authored features such as path bars, indexed from zero. */
  features?: Readonly<Record<string, number>>;

  /** The part's shape. */
  shape: IAutoMovieModelShape;

  /** Named material id. Omit to declare the surface directly on the part. */
  material?: string;

  /**
   * Draws the shape as one whole surface without mass or collider, for a part
   * another part weighs and collides for. This permits open indexed meshes
   * with parallel UV rows as well as visual extrusions.
   */
  drawn?: true;

  /**
   * Gives the part a place and a size for others to be measured from, and keeps
   * it out of the compiled model: nothing draws, weighs or collides with it, and
   * no joint, site or line may be on it. It states no mass.
   *
   * An `assembly` of this kind fits a model to the one it is used with. A
   * wrench places the wheel whose bolt it turns, mating their sites by a
   * connection, and ends its bar a hand's width off that wheel's tyre.
   *
   * @example
   *   // The wheel sits on the bolt this wrench holds, and is not part of the wrench.
   *   parts: [{ id: "wheel", envelope: true, shape: { type: "assembly", model: wheel } }],
   *   connections: [
   *     { parent: { part: null }, child: { part: "wheel", contact: "bolt" } },
   *   ],
   */
  envelope?: true;

  /**
   * Flat sRGB swatch; its surface material's when absent. When that states none,
   * a part with a `texture` shows the image in its own colours, and any other
   * part is a grey that a warning names.
   *
   * @pattern ^#[0-9A-Fa-f]{6}$
   */
  color?: string;

  /**
   * Opacity; opaque when absent. Zero keeps the part's mass and collider without
   * drawing it.
   *
   * @minimum 0
   * @maximum 1
   */
  opacity?: number;

  /**
   * Microfacet roughness of the surface; its surface material's when absent. When
   * that states none, a warning names the part and the value that it is drawn with.
   *
   * @minimum 0
   * @maximum 1
   */
  roughness?: number;

  /**
   * Density relative to the other parts; 1 when absent. Zero gives a weightless
   * part that still has a collider. `{ as }` gives it the mass per volume of
   * another part, whose weight may be stated as a mass or share: a branch weighs
   * as its trunk's wood does.
   *
   * @minimum 0
   */
  density?: number | IAutoMovieModelElement.ILikeness;

  /**
   * Measured mass of this part, kilograms, in place of `density` and `share`.
   * The other parts divide what it leaves of the total.
   *
   * @minimum 0
   */
  mass?: number;

  /**
   * Mass of this part measured per metre or per square metre of itself, in place
   * of `mass`, `density` and `share`: a flag of 0.12 kg a square metre is `{
   * squareMetre: 0.12, across: "y" }`.
   */
  massPer?: IAutoMovieModelMassRate;

  /**
   * Least density of what the part is made of, kilograms per cubic metre. A
   * finding tells when the declaration leaves the part less mass than this density
   * times its volume: a hickory handle weighs at least 800 kg a cubic metre. It
   * gives the part no mass.
   *
   * @exclusiveMinimum 0
   */
  leastDensity?: number;

  /**
   * Measured share of the total mass, in place of volume times density. A model
   * that states one states it for every part without a `mass` of its own.
   *
   * @minimum 0
   */
  share?: number;

  /**
   * The part is a closed shell whose wall is this many metres thick, measured
   * square to its surface, so its moment of inertia is larger than a solid's. Its
   * mass, its density and its center of mass are those of the wall. The part is one
   * convex solid. Absent, the mass fills the shape.
   *
   * `true` is a wall too thin to count, on a part of any shape: its mass lies evenly on
   * its surface, as a bell's, a drum's or an inflated ball's. It gives a drawn surface a
   * mass too, open or closed, though no collider: a `revolution` for a bucket without a
   * lid. A wall under a tenth of the part's least size is thin, and its moment is then
   * off by about that share. Beside other parts it states its own `mass` or `share`,
   * since such a wall has no volume.
   */
  hollow?: true | number;

  /** What the surface is made of, for a part something touches. */
  surface?: AutoMovieModelMaterial;

  /**
   * Measured friction of this part in its own condition, each material once.
   * Absent, or against a material not listed, the pair is the one that `surface`
   * or the other material states.
   */
  friction?: readonly IAutoMovieModelFriction[];

  /** How the part gives way under load. Rigid when absent. */
  yields?: IAutoMovieModelYield;

  /**
   * An image its faces sample over their texture coordinates, multiplied by
   * `color`, cut away where its alpha falls below a cutoff: a card that draws a
   * cluster of leaves on two triangles. Only an opaque part takes it.
   */
  texture?: IAutoMovieModelElement.ITexture;
}
export namespace IAutoMovieModelElement {
  /** A cut-out image, as glTF 2.0's `MASK` alpha mode samples one. */
  export interface ITexture {
    /** Id of one of the declaration's `images`. */
    image: string;

    /**
     * The alpha below which a face is cut away; 0.5 when absent, glTF's default.
     *
     * @minimum 0
     * @maximum 1
     */
    cutoff?: number;
  }

  /** The same material as another part, weighed by volume. */
  export interface ILikeness {
    /** Id of that part, which states no likeness of its own. */
    as: string;
  }
}
