import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartRef,
  IAutoMoviePartSlot,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { declareVesselHull } from "../../internal/templates/vessel-hull/declareVesselHull";

/** Hulks, hulls and fuselages with control surfaces, propulsion and named deck or mooring ports. */
export namespace AutoMovieArchetypeVesselHull {
  type Measure = IAutoMovieModelDeclaration.IExpression<string>;

  /** Public names forwarded from a mounted part. */
  export type Names = Partial<
    Record<"ports" | "sites" | "controls" | "bands", Readonly<Record<string, string>>>
  >;

  /** Public maps and mass of the assembled hull. */
  export type Publish = Pick<
    IAutoMoviePartAssembly,
    "ports" | "controls" | "sites" | "bands" | "totalKg" | "rig"
  >;

  /** A driven coordinate relation of one moving part. */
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

  /** One mounted part on a hull port. */
  export interface ISlot {
    readonly part: IAutoMoviePart | IAutoMoviePartUse;
    readonly demand: IAutoMoviePartSlot.IDemand & { readonly mount: string };
    readonly at: IAutoMoviePartRef;
    readonly joinPort?: string;
    readonly joinName?: string;
    readonly publish?: Names;
  }

  /** A moving control surface or articulated propulsion part. */
  export interface IMoving extends ISlot {
    readonly joint: Omit<IAutoMoviePartAxis, "from" | "to">;
    readonly follows?: IRatio | IStroke;
  }

  /** A fixed sail or a moving propeller, rotor or oar. */
  export interface IPropulsion extends ISlot {
    readonly joint?: Omit<IAutoMoviePartAxis, "from" | "to">;
    readonly follows?: IRatio | IStroke;
  }

  /** Inputs of one vessel hull or fuselage. */
  export interface IInput {
    /** Local occurrence key of the hull body. */
    readonly base: string;
    /** Hull or fuselage body carrying control, propulsion and deck ports. */
    readonly body: IAutoMoviePart | IAutoMoviePartUse;
    /** Rudders, elevators, flaps and other control surfaces. */
    readonly controls?: Readonly<Record<string, IMoving>>;
    /** Fixed or moving propulsion such as rotors, propellers, sails and oars. */
    readonly propulsion?: Readonly<Record<string, IPropulsion>>;
    /** Public deck site names forwarded from the body, mapped to outer names. */
    readonly deckSites?: Readonly<Record<string, string>>;
    /** Public cabin site names forwarded from the body, mapped to outer names. */
    readonly cabinSites?: Readonly<Record<string, string>>;
    /** Public mooring port names forwarded from the body, mapped to outer names. */
    readonly mooringPorts?: Readonly<Record<string, string>>;
    /** Public tether port names forwarded from the body, mapped to outer names. */
    readonly tetherPorts?: Readonly<Record<string, string>>;
    readonly draw?: IAutoMoviePartAssembly["draw"];
    readonly ground?: IAutoMoviePartAssembly["ground"];
    readonly publish?: Publish;
  }

  /** Compose one hull from its body, control surfaces, propulsion and named ports and sites. */
  export function part(input: IInput): IAutoMoviePartAssembly {
    return declareVesselHull(input);
  }
}
