import type { AutoMovieAcousticMaterial } from "../../material/AutoMovieAcousticMaterial";
import type { IAutoMovieModelFriction } from "./IAutoMovieModelFriction";

/**
 * What a body or a surface is made of, by its measured properties.
 *
 * An absent property is unknown. What needs it takes the statement of its user, or
 * goes on without it and says so. The form is that of a physical
 * material which bodies bind, as OpenUSD's `UsdPhysics` has one.
 *
 * @example
 *   {
 *     id: "cork",
 *     density: { value: 200, source: "supplier's data sheet" },
 *     friction: [{ against: "glass", static: 0.6, kinetic: 0.5, source: "own pull test, dry" }],
 *     acoustic: "wood",
 *   }
 */
export interface IAutoMovieModelSubstance {
  /**
   * Identifier that a friction pair names. It is none of the common materials of
   * {@link AutoMovieModelMaterial}, and one identifier means one material in a
   * production.
   */
  readonly id: string;

  /** Density, which weighs a model that states no mass of its own. */
  readonly density?: IAutoMovieModelSubstance.IDensity;

  /**
   * Measured friction against other materials, each once. A pair stated by
   * either of its two materials counts for both. The one against itself also stands
   * for a pair that nobody measured, as the mean of both materials.
   */
  readonly friction?: readonly IAutoMovieModelFriction[];

  /**
   * What it sounds as when struck. A substance states its stiffness, density and
   * damping.
   */
  readonly acoustic?: AutoMovieAcousticMaterial;

  /** How rough it sounds when something slides over it. Absent, sliding makes no sound. */
  readonly scraping?: IAutoMovieModelSubstance.IScraping;

  /** Its look, for a part or a finish that states none. */
  readonly appearance?: IAutoMovieModelSubstance.IAppearance;
}
export namespace IAutoMovieModelSubstance {
  /** A measured density. */
  export interface IDensity {
    /**
     * Kilograms per cubic metre.
     *
     * @exclusiveMinimum 0
     */
    readonly value: number;

    /** The publication and the conditions it measured. */
    readonly source: string;
  }

  /** A measured sound of sliding, as `IAutoMovieRigMaterial.scraping` takes it. */
  export interface IScraping {
    /**
     * Power of the frequency to which the power spectrum of the sound is
     * proportional, fitted to the recording of a scrape. -2 is dull and smooth, 0 is
     * white noise.
     *
     * @maximum 0
     */
    readonly power: number;

    /** The publication or the recording, and its conditions. */
    readonly source: string;
  }

  /** How a bare surface of the material looks. */
  export interface IAppearance {
    /**
     * Flat sRGB swatch.
     *
     * @pattern ^#[0-9A-Fa-f]{6}$
     */
    readonly color?: string;

    /**
     * Metallic factor.
     *
     * @minimum 0
     * @maximum 1
     */
    readonly metallic?: number;

    /**
     * Microfacet roughness.
     *
     * @minimum 0
     * @maximum 1
     */
    readonly roughness?: number;

    /** Where the values come from. */
    readonly source: string;
  }
}
