import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelSurfaceEnds,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMovieVector3,
} from "@automovie/interface";

import { declarePullPart } from "../../internal/primitives/pull/declarePullPart";
import { declareWallPullPart } from "../../internal/primitives/pull/declareWallPullPart";
import type { IAutoMovieArchetypeSolid } from "../shapes/IAutoMovieArchetypeSolid";

/** Bar pulls on flat faces or spans terminated against named curved walls. */
export namespace AutoMovieArchetypePull {
  type Measure = IAutoMovieModelDeclaration.IExpression<string>;

  /** A local point in metres as a tuple or vector record. */
  export type Point =
    | readonly [Measure, Measure, Measure]
    | IAutoMovieModelDeclaration.IBind<IAutoMovieVector3, string>;

  /** A grip line on a wall-terminated pull, in the pull's local frame. */
  export interface IGrip {
    /** Frame whose origin is the middle of the held length and whose `+Y` is outward. */
    readonly frame: IAutoMoviePartLeaf.IPort["frame"];
    /** Held length along local `+X`, metres. */
    readonly length: Measure;
    /** Grip radius, metres; the bar radius when absent. */
    readonly radius?: Measure;
  }

  /** Inputs of one bar pull on two posts on a flat face, in metres. */
  export interface IFlatInput extends IAutoMovieArchetypeSolid.IMany<"bar" | "post"> {
    readonly kind?: "flat";
    readonly length: Measure;
    readonly radius: Measure;
    readonly stand: Measure;
    readonly post?: Measure;
  }

  /** Inputs of one pull whose span ends on named sibling wall surfaces. */
  export interface IWallInput extends IAutoMovieArchetypeSolid {
    readonly kind: "wall";
    /** Nominal open path centreline, metres in the pull's own frame. */
    readonly points: readonly [Point, Point, ...Point[]];
    /** Sibling surface paths where the first and last ends terminate. */
    readonly surfaceEnds: IAutoMovieModelSurfaceEnds;
    readonly radius: Measure;
    readonly grip: IGrip;
  }

  /** Flat-face pull input or curved-wall terminated span input. */
  export type IInput = IFlatInput | IWallInput;

  /** Declare a flat-face pull assembly. */
  export function part(input: IFlatInput): IAutoMoviePartAssembly;
  /** Declare a curved-wall terminated pull leaf. */
  export function part(input: IWallInput): IAutoMoviePartLeaf;
  export function part(input: IInput): IAutoMoviePartAssembly | IAutoMoviePartLeaf {
    return input.kind === "wall"
      ? declareWallPullPart(input)
      : declarePullPart(input);
  }
}
