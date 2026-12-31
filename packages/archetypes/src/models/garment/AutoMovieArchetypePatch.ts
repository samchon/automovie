import type {
  IAutoMovieGarmentDeclaration,
  IAutoMovieCompilerLocation,
  IAutoMovieGarmentCoverage,
  IAutoMovieVector2,
} from "@automovie/interface";

import { declarePatch } from "../../internal/garment-cover/declarePatch";
import { AutoMovieArchetypeGarment } from "./AutoMovieArchetypeGarment";

/** Dressings and tape cut to an outline. Skin adhesion needs a general surface bond in the SDK. */
export namespace AutoMovieArchetypePatch {
  export interface IOutline {
    readonly type: "outline";
    /** Counterclockwise, without repeating the first corner. */
    readonly points: readonly IAutoMovieVector2[];
  }

  export interface IRectangle {
    readonly type: "strip" | "cross" | "x";
    readonly width: number;
    readonly length: number;
  }

  export interface IDisc {
    readonly type: "disc";
    readonly radius: number;
    /** @type uint32 @minimum 3 */
    readonly segments: number;
  }

  export interface IStar {
    readonly type: "star";
    readonly radius: number;
    readonly inner: number;
    /** @type uint32 @minimum 3 */
    readonly tips: number;
  }

  export interface ILeaf {
    readonly type: "leaf";
    readonly width: number;
    readonly length: number;
    /** @type uint32 @minimum 2 */
    readonly segments: number;
  }

  export interface IParams extends Pick<
    IAutoMovieGarmentDeclaration.IPiece,
    "id" | "grain" | "fabric" | "plies" | "placement" | "spacing"
  > {
    readonly shape: IOutline | IRectangle | IDisc | IStar | ILeaf;
    readonly allowance: number;
    /** Pass this to the dressing's coverage check. */
    readonly coverage?: IAutoMovieGarmentCoverage;
  }

  export interface IPatchBlock extends AutoMovieArchetypeGarment.IBlock {
    readonly coverage?: IAutoMovieGarmentCoverage;
  }

  /** Read the indexed edges of discs and stars with AutoMovieCompiler.expandGarmentGroups. */
  export function patch(params: IParams): IPatchBlock {
    return declarePatch(params);
  }

  export interface IDraft {
    readonly cut: IParams;
    readonly density: number;
    readonly fabric?: IAutoMovieGarmentDeclaration["fabric"];
    readonly spacing?: number;
  }

  export function draft(
    location: IAutoMovieCompilerLocation | undefined,
    params: IDraft,
  ): IAutoMovieGarmentDeclaration {
    return AutoMovieArchetypeGarment.draft(location, {
      id: params.cut.id,
      density: params.density,
      fabric: params.fabric,
      spacing: params.spacing,
      parts: [patch(params.cut)],
    });
  }
}
