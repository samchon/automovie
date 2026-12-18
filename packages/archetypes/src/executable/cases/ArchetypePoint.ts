import type { IAutoMovieVector3 } from "@automovie/interface";

/** A point of a finished model at the case's joint values, in its own space. */
export type ArchetypePoint =
  | ArchetypePoint.ISite
  | ArchetypePoint.IBounds
  | ArchetypePoint.IFixed
  | ArchetypePoint.ICentreOfMass;

/** The ways to name a point. */
export namespace ArchetypePoint {
  /** A place on a joint or site. */
  export interface ISite {
    /** The joint's or site's id. */
    site: string;

    /**
     * Share of its extent, 0 to 1, as `AutoMovieArchetype.site` takes it. With
     * neither `u` nor `v` the point is the origin of its frame: the middle of a
     * seat's front edge, the sill of an opening, the centre of a wheel.
     */
    u?: number;

    /** The second share. */
    v?: number;

    /** Shift along the frame's own axes, metres. */
    offset?: Readonly<Partial<IAutoMovieVector3>>;
  }

  /** A point of the box round some parts, square to the model's axes. */
  export interface IBounds {
    /** The parts, or `null` for the whole model. */
    parts: readonly string[] | null;

    /** The side of the box per axis; the centre of an axis left out. */
    align?: Readonly<Partial<Record<"x" | "y" | "z", "min" | "center" | "max">>>;
  }

  /** A point of the model's space. */
  export interface IFixed {
    /** Metres; an axis left out is 0. */
    at: Readonly<Partial<IAutoMovieVector3>>;
  }

  /** The model's centre of mass at rest. */
  export interface ICentreOfMass {
    /** Marks the centre of mass. */
    centreOfMass: true;
  }
}
