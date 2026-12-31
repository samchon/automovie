import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { declareCaseAround } from "../../internal/primitives/case/declareCaseAround";
import { declareCaseFlared } from "../../internal/primitives/case/declareCaseFlared";
import { declareCaseOpen } from "../../internal/primitives/case/declareCaseOpen";
import { declareCaseOval } from "../../internal/primitives/case/declareCaseOval";
import type { AutoMovieArchetypeOutline } from "./AutoMovieArchetypeOutline";
import type { IAutoMovieArchetypeSolid } from "./IAutoMovieArchetypeSolid";

/** Open cases, rings and leaning cases built from faces, stations and one wall. */
export namespace AutoMovieArchetypeCase {
  type Measure = IAutoMovieModelDeclaration.IExpression<string>;

  /** One of the six faces of a box-shaped case. */
  export type Face = "bottom" | "top" | "front" | "back" | "left" | "right";

  /** Pairs of an open face and, when present, one further missing side. */
  export type IFaces =
    | { readonly open?: "top"; readonly without?: "front" | "back" | "left" | "right" }
    | { readonly open: "bottom"; readonly without?: "front" | "back" | "left" | "right" }
    | { readonly open: "front"; readonly without?: "top" | "bottom" | "left" | "right" }
    | { readonly open: "back"; readonly without?: "top" | "bottom" | "left" | "right" }
    | { readonly open: "left"; readonly without?: "top" | "bottom" | "front" | "back" }
    | { readonly open: "right"; readonly without?: "top" | "bottom" | "front" | "back" };

  /** Common outer sizes and boards of an open case, in metres. */
  export interface IOpenBase extends IAutoMovieArchetypeSolid.IMany<"floor" | "wall"> {
    readonly width: Measure;
    readonly height: Measure;
    readonly depth: Measure;
    readonly wall: Measure;
    readonly floor: Measure;
    /** Face that carries the mount. Any face is allowed, including an open or missing face. */
    readonly by?: Face;
  }

  /** Inputs of an open box of floor and wall leaves. */
  export type IOpen = IOpenBase & IFaces;

  /** Inputs of a wall along a planar ring, extruded along Z. */
  export interface IAround extends IAutoMovieArchetypeSolid {
    readonly outline: AutoMovieArchetypeOutline.Ring;
    readonly height: Measure;
    readonly wall: Measure;
    /** End that carries the mount. `"back"` when absent. */
    readonly by?: "back" | "front";
  }

  /** Common fields of a station of a flared case. */
  export interface IFlaredStationBase {
    readonly y: Measure;
    readonly width: Measure;
    readonly depth: Measure;
    /** Place of the section beside the axis as `[x, z]`. */
    readonly middle?: readonly [Measure, Measure];
  }

  /** A station with sharp corners. */
  export interface IPlainStation extends IFlaredStationBase {
    readonly cut?: undefined;
  }

  /** A station whose corners lose the same length along X and along Z. */
  export interface ICutStation extends IFlaredStationBase {
    readonly cut: Measure;
  }

  /** Three or more stations, all with corners cut alike or all sharp. */
  export type IFlaredStations =
    | readonly [IPlainStation, IPlainStation, IPlainStation, ...IPlainStation[]]
    | readonly [ICutStation, ICutStation, ICutStation, ...ICutStation[]];

  /** Inputs of a case whose square sections lean or change size between stations. */
  export interface IFlared extends IAutoMovieArchetypeSolid {
    readonly stations: IFlaredStations;
    readonly wall: Measure;
    /** End that carries the mount. `"bottom"` when absent. */
    readonly by?: "bottom" | "rim";
  }

  /** One oval section of a leaning case at its height along Y. */
  export interface IOvalStation {
    readonly y: Measure;
    readonly width: Measure;
    readonly depth: Measure;
    /** Place of the section centre beside the axis as `[x, z]`, metres. */
    readonly middle?: readonly [Measure, Measure];
  }

  /** Inputs of a case whose oval sections lean or change size between stations. */
  export interface IOval extends IAutoMovieArchetypeSolid {
    readonly stations: readonly [IOvalStation, IOvalStation, IOvalStation, ...IOvalStation[]];
    readonly wall: Measure;
    /** End that carries the mount. `"bottom"` when absent. */
    readonly by?: "bottom" | "rim";
  }

  /** Declare an open box of a floor leaf and a wall leaf, with six face ports and a floor port. */
  export function open(input: IOpen): IAutoMoviePartAssembly {
    return declareCaseOpen(input);
  }

  /** Declare a wall along any planar ring, extruded along Z and reaching inward. */
  export function around(input: IAround): IAutoMoviePartLeaf {
    return declareCaseAround(input);
  }

  /** Declare a leaning case of square sections as one closed loft with an integrated floor. */
  export function flared(input: IFlared): IAutoMoviePartLeaf {
    return declareCaseFlared(input);
  }

  /** Declare a leaning case of oval sections as one closed loft with an integrated floor. */
  export function oval(input: IOval): IAutoMoviePartLeaf {
    return declareCaseOval(input);
  }
}
