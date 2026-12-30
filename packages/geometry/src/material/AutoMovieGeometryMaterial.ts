import type {
  IAutoMovieMaterialWear,
  IAutoMovieProceduralPattern,
  IAutoMovieProceduralSurface,
  IAutoMovieSampleProceduralSurface,
  IAutoMovieVector3,
} from "@automovie/interface";

import { WEAR_NOISE } from "../internal/procedural-material/WEAR_NOISE";
import { pcg3d as pcg3dInternal } from "../internal/procedural-material/pcg3d";
import { proceduralCells as proceduralCellsInternal } from "../internal/procedural-material/proceduralCells";
import { proceduralFractal as proceduralFractalInternal } from "../internal/procedural-material/proceduralFractal";
import { proceduralFrame as proceduralFrameInternal } from "../internal/procedural-material/proceduralFrame";
import { proceduralHash as proceduralHashInternal } from "../internal/procedural-material/proceduralHash";
import { proceduralNoise as proceduralNoiseInternal } from "../internal/procedural-material/proceduralNoise";
import { proceduralPattern as proceduralPatternInternal } from "../internal/procedural-material/proceduralPattern";
import { proceduralPieceOffset as proceduralPieceOffsetInternal } from "../internal/procedural-material/proceduralPieceOffset";
import { sampleProceduralPiece as sampleProceduralPieceInternal } from "../internal/procedural-material/sampleProceduralPiece";
import { sampleProceduralSurface as sampleProceduralSurfaceInternal } from "../internal/procedural-material/sampleProceduralSurface";
import { wearWeight as wearWeightInternal } from "../internal/procedural-material/wearWeight";

/** Deterministic material sampling and procedural surface calculations. */
export namespace AutoMovieGeometryMaterial {
  /**
   * Hash three lattice coordinates with PCG3D using unsigned 32-bit words.
   *
   * The input conversion preserves the two's-complement bit pattern of negative
   * integer coordinates. The result contains three unsigned words.
   */
  export function pcg3d(
    x: number,
    y: number,
    z: number,
  ): [number, number, number] {
    return pcg3dInternal(x, y, z);
  }

  /**
   * Return the two nearest procedural feature distances in lattice units.
   *
   * Supply a seed word, the stream of random numbers read from it and finite
   * lattice coordinates. The search visits the
   * containing cube and its 26 neighbours. A returned distance up to one
   * lattice unit also holds for the full lattice. A larger distance describes
   * the searched neighbourhood.
   */
  export function proceduralCells(
    seed: number,
    layer: number,
    x: number,
    y: number,
    z: number,
  ): [number, number] {
    return proceduralCellsInternal(seed, layer, x, y, z);
  }

  /**
   * Sample octaves of three-dimensional gradient noise in lattice units.
   *
   * Frequencies and amplitudes start at 1 and follow the stated lacunarity and
   * gain. Supply a seed word and coordinates that remain finite at those
   * frequencies. Division by the sum of the amplitudes returns a value in
   * [-1, 1].
   */
  export function proceduralFractal(
    seed: number,
    fractal: IAutoMovieProceduralPattern.IFractal,
    x: number,
    y: number,
    z: number,
  ): number {
    return proceduralFractalInternal(seed, fractal, x, y, z);
  }

  /**
   * Build the sample-space frame for a directional material.
   *
   * Use a finite nonzero axis with representable length. The along axis is
   * normalized. Across is along crossed with sampling Z, or sampling X when
   * that cross product is shorter than 1e-6. Normal is along crossed with
   * across.
   *
   * @param axis The direction, finite and nonzero.
   * @returns The frame's three unit vectors.
   */
  export function proceduralFrame(axis: IAutoMovieVector3): IProceduralFrame {
    return proceduralFrameInternal(axis);
  }

  /**
   * Hash a seed, salt and three integer lattice coordinates to three words.
   *
   * The seed and salt select the purpose of the lookup. Coordinate bit patterns
   * are read as unsigned 32-bit words. The same seed, salt and cell reproduce
   * the same three unsigned words.
   */
  export function proceduralHash(
    seed: number,
    salt: number,
    i: number,
    j: number,
    k: number,
  ): [number, number, number] {
    return proceduralHashInternal(seed, salt, i, j, k);
  }

