import type { IAutoMovieMaterial } from "../material/IAutoMovieMaterial";
import type { IAutoMovieFrameReference } from "./term/IAutoMovieFrameReference";
import type { IAutoMovieStagingInterval } from "./term/IAutoMovieStagingInterval";

/**
 * Matter that lies over the surface of one link and keeps the shape in which it is left, such
 * as foam on a head, plaster on a wall, or snow and soil on the ground.
 *
 * It is a depth over the drawn surface. A solid that passes leaves no more of it than reaches
 * the solid's own surface, and what is laid down adds depth at its place. Nothing flows: matter
 * that is pushed along is stated as laid down again where it comes to lie. It rides its link
 * rigidly, it weighs nothing and nobody is borne by it.
 */
export interface IAutoMovieStagingLayer {
  /** Its id among the layers of the body. */
  readonly id: string;

  /** Id of the link that bears it, or of a site on that link. */
  readonly on: string;

  /**
   * Ids of the parts of the model that bear it, such as the skin of a head without its eyes.
   * Absent, every part that rides the link does.
   */
  readonly parts?: readonly string[];

  /** How it looks. It has no texture coordinates, so images in it are not drawn. */
  readonly material: IAutoMovieMaterial;

  /**
   * Steepest slope at which the matter stays, degrees: about 35 for dry sand or powder snow. A
   * heap is no steeper than that, and at the begin the matter lies only on faces that are no
   * steeper. From 90 on it sticks, so it stays on a wall and under a ceiling.
   *
   * @exclusiveMinimum 0
   * @maximum 180
   */
  readonly repose: number;

  /**
   * Initial depths, added where they overlap. Absent, there is no initial deposit.
   * A continued body retains the depth at the cut when the same layer id, link,
   * set of parts, material, repose and patches are stated again. Those patches
   * apply once, at the first start. Changing them begins a new layer.
   */
  readonly patches?: readonly IAutoMovieStagingLayer.IPatch[];

  /** What is laid down later. Absent, nothing is. */
  readonly lays?: readonly IAutoMovieStagingLayer.ILay[];

  /**
   * Whose solids take it off where they pass. Absent, those of every other body, and none of
   * its own. A hand that spreads foam over the head of its own body is stated here. An empty
   * list says that no solid takes it off.
   */
  readonly by?: readonly IAutoMovieStagingLayer.ITaker[];
}
export namespace IAutoMovieStagingLayer {
  /** Matter that lies there from the begin. */
  export interface IPatch {
    /**
     * Its depth, metres along the normal of the surface.
     *
     * @exclusiveMinimum 0
     */
    readonly depth: number;

    /** The round place that it covers. Absent, the whole surface that bears the layer. */
    readonly within?: IRound;
  }

  /** A round place on the surface. */
  export interface IRound {
    /** Id of a site on the link that bears the layer. The nearest place of the surface is its middle. */
    readonly site: string;

    /**
     * Its radius, metres.
     *
     * @exclusiveMinimum 0
     */
    readonly radius: number;
  }

  /** Matter that a hand, a tool or a fall lays down, evenly over some time. */
  export interface ILay {
    /** When. */
    readonly during: IAutoMovieStagingInterval;

    /**
     * From where: a site or a link of any body, or a frame of the world. It lands on the
     * place of the surface that is nearest to it then, so a moving hand leaves a track.
     */
    readonly at: IAutoMovieFrameReference;

    /**
     * How wide it lands, metres from the middle. A heap that would be steeper than `repose`
     * gets wider.
     *
     * @exclusiveMinimum 0
     */
    readonly radius: number;

    /**
     * How much in all, cubic metres.
     *
     * @exclusiveMinimum 0
     */
    readonly volume: number;

    /**
     * The layer that it was taken from. If no solid takes that one off, it gets thinner
     * everywhere alike by this volume in these seconds, as earth does that slides from a tipped
     * shovel. Otherwise its solids do that, and a picture warns where what they take differs
     * from what is stated as taken.
     */
    readonly of?: IOrigin;
  }

  /** A layer of a body of the staging. */
  export interface IOrigin {
    /** Id of the body. */
    readonly body: string;

    /** Id of its layer. */
    readonly layer: string;
  }

  /** A body whose solids take matter off. */
  export interface ITaker {
    /** Id of the body. */
    readonly body: string;

    /** Ids of its links. Absent, all but the one that bears the layer. */
    readonly links?: readonly string[];
  }
}
