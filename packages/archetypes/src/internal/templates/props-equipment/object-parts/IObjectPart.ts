import type {
  IAutoMovieCountedGroup,
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartLeaf,
  IAutoMoviePartRef,
  IAutoMoviePartSurface,
  IAutoMoviePartUse,
} from "@automovie/interface";

import type { IStandingBodies } from "../part-templates/IStandingBodies";
import type { IStatedCount } from "../part-templates/IStatedCount";
import type { MATTER_DENSITIES } from "./MATTER_DENSITIES";

/**
 * One object stated in its own coordinates at rest: metres, `+Y` up, `+Z` to the front.
 *
 * A moving group inherits its carrier's coordinates at rest. A fixed frame gives the
 * pieces, joints and contacts on it their own local coordinates.
 */
export interface IObjectPart {
  /** Total kilograms, or a share of the enclosing assembly's mass. Absent, pieces weigh by matter. */
  readonly kg?: IObjectPart.Measure | "allocated";

  /** The solids and drawn pieces. */
  readonly pieces: Readonly<Record<string, IObjectPart.IPiece>>;

  /** Pieces that enclose a cavity, mounted together before the fittings. */
  readonly panels?: readonly string[];

  /** Local frames fixed to the object or to a carrier, by name. */
  readonly fixed?: Readonly<Record<string, IObjectPart.IPlaced>>;

  /** What moves on it, by joint name. */
  readonly moves?: Readonly<Record<string, IObjectPart.IMove>>;

  /** Parts that its author supplies. */
  readonly components?: Readonly<Record<string, IObjectPart.IComponent>>;

  /** Where a hand, a support or another object meets it. */
  readonly sites?: Readonly<Record<string, IObjectPart.ISite>>;

  /** Ports beside `base`, which is the origin. */
  readonly ports?: Readonly<Record<string, IObjectPart.IPort>>;

  /** Lines between ports of pieces or moving frames, drawn again at every pose. */
  readonly lines?: IAutoMoviePartAssembly["lines"];

  /** Bends declared over the named pieces and their attachments. */
  readonly bends?: IAutoMoviePartAssembly["bends"];

  /** Round surfaces that can roll, such as the tread of a wheel. */
  readonly bands?: Readonly<Record<string, IObjectPart.IBand>>;

  /** Couplings and channels over the names of `moves`. Each channel is a control too. */
  readonly rig?: IAutoMoviePartAssembly["rig"];

  /** What its channels show. */
  readonly outputs?: IAutoMoviePartAssembly["outputs"];

  /** Named groups whose indexed pieces, frames and exports the compiler expands together. */
  readonly groups?: readonly IObjectPart.IGroup[];

  /** Whole input counts that the compiler checks independently of repeated groups. */
  readonly counts?: Readonly<Record<string, IStatedCount>>;
}
export namespace IObjectPart {
  /** One template in the scope of a compiler-owned ordinal. */
  export interface IGroup extends IAutoMovieCountedGroup<IGroupBody> {
    /** The compiler checks the count only when the group is enabled. */
    readonly enabled?: IAutoMoviePartAssembly.IGroup["enabled"];
  }

  export interface IGroupBody extends Pick<IObjectPart,
    "fixed" | "moves" | "components" | "sites" | "ports" | "outputs" | "rig" | "groups"
  >, Pick<IAutoMoviePartAssembly.IGroupBody,
    | "childHoles" | "childOutlines" | "childLoftOutlines" | "childDrawings" | "childFormPorts"
    | "webs" | "covers" | "coverParts" | "webLines" | "lines" | "bends" | "copies" | "symmetries"
  > {
    readonly pieces?: IObjectPart["pieces"];
  }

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

    /**
     * Frame of a yielding piece's hold and its own base port, kept apart from the
     * geometry placement so the hold can coincide with a declared site's frame.
     */
    readonly holdTurn?: Turn;

    /** Turns about successive local axes, including turns to a plane. */
    readonly turns?: IStandingBodies.ITurns["turns"];

    /** Local +Y and optionally +X in the object's frame, in place of a turn. */
    readonly facing?: { readonly out: Point; readonly along?: Point };

    /** The name of the move or fixed frame that carries it. Absent, it stands still. */
    readonly on?: string;
  }

  /** One solid. */
  export interface IPiece extends IPlaced {
    /** Dimensions used by this solid, bound to the enclosing object's sizes. */
    readonly sizing?: Pick<IAutoMoviePartUse, "draw" | "bindings" | "enabled">;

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
    readonly kgPerM3?: Measure | { readonly absolute: number };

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
    /** A port on another piece that carries this mount in its own frame. */
    readonly from?: IAutoMoviePartRef;
    /** Local anchors on the piece, beside its base and pins. */
    readonly ports?: IAutoMoviePartLeaf["ports"];

    /** How it gives way under load; rigid when absent. */
    readonly yields?: IAutoMoviePartLeaf["yields"];
    /**
     * Further points at which a limp piece is fast to what carries it, by name: the point
     * `own` of its own axes lies `at` this place on the stated carrier or the piece's carrier.
     */
    readonly pins?: Readonly<Record<string, {
      readonly own: Point;
      readonly at: Point;
      readonly on?: string;
    }>>;
    /** The shapes that a control takes it through. The object shows that control. */
    readonly form?: IAutoMoviePartLeaf["form"];
    /**
     * Places on the piece in its own axes, which go along with its form and where it gives
     * way. The object shows them by their names.
     */
    readonly sites?: Readonly<Record<string, Omit<ISite, "on"> & {
      readonly project?: IAutoMoviePartLeaf.IPort["project"];
    }>>;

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

    /** A moving point that ends the travel on the given plane of the carrier. */
    readonly stop?: {
      readonly point: Point;
      readonly plane: Omit<IPlaced, "on">;
      /** Follow this descendant through its coupled joints until the point touches the plane. */
      readonly coupledOn?: string;
    };

    /** Public control name when it differs from the joint name. */
    readonly control?: string;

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
