import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartLeaf,
  IAutoMoviePartSurface,
  IAutoMoviePartUse,
} from "@automovie/interface";

import type { IStatedCount } from "../part-templates/IStatedCount";
import type { MATTER_DENSITIES } from "./MATTER_DENSITIES";

/**
 * One object stated in its own coordinates at rest: metres, `+Y` up, `+Z` to the front.
 *
 * Every piece, moving group, supplied component and site takes its place in these
 * coordinates, also on a part that moves.
 */
export interface IObjectPart {
  /** Total kilograms, or a share of the enclosing assembly's mass. Absent, pieces weigh by matter. */
  readonly kg?: IObjectPart.Measure | "allocated";

  /** The solids and drawn pieces. */
  readonly pieces: Readonly<Record<string, IObjectPart.IPiece>>;

  /** Pieces that enclose a cavity, mounted together before the fittings. */
  readonly panels?: readonly string[];

  /** What moves on it, by the name of its joint and its control. */
  readonly moves?: Readonly<Record<string, IObjectPart.IMove>>;

  /** Parts that its author supplies. */
  readonly components?: Readonly<Record<string, IObjectPart.IComponent>>;

  /** Where a hand, a support or another object meets it. */
  readonly sites?: Readonly<Record<string, IObjectPart.ISite>>;

  /** Ports beside `base`, which is the origin. */
  readonly ports?: Readonly<Record<string, IObjectPart.IPort>>;

  /** Round surfaces that can roll, such as the tread of a wheel. */
  readonly bands?: Readonly<Record<string, IObjectPart.IBand>>;

  /** Couplings and channels over the names of `moves`. Each channel is a control too. */
  readonly rig?: IAutoMoviePartAssembly["rig"];

  /** What its channels show. */
  readonly outputs?: IAutoMoviePartAssembly["outputs"];

  /**
   * The authored counts by the names of their inputs, for the compiler to check. Whoever
   * declares the object builds what `builtCount` leaves of each.
   */
  readonly counts?: Readonly<Record<string, IStatedCount>>;
}
export namespace IObjectPart {
  /** A number or an expression over the enclosing draw. */
  export type Measure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** A place, metres. */
  export type Point = readonly [Measure, Measure, Measure];

  /** A unit quaternion `[x, y, z, w]`. */
  export type Turn = readonly [Measure, Measure, Measure, Measure];

  /** What a piece is made of, which gives its contact material and its density. */
  export type Matter = keyof typeof MATTER_DENSITIES;

  /** Where a thing stands and what carries it. */
  export interface IPlaced {
    /** The place of its own origin; the object's origin when absent. */
    readonly at?: Point;

    /** The way its own axes lie; those of the object when absent. */
    readonly turn?: Turn;

    /** The name of the move that carries it. Absent, it stands still. */
    readonly on?: string;
  }

  /** One solid. */
  export interface IPiece extends IPlaced {
    /** Dimensions used by this solid, bound to the enclosing object's sizes. */
    readonly sizing?: Pick<IAutoMoviePartUse, "draw" | "bindings">;

    readonly shape: IAutoMovieModelDeclaration.IBind<
      IAutoMoviePartLeaf.Shape,
      string
    >;
    readonly matter: Matter;

    /**
     * Its density where its solid stands for something lighter than its matter, such as a
     * mesh, a weave or a ribbed wall. Defaults to that of its matter. An absolute
     * density fixes the piece's own mass even when the assembly states a total.
     */
    readonly kgPerM3?: number | { readonly absolute: number };

    /** One repeated piece of stock that supplies mass within the contact envelope. */
    readonly stock?: IAutoMovieModelDeclaration.IBind<
      NonNullable<IAutoMoviePartLeaf.IDensityWeight["stock"]>,
      string
    >;

    /** Its own measured mass, kilograms. */
    readonly kg?: Measure;

    /** Shows the piece without mass and contact. */
    readonly drawn?: true;

    /** Its form at high detail, in its own axes. */
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
    /** The point of its own axes that comes to its place; their origin when absent. */
    readonly mount?: Point;
    /** How it gives way under load; rigid when absent. */
    readonly yields?: IAutoMoviePartLeaf["yields"];
    /**
     * Further points at which a limp piece is fast to what carries it, by name: the point
     * `own` of its own axes lies `at` this place of the object.
     */
    readonly pins?: Readonly<Record<string, { readonly own: Point; readonly at: Point }>>;
    /** The shapes that a control takes it through. The object shows that control. */
    readonly form?: IAutoMoviePartLeaf["form"];
    /**
     * Places on the piece in its own axes, which go along with its form and where it gives
     * way. The object shows them by their names.
     */
    readonly sites?: Readonly<Record<string, Omit<ISite, "on">>>;

    /** Its color as `#rrggbb`; that of its matter when absent. */
    readonly color?: string;

    /** Its roughness from 0 to 1; that of its matter when absent. */
    readonly roughness?: number;

    /** Its opacity from 0 to 1; opaque when absent. */
    readonly opacity?: number;
  }

  /** A group that turns about or slides along the `+Y` of its frame. */
  export interface IMove extends IPlaced {
    readonly type: IAutoMoviePartAxis["type"];
    readonly range: IAutoMoviePartAxis["range"];

    /** The coordinate at which everything on it has its stated place; 0 when absent. */
    readonly home?: IAutoMoviePartAxis["home"];
    readonly drive?: IAutoMoviePartAxis["drive"];
  }

  /** A supplied part whose port `base` comes to its place. */
  export interface IComponent extends IPlaced {
    readonly part: IAutoMoviePart | IAutoMoviePartUse;

    /** Its sites that the object shows, by their public name. */
    readonly sites?: Readonly<Record<string, string>>;

    /** Its controls that the object shows, by their public name. */
    readonly controls?: Readonly<Record<string, string>>;

    /** Its ports that the object shows, by their public name. */
    readonly ports?: Readonly<Record<string, string>>;

    /** Its rolling surfaces that the object shows, by their public name. */
    readonly bands?: Readonly<Record<string, string>>;
  }

  /** A place of contact or passage, `+Y` out of the object. */
  export interface ISite
    extends
      IPlaced,
      Omit<
        IAutoMovieModelDeclaration.IBind<IAutoMoviePartSurface, string>,
        "frame" | "material"
      > {
    /** What is touched there. Absent, the site is a passage or a free place. */
    readonly matter?: Matter;
  }

  /** A place where another part is mounted, `+Y` out of the object. */
  export type IPort = IPlaced;

  /** A round surface about the axis of the hinge that turns it. */
  export interface IBand {
    /** The name of that hinge among `moves`. */
    readonly on: string;

    /** Rolling radius, metres. */
    readonly radius: Measure;

    /** Its two ends along `+Y` of the hinge from the hinge's origin, metres, the lower one first. */
    readonly interval: readonly [Measure, Measure];

    /** What touches the ground there. */
    readonly matter: Matter;
  }
}
