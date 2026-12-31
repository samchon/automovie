import type {
  IAutoMovieModelCoupling,
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartRef,
  IAutoMoviePartSlot,
  IAutoMoviePartSurface,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { declareEnclosurePart } from "../../internal/templates/enclosure/declareEnclosurePart";
import type { AutoMovieArchetypeContact } from "../../primitives/physics/AutoMovieArchetypeContact";

/** Framed openings with moving leaves, paired hardware slots, aperture site and latch couplings. */
export namespace AutoMovieArchetypeEnclosure {
  /** Public names forwarded from a mounted part. */
  export type Names = Partial<
    Record<"ports" | "sites" | "controls" | "bands", Readonly<Record<string, string>>>
  >;

  /** Public maps and mass of the assembled enclosure. */
  export type Publish = Pick<
    IAutoMoviePartAssembly,
    "ports" | "controls" | "sites" | "bands" | "totalKg" | "rig"
  >;

  /** One mounted part on a port of the enclosure body. */
  export interface ISlot {
    readonly part: IAutoMoviePart | IAutoMoviePartUse;
    readonly demand: IAutoMoviePartSlot.IDemand & { readonly mount: string };
    readonly at: IAutoMoviePartRef;
    readonly joinPort?: string;
    readonly joinName?: string;
    readonly publish?: Names;
  }

  /** One hinged or sliding leaf on a body port. */
  export interface ILeaf extends ISlot {
    readonly joint: Omit<IAutoMoviePartAxis, "from" | "to">;
  }

  /** Exterior and interior hardware mounted together under one pair name. */
  export interface IHardware {
    readonly exterior: ISlot;
    readonly interior: ISlot;
  }

  /** Clear aperture site carried on a frame child aligned to a body port. */
  export interface IAperture {
    readonly at: IAutoMoviePartRef;
    readonly shape: AutoMovieArchetypeContact.IShape;
    readonly material?: IAutoMoviePartSurface["material"];
    readonly holds?: IAutoMoviePartSurface["holds"];
  }

  /** One coupling declaration or a list of couplings. */
  export type Coupling = IAutoMovieModelDeclaration.IBind<IAutoMovieModelCoupling, string>;

  /** Inputs of one framed opening. */
  export interface IInput {
    /** Local occurrence key of the body. */
    readonly base: string;
    /** Framed wall or body carrying the leaf ports. */
    readonly body: IAutoMoviePart | IAutoMoviePartUse;
    /** Hinged or sliding leaves keyed by local occurrence name. */
    readonly leaves?: Readonly<Record<string, ILeaf>>;
    /** Paired exterior and interior hardware slots keyed by pair name. */
    readonly hardware?: Readonly<Record<string, IHardware>>;
    /** Clear opening site aligned to the stated body port. */
    readonly aperture: IAperture;
    /** Latch coupling or couplings merged into the rig. */
    readonly latch?: Coupling | readonly Coupling[];
    /** Deadbolt coupling or couplings merged into the rig. */
    readonly deadbolt?: Coupling | readonly Coupling[];
    readonly draw?: IAutoMoviePartAssembly["draw"];
    readonly ground?: IAutoMoviePartAssembly["ground"];
    readonly publish?: Publish;
  }

  /** Compose one framed opening with its leaves, hardware, aperture and couplings. */
  export function part(input: IInput): IAutoMoviePartAssembly {
    return declareEnclosurePart(input);
  }
}
