import type { IAutoMoviePartAxis } from "@automovie/interface";

import type { IStandingBodies } from "./IStandingBodies";

/**
 * Bones that hang on one another, each stated in its own coordinates.
 *
 * Metres and degrees. The compiler places a bone through the ones that carry it, so a
 * declaration never works out where a far bone stands in the model.
 */
export interface IBoneTree
  extends Pick<IStandingBodies, "exports" | "totalKg" | "rig"> {
  /** The bone in the coordinates of the model, with the `base` port at its origin. */
  readonly base: string;

  /** Every bone by name, each after the one that carries it. */
  readonly bones: Readonly<Record<string, IBoneTree.IBone>>;
}

export namespace IBoneTree {
  /** One bone. Its origin is where it turns on the bone that carries it. */
  export interface IBone extends IStandingBodies.IBody, IStandingBodies.IPlace {
    /** The bone that carries it, in whose coordinates `at` and `turn` stand; none on the base. */
    readonly parent?: string;

    /**
     * How it moves on that bone, from the axis nearest to that bone to the one nearest to
     * itself; fast when absent. Each is a public control of its name.
     */
    readonly axes?: Readonly<Record<string, IAxis>>;

    /** Whole parts fixed on it, by name. */
    readonly mounts?: Readonly<Record<string, Omit<IStandingBodies.IMount, "body">>>;
  }

  /** One axis through the origin of a bone. */
  export interface IAxis extends Pick<IAutoMoviePartAxis, "range" | "home" | "drive"> {
    /** `hinge` when absent. */
    readonly type?: IAutoMoviePartAxis["type"];

    /** Turn of the bone's axes at rest that brings `+Y` onto the axis. */
    readonly turn: IStandingBodies.Turn;
  }
}
