import type {
  IAutoMovieModelCoupling,
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartBand,
  IAutoMoviePartDeclaredFrame,
  IAutoMoviePartRef,
  IAutoMoviePartSlot,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { declareWheeledChassis } from "../../internal/templates/wheeled-chassis/declareWheeledChassis";

/** Wheeled chassis with suspended, steered and driven wheels, bays, closures and controls. */
export namespace AutoMovieArchetypeWheeledChassis {
  type Measure = IAutoMovieModelDeclaration.IExpression<string>;

  /** Finite closed travel of a suspension slide or steering hinge. */
  export type Travel = Exclude<IAutoMoviePartAxis["range"], "endless">;

  /** Public names forwarded from a mounted part. */
  export type Names = Partial<
    Record<"ports" | "sites" | "controls" | "bands", Readonly<Record<string, string>>>
  >;

  /** Public maps and mass of the assembled chassis. */
  export type Publish = Pick<
    IAutoMoviePartAssembly,
    "ports" | "controls" | "sites" | "bands" | "totalKg" | "rig"
  >;

  /** A fixed or driven coordinate relation of one moving part. */
  export interface IRatio {
    readonly leader: string;
    readonly ratio: Measure;
    readonly offset?: Measure;
  }

  /** Whole-stroke follow of one moving part from a leader. */
  export interface IStroke {
    readonly leader: string;
    readonly stroke: Measure | true;
  }

  /** One mounted part on a chassis port. */
  export interface ISlot {
    readonly part: IAutoMoviePart | IAutoMoviePartUse;
    readonly demand: IAutoMoviePartSlot.IDemand & { readonly mount: string };
    readonly at: IAutoMoviePartRef;
    readonly joinPort?: string;
    readonly joinName?: string;
    readonly publish?: Names;
  }

  /** A mounted part with one hinge or slide joint. */
  export interface IMoving extends ISlot {
    readonly joint: Omit<IAutoMoviePartAxis, "from" | "to">;
    readonly follows?: IRatio | IStroke;
  }

  /** Vertical suspension slide before the steering and rolling joints. */
  export interface ISuspend {
    readonly range: Travel;
    readonly home?: IAutoMoviePartAxis["home"];
    readonly stops?: IAutoMoviePartAxis["stops"];
    readonly follows?: IRatio | IStroke;
    readonly name?: string;
  }

  /** Steering hinge with the axle frame carrying the wheel rolling axis. */
  export interface ISteer {
    readonly range: Travel;
    readonly home?: IAutoMoviePartAxis["home"];
    readonly stops?: IAutoMoviePartAxis["stops"];
    readonly follows?: IRatio | IStroke;
    readonly name?: string;
    readonly axle: IAutoMovieModelDeclaration.IBind<IAutoMoviePartDeclaredFrame, string>;
  }

  /** Rolling band on a port of the wheel, driven by its generated roll control. */
  export interface IBand extends Omit<IAutoMoviePartBand, "at" | "axis"> {
    /** Port of the wheel whose `+Y` is the rolling axis. */
    readonly at: string;
  }

  /** One wheel with its rolling joint, optional suspension, steering and band. */
  export interface IWheel extends ISlot {
    readonly roll: Omit<IAutoMoviePartAxis, "from" | "to">;
    readonly follows?: IRatio | IStroke;
    readonly suspend?: ISuspend;
    readonly steer?: ISteer;
    readonly band?: IBand;
  }

  /** One built coupling or a list of couplings. */
  export type Coupling = IAutoMovieModelDeclaration.IBind<IAutoMovieModelCoupling, string>;

  /** A latched door, window or lid. */
  export interface IClosure extends IMoving {
    readonly latch?: Coupling | readonly Coupling[];
  }

  /** Inputs of one wheeled chassis. */
  export interface IInput {
    /** Local occurrence key of the chassis body. */
    readonly base: string;
    /** Body or frame carrying the wheel mounts and cabin mounts. */
    readonly body: IAutoMoviePart | IAutoMoviePartUse;
    readonly wheels: Readonly<Record<string, IWheel>>;
    /** Fixed cargo or cabin bays mounted on body ports. */
    readonly bays?: Readonly<Record<string, ISlot>>;
    /** Latched doors, windows and lids with their moving joints. */
    readonly closures?: Readonly<Record<string, IClosure>>;
    /** Reclining seats mounted on their hinge or slide joints. */
    readonly seats?: Readonly<Record<string, IMoving>>;
    /** Fixed lamps mounted on body ports. */
    readonly lamps?: Readonly<Record<string, ISlot>>;
    /** Optional steering wheels, pedals and other cockpit controls. */
    readonly cockpit?: Readonly<Record<string, IMoving>>;
    readonly draw?: IAutoMoviePartAssembly["draw"];
    readonly ground?: IAutoMoviePartAssembly["ground"];
    readonly publish?: Publish;
  }

  /** Compose the wheels, suspension, steering, rolling bands, bays, closures and controls. */
  export function part(input: IInput): IAutoMoviePartAssembly {
    return declareWheeledChassis(input);
  }
}
