import type { IAutoMovieColor } from "../color/IAutoMovieColor";
import type { IAutoMovieVector3 } from "../geometry/IAutoMovieVector3";
import type { IAutoMovieProceduralSurface } from "./IAutoMovieProceduralSurface";

/**
 * Input and result of `sampleProceduralSurfaceImplementation`, the engine's CPU
 * reference of a procedural surface, which the renderer's fragment shader
 * mirrors.
 */
export namespace IAutoMovieSampleProceduralSurface {
  /**
   * Where to sample, selected by `type`: an object-space point for a surface
   * without `piece`, or a piece's UV0 and normal offset for a surface with one.
   * Each variant's surface type fixes that pairing.
   */
  export type IProps = IObject | IPiece;

  /** A sample of a surface that has no `piece`. */
  export interface IObject {
    /** Discriminant of the object-space sample. */
    type: "object";

    /** The admitted surface. */
    surface: IObjectSurface;

    /** Object-space bind-pose position in metres, finite. */
    point: IAutoMovieVector3;
  }

  /** A sample of one pattern piece's surface. */
  export interface IPiece {
    /** Discriminant of the pattern-piece sample. */
    type: "piece";

    /** The admitted surface, which carries `piece`. */
    surface: IPieceSurface;

    /** The piece mesh's UV0 at the point, finite. */
    uv: IPieceUv;

    /**
     * The point's offset along its surface normal in metres, `dot(position,
     * normal)` in object space at bind pose, finite.
     */
    offset: number;
  }

  /** A procedural surface sampled at object-space points. */
  export interface IObjectSurface extends IAutoMovieProceduralSurface {
    /** An object surface has no pattern piece. */
    piece?: never;
  }

  /** A procedural surface sampled through one pattern piece. */
  export interface IPieceSurface extends IAutoMovieProceduralSurface {
    /** The pattern piece the UV0 sample maps through. */
    piece: IAutoMovieProceduralSurface.IPiece;
  }

  /** The uv object of {@link IPiece}. */
  export interface IPieceUv {
    /** U coordinate. */
    u: number;

    /** V coordinate. */
    v: number;
  }

  /** The surface at the sample point. */
  export interface IResult {
    /** Linear base colour, interpolated between the surface's two colours. */
    color: IAutoMovieColor;

    /** Roughness, interpolated between the surface's two roughness values. */
    roughness: number;

    /** Height above the base surface in metres, `value × relief`. */
    height: number;

    /** The kind's pattern value within [0, 1]. */
    value: number;
  }
}
