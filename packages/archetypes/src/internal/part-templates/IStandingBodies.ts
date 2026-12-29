import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartSurface,
  IAutoMoviePartUse,
  IAutoMoviePartWeb,
} from "@automovie/interface";

import type { IPartTravel } from "./IPartTravel";
import type { IStatedCount } from "./IStatedCount";

/**
 * Rigid bodies, each stated where it stands at rest in the coordinates of the whole model.
 *
 * Metres and degrees, `+Y` up and `+Z` ahead.
 */
export interface IStandingBodies {
  /** Body that carries the `base` port at the origin. */
  readonly base: string;

  /** Every rigid body, by name. */
  readonly bodies: Readonly<Record<string, IStandingBodies.IBody>>;

  /** Joints between bodies, by the name of what they move; each is a public control. */
  readonly joints?: Readonly<Record<string, IStandingBodies.IJoint>>;

  /** Whole parts fixed on a body, by name. */
  readonly mounts?: Readonly<Record<string, IStandingBodies.IMount>>;

  /** Ports, sites, controls and bands of the mounts that the model makes public. */
  readonly exports?: Pick<
    IAutoMoviePartAssembly,
    "ports" | "sites" | "controls" | "bands"
  >;

  /** Drawn surfaces between bodies that move against each other, by name. */
  readonly webs?: Readonly<Record<string, IStandingBodies.IWeb>>;

  /** Mass of the whole in kilograms, of which each solid with a `share` takes its part. */
  readonly totalKg?: IStandingBodies.Measure;

  /** Symmetries, channels and couplings between the joints. */
  readonly rig?: IAutoMoviePartAssembly["rig"];

  /**
   * The authored counts by the names of their inputs, for the compiler to check. Whoever
   * declares the bodies builds what `builtCount` leaves of each.
   */
  readonly counts?: Readonly<Record<string, IStatedCount>>;
}

export namespace IStandingBodies {
  /** A number, or an expression over the quantities of an enclosing draw. */
  export type Measure = IAutoMovieModelDeclaration.IBind<number, string>;

  /** A point in metres. */
  export type Point = readonly [Measure, Measure, Measure];

  /** A unit quaternion `[x, y, z, w]`. */
  export type Turn = readonly [Measure, Measure, Measure, Measure];

  /** Where something stands. */
  export interface IPlace {
    /** Its origin; the model's own when absent. */
    readonly at?: Point;

    /** Turn of its axes; level with the model's when absent. */
    readonly turn?: Turn;
  }

  /** One rigid body. */
  export interface IBody {
    /** What it is made of, by name. */
    readonly solids?: Readonly<Record<string, Solid>>;

    /** Where another thing joins it, by public name. */
    readonly ports?: Readonly<Record<string, IPort>>;

    /** Where it is used, by public name; each is a public port of the same name too. */
    readonly sites?: Readonly<Record<string, ISite>>;
  }

  /** One primitive of a body. */
  export interface ISolid extends IPlace {
    readonly shape: IAutoMovieModelDeclaration.IBind<
      IAutoMoviePartLeaf.Shape,
      string
    >;

    /** Point of the shape's own frame that comes to `at`; its origin when absent. */
    readonly origin?: Point;

    readonly material?: string;

    /** Its color, `#rrggbb`; that of its material when absent. */
    readonly color?: string;

    /** From 0 for a mirror to 1 for matt cloth; 0.8 when absent. */
    readonly roughness?: number;

    /** Set to zero for a collision solid under a separate drawn surface. */
    readonly opacity?: number;

    /** The wall that alone is there, metres, or `true` for a skin too thin to count. */
    readonly hollow?: true | Measure;

    /** Surface that takes its place in high detail, in the shape's own frame. */
    readonly drawing?: IAutoMoviePartLeaf["drawing"];

    /** How this solid yields under load; rigid when absent. */
    readonly yields?: IAutoMoviePartLeaf["yields"];
  }

  /** A solid that takes a relative share of the whole mass. */
  export interface IShared extends ISolid {
    readonly share: Measure;
  }

  /** A solid with a mass or a density of its own, or one that is drawn only. */
  export interface IWeighed extends ISolid {
    readonly weight: IAutoMovieModelDeclaration.IBind<
      IAutoMoviePartLeaf.Weight,
      string
    >;
  }

  export type Solid = IShared | IWeighed;

  /** A place where another part joins. */
  export interface IPort extends IPlace {
    /** `support` when absent. */
    readonly accepts?: IAutoMoviePartPort["accepts"];
    readonly fit?: IAutoMoviePartPort["fit"];
  }

  /** A place of use, `+Y` out of the thing. */
  export interface ISite extends IPlace {
    readonly surface: IAutoMovieModelDeclaration.IBind<
      IAutoMoviePartSurface["surface"],
      string
    >;
    readonly width?: Measure;
    readonly depth?: Measure;
    readonly height?: Measure;
    readonly material?: string;
    readonly holds?: IAutoMoviePartSurface["holds"];

    /** The options of the draw under which it is there; always when absent. */
    readonly when?: IAutoMoviePartSurface["when"];
  }

  /**
   * A joint between two bodies.
   *
   * `at` and `turn` are its frame at rest, and `+Y` of that frame is its axis. Both bodies
   * take the same frame, so at coordinate zero each stands as it is stated.
   */
  export interface IJoint extends IPlace {
    readonly type: IAutoMoviePartAxis["type"];

    /** The body that carries the other. */
    readonly parent: string;

    /** The body that moves. */
    readonly child: string;

    readonly range: IAutoMoviePartAxis["range"];
    readonly home?: IAutoMoviePartAxis["home"];
    readonly drive?: IAutoMoviePartAxis["drive"];

    /** The choice that decides whether it moves. Absent, it always does. */
    readonly travel?: IPartTravel;
  }

  /** A surface stretched between lines of places, each fast to a body. */
  export interface IWeb extends Omit<IAutoMoviePartWeb, "lines"> {
    /** The lines in order over the surface, all with the same number of places. */
    readonly lines: readonly (readonly {
      /** The body that the place goes along with. */
      readonly on: string;

      /** Where it lies at rest. */
      readonly at: Point;
    }[])[];
  }

  /** A whole part fixed on a body. */
  export interface IMount extends IPlace {
    readonly body: string;
    readonly part: IAutoMoviePart | IAutoMoviePartUse;

    /** Port of the part that comes to the place; `base` when absent. */
    readonly port?: string;

    /** Radial fit of the place, which the port of the part must match. */
    readonly fit?: IAutoMoviePartPort["fit"];
  }
}
