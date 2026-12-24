import type { IAutoMovieVehicle } from "../../entity/IAutoMovieVehicle";
import type { IAutoMovieVehicleAckermann } from "../../entity/IAutoMovieVehicleAckermann";
import type { IAutoMovieVehicleDifferential } from "../../entity/IAutoMovieVehicleDifferential";
import type { IAutoMovieVehicleHull } from "../../entity/IAutoMovieVehicleHull";
import type { IAutoMovieVehicleOar } from "../../entity/IAutoMovieVehicleOar";
import type { IAutoMovieVehicleTracked } from "../../entity/IAutoMovieVehicleTracked";
import type { IAutoMovieVehicleTwoWheel } from "../../entity/IAutoMovieVehicleTwoWheel";
import type { IAutoMovieModelLaw } from "./IAutoMovieModelLaw";

/**
 * What a family states about its running gear, for the model compiler to read
 * a vehicle sheet from a pose of the model: the sheet's own values, and for
 * each length the compiler measures, where it is measured.
 *
 * @template Id The model's joint and site ids.
 * @template Dimension The family's dimensions.
 * @todo Waits for the engine to roll bodies on contacts and to couple their
 *   joints. Then bodies, joints, contacts and couplings replace this type.
 */
export type IAutoMovieModelVehicle<
  Id extends string = string,
  Dimension extends string = string,
> =
  | IAutoMovieModelVehicle.IAckermann<Id, Dimension>
  | IAutoMovieModelVehicle.IDifferential<Id, Dimension>
  | IAutoMovieModelVehicle.ITwoWheel<Id, Dimension>
  | IAutoMovieVehicleTracked<Id>
  | IAutoMovieModelVehicle.IHull<Id, Dimension>
  | IAutoMovieModelVehicle.ITowed<Id>;

/** The parts of a vehicle command. */
export namespace IAutoMovieModelVehicle {
  /**
   * A value of the sheet: a number, a law over the model's dimensions, or a
   * length between two of its joints and sites in the pose read.
   */
  export type IMeasure<Id extends string, Dimension extends string> =
    | number
    | ILaw<Dimension>
    | IAlong<Id>;

  /** A law over the model's dimensions. */
  export interface ILaw<Dimension extends string> {
    /** The law, each of its dimensions the model's value. */
    law: IAutoMovieModelLaw<Dimension>;
  }

  /**
   * The coordinate of `to` less that of `from` along one model axis, each the
   * frame's origin of a joint or site, or the model's origin when absent.
   */
  export interface IAlong<Id extends string> {
    /** The model axis. */
    along: "x" | "y" | "z";

    /** The joint or site measured from. */
    from?: Id;

    /** The joint or site measured to. */
    to?: Id;
  }

  /** A wheel rolling on a spin, its radius measured. */
  export interface IWheel<
    Id extends string,
    Dimension extends string,
  > extends Omit<IAutoMovieVehicle.IWheel<Id>, "radius"> {
    /** Rolling radius, metres. */
    radius: IMeasure<Id, Dimension>;
  }

  /** An Ackermann-steered vehicle. */
  export interface IAckermann<Id extends string, Dimension extends string>
    extends Omit<
      IAutoMovieVehicleAckermann<Id>,
      "wheelbase" | "track" | "rear" | "ratio" | "lock" | "wheels"
    > {
    /** Distance between the axles, metres. */
    wheelbase: IMeasure<Id, Dimension>;

    /** Distance between the steered wheels' pivots, metres. */
    track: IMeasure<Id, Dimension>;

    /** The root's distance ahead of the rear axle, metres. */
    rear: IMeasure<Id, Dimension>;

    /** Steering ratio of the column to the road wheels. */
    ratio: IMeasure<Id, Dimension>;

    /** The column's lock, degrees. */
    lock: IMeasure<Id, Dimension>;

    /** The road wheels. */
    wheels: IWheel<Id, Dimension>[];
  }

  /** A vehicle steered by the two wheels' difference of speed. */
  export interface IDifferential<
    Id extends string,
    Dimension extends string,
  > extends Omit<IAutoMovieVehicleDifferential<Id>, "rear" | "wheels"> {
    /** The root's distance ahead of the wheels' axle, metres. */
    rear: IMeasure<Id, Dimension>;

    /** The driven wheels. */
    wheels: IWheel<Id, Dimension>[];
  }

  /** A single-track vehicle. */
  export interface ITwoWheel<Id extends string, Dimension extends string>
    extends Omit<
      IAutoMovieVehicleTwoWheel<Id>,
      "wheelbase" | "rear" | "caster" | "wheels"
    > {
    /** Distance between the axles, metres. */
    wheelbase: IMeasure<Id, Dimension>;

    /** The root's distance ahead of the rear axle, metres. */
    rear: IMeasure<Id, Dimension>;

    /** Rake from vertical in degrees, required for a turning fork and optional at rest on a rigid fork. */
    caster?: IMeasure<Id, Dimension>;

    /** The wheels. */
    wheels: IWheel<Id, Dimension>[];
  }

  /** A hull and its rowers. */
  export interface IHull<
    Id extends string,
    Dimension extends string,
  > extends Omit<IAutoMovieVehicleHull<Id>, "samples" | "rowers"> {
    /** The waterline's sample points, each coordinate measured. */
    samples: Record<"x" | "y" | "z", IMeasure<Id, Dimension>>[];

    /**
     * The rowers. A rower is listed only when the model has the sweep of each
     * of its oars.
     */
    rowers?: readonly IRower<Id, Dimension>[];
  }

  /** One rower of a hull. */
  export interface IRower<Id extends string, Dimension extends string> {
    /** The rower's oars. */
    oars: readonly IOar<Id, Dimension>[];

    /** The rower's sliding seat. */
    slide?: Id;
  }

  /**
   * One oar: its joints, and the sites the compiler reads its lock, handle and
   * blade from.
   */
  export interface IOar<
    Id extends string,
    Dimension extends string,
  > extends Pick<IAutoMovieVehicleOar<Id>, "sweep" | "dip" | "feather"> {
    /** The grip's handle site, whose length is the grip's. */
    handle: Id;

    /** The site on the blade's outer edge, whose depth and width are the blade's. */
    tip: Id;

    /** The blade's length along the loom, metres. */
    blade: IMeasure<Id, Dimension>;
  }

  /**
   * A drawn carrier: its coupling and the wheels of a two-wheeler, or, when the
   * model has the steered front's turning joint, a four-wheeler's axles.
   */
  export interface ITowed<Id extends string> {
    /** The sheet's kind. */
    type: "towed";

    /** The coupling site. */
    coupling: Id;

    /** A two-wheeler's left and right spins. */
    wheels: readonly [left: Id, right: Id];

    /** A four-wheeler's axles, read when the model has `steered.turn`. */
    steered: {
      /** The front axle's turning joint, whose travel is the lock. */
      turn: Id;

      /** The pole's pitching joint, listed when the model has it. */
      pitch: Id;

      /** The front left and right spins. */
      front: readonly [left: Id, right: Id];

      /** The rear left and right spins. */
      rear: readonly [left: Id, right: Id];
    };
  }
}
