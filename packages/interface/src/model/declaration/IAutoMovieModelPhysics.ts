import type { AutoMovieAcousticMaterial } from "../../material/AutoMovieAcousticMaterial";
import type { IAutoMovieBodyContact } from "../IAutoMovieBodyContact";
import type { IAutoMovieBodyDrag } from "../IAutoMovieBodyDrag";
import type { AutoMovieModelMaterial } from "./AutoMovieModelMaterial";
import type { IAutoMovieModelAnchor } from "./IAutoMovieModelAnchor";
import type { IAutoMovieModelMassRate } from "./IAutoMovieModelMassRate";

/** A model's total mass, material and measured contact data. */
export interface IAutoMovieModelPhysics {
  /**
   * Total mass of the declared parts and lines, kilograms, without nested
   * assemblies. At most one of `mass`, `massPer`, `density` and the `mass` of
   * repeats is stated. Without any, the density of `material` weighs every solid
   * part that states no mass, alone or in a group of `shares`. When the material
   * states no density, every solid part states its own. The total is their sum,
   * reported as the `mass` dimension.
   *
   * @minimum 0
   */
  mass?: number;

  /**
   * How many equal things `mass` was measured of together, as a pair of shoes or
   * the two handles of one rope: this model weighs its share, reported as the
   * `mass` dimension unless the family has one of its own.
   *
   * @type uint32
   * @minimum 1
   * @default 1
   */
  pieces?: number;

  /**
   * Total mass measured per metre or per square metre of one part, in place of
   * `mass`, and reported as the `mass` dimension: a beam of 12 kg a metre is `{
   * metre: 12, part: "beam", along: "z" }`.
   */
  massPer?:
    | IAutoMovieModelPhysics.IMassPerMetre
    | IAutoMovieModelPhysics.IMassPerSquareMetre;

  /**
   * Absolute density of the material, kilograms per cubic metre, in place of a
   * stated `mass`: the mass is the sum over the parts and lines of volume times
   * their relative density times this one, and is reported as the `mass`
   * dimension. Parts may then state no `share`.
   *
   * Follows `Shape.mass` of build123d's `topology/shape_core.py`.
   *
   * @exclusiveMinimum 0
   */
  density?: number;

  /**
   * A measured point of balance, which divides the mass between two groups of
   * parts; each part's own weight divides it when absent.
   */
  balance?: IAutoMovieModelPhysics.IBalance;

  /** Measured masses, or shares of the total, that several parts take together. */
  shares?: readonly IAutoMovieModelPhysics.IShare[];

  /** The material the model is made of. */
  material: AutoMovieModelMaterial;

  /**
   * What it sounds as when struck, such as for a `composite`. Absent, its
   * material gives the sound.
   */
  acoustic?: AutoMovieAcousticMaterial;

  /** The material it rests on its support with; absent, its friction is unknown. */
  rests?: AutoMovieModelMaterial;

  /** Support material. When omitted, no ground pair is established. */
  ground?: AutoMovieModelMaterial;

  /**
   * Normal restitution as a coefficient or a vertical rebound observation.
   * Omit when unknown.
   *
   * @minimum 0
   * @maximum 1
   */
  restitution?: number | IAutoMovieModelPhysics.IRebound;

  /** Air drag in flight; none when absent. */
  drag?: IAutoMovieModelPhysics.IDrag;

  /** How it ends a flight against what it strikes. */
  outcome?: IAutoMovieBodyContact;
}
export namespace IAutoMovieModelPhysics {
  /**
   * Drop and rebound distances from the same contact height.
   *
   * For vertical free flight under the same gravity, the normal coefficient
   * is the square root of rise divided by drop. A rise above the drop is an error and
   * counts as one of the whole drop.
   */
  export interface IRebound {
    readonly type: "rebound";

    /**
     * Distance fallen from rest in metres.
     *
     * @exclusiveMinimum 0
     */
    readonly drop: number;

    /**
     * Distance to the rebound apex in metres.
     *
     * @minimum 0
     */
    readonly rise: number;
  }

  /** A measured reference area or a circular section of the declared diameter. */
  export interface IDrag extends Omit<IAutoMovieBodyDrag, "area"> {
    readonly area: number | IAutoMovieModelPhysics.ICircle;
  }

  export interface ICircle {
    readonly type: "circle";
    /**
     * Cross-section diameter in metres.
     *
     * @exclusiveMinimum 0
     */
    readonly diameter: number;
  }

  /** The whole model's mass from the length of one part. */
  export interface IMassPerMetre extends IAutoMovieModelMassRate.IMetre {
    /** The part whose length counts. */
    part: string;
  }

  /** The whole model's mass from the area of one part. */
  export interface IMassPerSquareMetre extends IAutoMovieModelMassRate.ISquareMetre {
    /** The part whose area counts. */
    part: string;
  }

  /**
   * A measured mass or share for several parts, as a trunk and its hindquarters
   * weighed as one. It divides over them by volume times relative density and
   * counts beside the parts' own `mass` or `share`.
   */
  export interface IShare {
    /**
     * Ids of the parts and lines that take it. Each stands in one group and
     * states no `mass` or `share` of its own.
     *
     * @minItems 1
     */
    parts: readonly string[];

    /**
     * Their mass together, kilograms. State this or `share`.
     *
     * @minimum 0
     */
    mass?: number;

    /**
     * Their share of the total mass together.
     *
     * @minimum 0
     */
    share?: number;
  }

  /**
   * A measured plane the centre of mass lies in.
   *
   * The parts named in `against` form one group and all others the second.
   * Within a group the mass divides by `share`, or by volume times density, so
   * one group may state shares though the other does not. The law of the lever
   * fixes the split between the two. A plane that does not lie between the two
   * groups' centres cannot balance them, and the statement is left out with a
   * finding.
   */
  export interface IBalance {
    /**
     * The point of balance, whose plane stands square to the anchor's `+Y`, or
     * the weight the model bears on a support while it hangs on a level axis.
     */
    at: IAutoMovieModelAnchor | IAutoMovieModelPhysics.IBearing;

    /**
     * Ids of the parts and lines of one group.
     *
     * @minItems 1
     */
    against: readonly string[];
  }

  /**
   * A weight measured on a support while the model hangs on a level axis, as a
   * gun's breech on a scale with its trunnions borne. The model stands as it is
   * declared, `+Y` up. The support's moment about the axis equals the whole
   * weight's, which gives the upright plane the centre of mass lies in.
   */
  export interface IBearing {
    /** A point on the level axis it hangs on. */
    about: IAutoMovieModelAnchor;

    /** Where the support bears it, level with or square to the axis. */
    support: IAutoMovieModelAnchor;

    /**
     * What the support bears, kilograms.
     *
     * @minimum 0
     */
    bears: number;
  }
}
