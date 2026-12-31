import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartRef,
  IAutoMoviePartSlot,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { declareContainerPart } from "../../internal/templates/container/declareContainerPart";

/** Walled vessels and boxes with optional lid, handle, contents, pour and impact fracture. */
export namespace AutoMovieArchetypeContainer {
  type Measure = IAutoMovieModelDeclaration.IExpression<string>;

  /** Public names forwarded from a mounted part. */
  export type Names = Partial<
    Record<"ports" | "sites" | "controls" | "bands", Readonly<Record<string, string>>>
  >;

  /** Public maps and mass of the assembled container. */
  export type Publish = Pick<
    IAutoMoviePartAssembly,
    "ports" | "controls" | "sites" | "bands" | "totalKg" | "rig"
  >;

  /** One optional part mounted on a port of the container body. */
  export interface ISlot {
    readonly part: IAutoMoviePart | IAutoMoviePartUse;
    readonly demand: IAutoMoviePartSlot.IDemand & { readonly mount: string };
    readonly at: IAutoMoviePartRef;
    readonly joinPort?: string;
    readonly joinName?: string;
    readonly publish?: Names;
  }

  /** A hinged or sliding lid mounted on a body port. */
  export interface ILid extends ISlot {
    readonly joint: Omit<IAutoMoviePartAxis, "from" | "to">;
  }

  /** Inputs of one walled container. */
  export interface IInput {
    /** Local occurrence key of the body. */
    readonly base: string;
    /** Walled vessel or box carrying its ports and cavity. */
    readonly body: IAutoMoviePart | IAutoMoviePartUse;
    /** Hinged or sliding lid. */
    readonly lid?: ILid;
    /** Optional replaceable handle slot. */
    readonly handle?: ISlot;
    /** Optional cavity filling, fixed at the body base port. */
    readonly contents?: IAutoMoviePart | IAutoMoviePartUse;
    /** Optional pouring stream mounted on a body port. */
    readonly pour?: ISlot;
    /** Impact energy in joules that breaks the container. */
    readonly fracture?: Measure;
    /** Fragments that leave when the fracture threshold is reached. */
    readonly fragments?: IAutoMoviePartAssembly["fragments"];
    readonly draw?: IAutoMoviePartAssembly["draw"];
    readonly ground?: IAutoMoviePartAssembly["ground"];
    readonly publish?: Publish;
  }

  /** Compose one container from its body and optional mounted parts. */
  export function part(input: IInput): IAutoMoviePartAssembly {
    return declareContainerPart(input);
  }
}
