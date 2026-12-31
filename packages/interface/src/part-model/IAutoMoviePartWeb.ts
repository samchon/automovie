import type { IAutoMovieModelDeclaration } from "../model/declaration/IAutoMovieModelDeclaration";
import type { IAutoMovieModelElement } from "../model/declaration/IAutoMovieModelElement";
import type { IAutoMoviePartRef } from "./IAutoMoviePartRef";

/**
 * Drawn surface that spans parts which move against each other: the cloth of an umbrella over
 * its ribs, a bellows over its frames, a tent over its poles, the panels of a folding screen.
 *
 * It is stretched between lines of places, each fast to the part whose port it names, so it
 * follows every joint between them. Two neighbouring lines are joined by straight strips, from
 * each place to the one of the same number. It is drawn on both sides and has no mass, no
 * solid and no strain. What must hang or fold by its own weight is a leaf that `yields`.
 */
export interface IAutoMoviePartWeb {
  /**
   * The lines in order over the surface, all with the same number of places. Two lines may
   * share a place, such as the tip where all gores of a canopy meet.
   *
   * @minItems 2
   */
  readonly lines: readonly (readonly IAutoMoviePartWeb.IPlace[])[];

  /** The last line is joined to the first one too. Absent, both stay open. */
  readonly closed?: true;

  /**
   * The light passes smoothly over the places along a line, as over a bent rib. Absent, the
   * surface has an edge there. It always has one at a line.
   */
  readonly smooth?: true;

  /** Material that gives the colour and roughness where they are absent here. */
  readonly material?: string;

  /** Flat sRGB swatch, as that of a leaf's element. */
  readonly color?: IAutoMovieModelElement["color"];

  /**
   * Opacity; opaque when absent.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly opacity?: IAutoMovieModelElement["opacity"];

  /**
   * Microfacet roughness, as that of a leaf's element.
   *
   * @minimum 0
   * @maximum 1
   */
  readonly roughness?: IAutoMovieModelElement["roughness"];

  /** Draw choice conditions gating whether this web applies. */
  readonly when?: IAutoMovieModelDeclaration.IOccurrence["when"];
}

export namespace IAutoMoviePartWeb {
  /**
   * A closed web drawn around the outer surfaces of coaxial sectors at rest.
   * Each meridian follows its sector as it moves. Join neighbouring meridians
   * in angular order, including the last to the first.
   */
  export interface ICover extends Omit<IAutoMoviePartWeb, "lines" | "closed"> {
    /**
     * Local use keys of solid ellipsoid, dome or tube sectors. A repeated use
     * contributes all its copies. The meridians run from low to high through
     * the latitude boundaries or stations, with equal point counts.
     *
     * @minItems 1
     */
    readonly parts: readonly string[];

    /**
     * Number of meridians per sector, centred in equal divisions of its arc.
     * Absent, use the sector's longitude or segment count.
     *
     * @type uint32
     * @minimum 1
     */
    readonly meridians?: number;
  }

  /** One place that the surface is fast to. */
  export interface IPlace {
    /** Port of a direct child. */
    readonly at: IAutoMoviePartRef;

    /** How far from the port it lies, metres along the port's own axes. Absent, at the port. */
    readonly offset?: readonly [number, number, number];
  }
}