  /**
   * Sample seeded three-dimensional gradient noise in lattice units.
   *
   * Supply seed and salt words and finite lattice coordinates. The noise blends
   * the gradients of the surrounding eight corners. Lattice corners have value
   * zero and the result is clamped to [-1, 1].
   */
  export function proceduralNoise(
    seed: number,
    salt: number,
    x: number,
    y: number,
    z: number,
  ): number {
    return proceduralNoiseInternal(seed, salt, x, y, z);
  }

  /**
   * Sample an admitted material pattern at a point in sampling-space metres.
   *
   * The point is divided by the surface's scale, and the pattern's value there
   * is clamped to [0, 1].
   */
  export function proceduralPattern(
    surface: Pick<IAutoMovieProceduralSurface, "pattern" | "seed" | "scale">,
    point: readonly [number, number, number],
  ): number {
    return proceduralPatternInternal(surface, point);
  }

  /**
   * Derive a module occurrence's sheet-space offset in metres.
   *
   * Supply the occurrence ID, seed word and positive feature scale. The ID is
   * hashed as UTF-16 code units. Each U, V and normal component scales a word
   * fraction by 64 feature widths.
   */
  export function proceduralPieceOffset(
    seed: number,
    id: string,
    scale: number,
  ): [number, number, number] {
    return proceduralPieceOffsetInternal(seed, id, scale);
  }

  /** Default noise for wear layers that omit their own fractal. */
  export const wearNoise: Readonly<IAutoMovieProceduralPattern.IFractal> =
    WEAR_NOISE;

  /**
   * Weight an admitted wear layer at a bind-pose object-space point.
   *
   * The layer width sets the noise scale, and for a layer on edges its band: the
   * weight is zero at and beyond the width.
   *
   * @param measure For a layer on edges the metres to the nearest one of its
   *   sign, and for a facing one the cosine between the normal and its direction.
   *   A layer everywhere does not read it.
   * @param point Point of the surface at rest, metres.
   */
  export function wearWeight(
    layer: IAutoMovieMaterialWear.ILayer,
    measure: number,
    seed: number,
    point: IAutoMovieVector3,
  ): number {
    return wearWeightInternal(layer, measure, seed, point);
  }

  /**
   * Sample an admitted procedural surface's colour, roughness and relief
   * height.
   *
   * The `object` sample pairs a surface without a piece with a bind-pose object
   * point in metres. The `piece` sample pairs a pattern piece's surface with
   * its UV0 and a normal offset in metres. Face pieces use sheet coordinates
   * and module pieces add their stable occurrence offset.
   *
   * The pattern value interpolates the colour and roughness endpoints and
   * scales the relief.
   */
  export function sampleProceduralSurface(
    props: IAutoMovieSampleProceduralSurface.IProps,
  ): IAutoMovieSampleProceduralSurface.IResult {
    return sampleProceduralSurfaceInternal(props);
  }

  /**
   * Sample one admitted piece at several points in input order.
   *
   * The points share the sheet transform, module occurrence offset and
   * demanded lattice keys. A pattern that reads no coordinates skips sheet
   * setup. An empty list needs no preparation.
   */
  export function sampleProceduralPiece(
    surface: IAutoMovieSampleProceduralSurface.IPieceSurface,
    points: readonly IPiecePoint[],
  ): IAutoMovieSampleProceduralSurface.IResult[] {
    return sampleProceduralPieceInternal(surface, points);
  }

  /** One bind-pose sample on the piece. */
  export interface IPiecePoint {
    /** Mesh UV0 coordinates. */
    uv: IAutoMovieSampleProceduralSurface.IPieceUv;

    /** Object-space normal offset in metres. */
    offset: number;
  }

  /** A directional material's sample-space frame: unit `[x, y, z]` vectors. */
  export interface IProceduralFrame {
    /** The unit axis. */
    along: [number, number, number];

    /** The unit vector across the axis, in the sampling XY plane if it can. */
    across: [number, number, number];

    /** `along` crossed with `across`. */
    normal: [number, number, number];
  }
}
