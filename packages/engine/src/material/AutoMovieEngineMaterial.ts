import type {
  IAutoMovieMaterialWear,
  IAutoMovieProceduralSurface,
  IAutoMovieSampleProceduralSurface,
  IAutoMovieVector3,
  IAutoMovieColor,
} from "@automovie/interface";

import { fadeGradientNoise } from "../random/internal/fadeGradientNoise";
import { AutoMovieEngineMath } from "../math/AutoMovieEngineMath";

/** Deterministic material sampling and procedural surface calculations. */
export namespace AutoMovieEngineMaterial {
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
    let a: number = (Math.imul(x >>> 0, 1664525) + 1013904223) >>> 0;
    let b: number = (Math.imul(y >>> 0, 1664525) + 1013904223) >>> 0;
    let c: number = (Math.imul(z >>> 0, 1664525) + 1013904223) >>> 0;
    a = (a + Math.imul(b, c)) >>> 0;
    b = (b + Math.imul(c, a)) >>> 0;
    c = (c + Math.imul(a, b)) >>> 0;
    a = (a ^ (a >>> 16)) >>> 0;
    b = (b ^ (b >>> 16)) >>> 0;
    c = (c ^ (c >>> 16)) >>> 0;
    a = (a + Math.imul(b, c)) >>> 0;
    b = (b + Math.imul(c, a)) >>> 0;
    c = (c + Math.imul(a, b)) >>> 0;
    return [a, b, c];
  }

  /**
   * Return the two nearest procedural feature distances in lattice units.
   *
   * Supply a seed word and finite lattice coordinates. The search visits the
   * containing cube and its 26 neighbours. A returned distance up to one
   * lattice unit also holds for the full lattice. A larger distance describes
   * the searched neighbourhood.
   */
  export function proceduralCells(
    seed: number,
    x: number,
    y: number,
    z: number,
  ): [number, number] {
    const i: number = Math.floor(x);
    const j: number = Math.floor(y);
    const k: number = Math.floor(z);
    let f1: number = Infinity;
    let f2: number = Infinity;
    for (let di: number = -1; di <= 1; ++di)
      for (let dj: number = -1; dj <= 1; ++dj)
        for (let dk: number = -1; dk <= 1; ++dk) {
          const h: [number, number, number] = proceduralHash(
            seed,
            16,
            i + di,
            j + dj,
            k + dk,
          );
          const d: number = Math.hypot(
            i + di + h[0] / 4294967296 - x,
            j + dj + h[1] / 4294967296 - y,
            k + dk + h[2] / 4294967296 - z,
          );
          if (d < f1) {
            f2 = f1;
            f1 = d;
          } else if (d < f2) f2 = d;
        }
    return [f1, f2];
  }

  /**
   * Sample four octaves of three-dimensional noise in lattice units.
   *
   * Frequencies double from 1 and amplitudes halve from 1. Supply a seed word
   * and coordinates that remain finite at those frequencies. Normalization
   * returns a value in [-1, 1].
   */
  export function proceduralFractal(
    seed: number,
    x: number,
    y: number,
    z: number,
  ): number {
    let sum: number = 0;
    let frequency: number = 1;
    let amplitude: number = 1;
    for (let octave: number = 0; octave < 4; ++octave) {
      sum +=
        amplitude *
        proceduralNoise(
          seed,
          1 + octave,
          x * frequency,
          y * frequency,
          z * frequency,
        );
      frequency *= 2;
      amplitude *= 0.5;
    }
    return sum / 1.875;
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
    const along: [number, number, number] = unit([axis.x, axis.y, axis.z]);
    let across: [number, number, number] = cross(along, [0, 0, 1]);
    if (Math.hypot(...across) < 1e-6) across = cross(along, [1, 0, 0]);
    across = unit(across);
    return { along, across, normal: cross(along, across) };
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
    const key: [number, number, number] = pcg3d(seed, salt, 0x9e3779b9);
    return pcg3d(
      (i ^ key[0]) >>> 0,
      (j ^ key[1]) >>> 0,
      (k ^ key[2]) >>> 0,
    );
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
    const i: number = Math.floor(x);
    const j: number = Math.floor(y);
    const k: number = Math.floor(z);
    const u: number = x - i;
    const v: number = y - j;
    const w: number = z - k;

    // One corner's gradient dotted with the offset from it (Perlin 2002, `grad`);
    // the key is hashed once for the eight corners.
    const key: [number, number, number] = pcg3d(seed, salt, 0x9e3779b9);
    function corner(di: number, dj: number, dk: number): number {
      const h: number =
        pcg3d(
          ((i + di) ^ key[0]) >>> 0,
          ((j + dj) ^ key[1]) >>> 0,
          ((k + dk) ^ key[2]) >>> 0,
        )[0] & 15;
      const px: number = u - di;
      const py: number = v - dj;
      const pz: number = w - dk;
      const a: number = h < 8 ? px : py;
      const b: number = h < 4 ? py : h === 12 || h === 14 ? px : pz;
      return ((h & 1) === 0 ? a : -a) + ((h & 2) === 0 ? b : -b);
    }
    const fu: number = fadeGradientNoise(u);
    const fv: number = fadeGradientNoise(v);
    const fw: number = fadeGradientNoise(w);
    const x00: number = lerp(corner(0, 0, 0), corner(1, 0, 0), fu);
    const x10: number = lerp(corner(0, 1, 0), corner(1, 1, 0), fu);
    const x01: number = lerp(corner(0, 0, 1), corner(1, 0, 1), fu);
    const x11: number = lerp(corner(0, 1, 1), corner(1, 1, 1), fu);
    const value: number = lerp(lerp(x00, x10, fv), lerp(x01, x11, fv), fw);
    return Math.max(-1, Math.min(1, value));
  }

  /**
   * Sample an admitted material pattern at a point in sampling-space metres.
   *
   * Plaster and clay use fractal noise. Stone blends a cellular gap with noise,
   * wood uses its axis for rings, fabric uses its axis for the weave and
   * brushed metal uses it for streaks. The material scale sets feature size and
   * the result lies in [0, 1].
   */
  export function proceduralPattern(
    surface: IAutoMovieProceduralSurface,
    point: readonly [number, number, number],
  ): number {
    const s: number = surface.scale;
    const seed: number = surface.seed;
    const [x, y, z]: readonly [number, number, number] = point;
    function noise(qx: number, qy: number, qz: number): number {
      return 0.5 + 0.5 * proceduralFractal(seed, qx, qy, qz);
    }

    // The axis frame, read only by the directional kinds.
    function axes(): [number, number, number] {
      const frame: ReturnType<typeof proceduralFrame> =
        proceduralFrame(surface.axis!);
      function dot(v: [number, number, number]): number {
        return v[0] * x + v[1] * y + v[2] * z;
      }
      return [dot(frame.along), dot(frame.across), dot(frame.normal)];
    }
    switch (surface.kind) {
      case "plaster":
      case "clay":
        return AutoMovieEngineMath.clampUnitInterval(
          noise(x / s, y / s, z / s),
        );
      case "stone": {
        const [f1, f2]: [number, number] = proceduralCells(
          seed,
          x / s,
          y / s,
          z / s,
        );
        return AutoMovieEngineMath.clampUnitInterval(
          0.75 * AutoMovieEngineMath.clampUnitInterval(f2 - f1) +
            0.25 * noise(x / s, y / s, z / s),
        );
      }
      case "wood": {
        const [, across, normal]: [number, number, number] = axes();
        const radius: number =
          Math.hypot(across, normal) +
          0.3 *
            s *
            proceduralFractal(
              seed,
              x / (4 * s),
              y / (4 * s),
              z / (4 * s),
            );
        return AutoMovieEngineMath.clampUnitInterval(
          0.5 - 0.5 * Math.cos((2 * Math.PI * radius) / s),
        );
      }
      case "fabric": {
        const [along, across]: [number, number, number] = axes();
        const a: number = along / s;
        const b: number = across / s;
        const i: number = Math.floor(b);
        const j: number = Math.floor(a);
        const warpSign: number = (i & 1) === 0 ? 1 : -1;
        const weftSign: number = (j & 1) === 0 ? 1 : -1;
        const warp: number =
          Math.sin(Math.PI * (b - i)) ** 2 *
          (0.5 + 0.5 * warpSign * Math.sin(Math.PI * a)) *
          (0.8 +
            (0.2 * proceduralHash(seed, 32, i, 0, 0)[0]) /
              4294967296);
        const weft: number =
          Math.sin(Math.PI * (a - j)) ** 2 *
          (0.5 - 0.5 * weftSign * Math.sin(Math.PI * b)) *
          (0.8 +
            (0.2 * proceduralHash(seed, 33, j, 0, 0)[0]) /
              4294967296);
        return AutoMovieEngineMath.clampUnitInterval(Math.max(warp, weft));
      }
      case "brushedMetal": {
        const [along, across, normal]: [number, number, number] = axes();
        return AutoMovieEngineMath.clampUnitInterval(
          noise(along / s, (100 * across) / s, (100 * normal) / s),
        );
      }
    }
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
    let hash: number = 2166136261;
    for (let index: number = 0; index < id.length; ++index)
      hash = Math.imul(hash ^ id.charCodeAt(index), 16777619) >>> 0;
    const words: [number, number, number] = pcg3d(seed, hash, 48);
    const span: number = 64 * scale;
    return [
      (words[0] / 4294967296) * span,
      (words[1] / 4294967296) * span,
      (words[2] / 4294967296) * span,
    ];
  }

  /**
   * Weight an admitted wear layer at a bind-pose object-space point.
   *
   * Use metres for the distance to the layer's matching edge and for the point.
   * The layer width sets the band and the noise scale. The weight is zero at
   * and beyond the width when the amount and width give representable band
   * arithmetic.
   */
  export function wearWeight(
    layer: IAutoMovieMaterialWear.ILayer,
    distance: number,
    seed: number,
    point: IAutoMovieVector3,
  ): number {
    const band: number = Math.max(0, Math.min(1, 1 - distance / layer.width));
    const low: number = 1 - layer.amount;
    const t: number = Math.max(0, Math.min(1, (band - low) / (1 - low)));
    const noise: number =
      0.5 +
      0.5 *
        proceduralFractal(
          seed,
          point.x / layer.width,
          point.y / layer.width,
          point.z / layer.width,
        );
    return t * t * (3 - 2 * t) * noise;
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
    const surface: IAutoMovieProceduralSurface = props.surface;
    const point: [number, number, number] = samplePoint(props);
    const value: number = proceduralPattern(surface, point);
    const [low, high]: [IAutoMovieColor, IAutoMovieColor] = surface.colors;
    const color: IAutoMovieColor = {
      r: low.r + value * (high.r - low.r),
      g: low.g + value * (high.g - low.g),
      b: low.b + value * (high.b - low.b),
      a: null,
      hex: null,
    };
    return {
      color,
      roughness:
        surface.roughness.atZero +
        value * (surface.roughness.atOne - surface.roughness.atZero),
      height: value * surface.relief,
      value,
    };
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

  /*
   * The vector scaled to unit length.
   */
  function unit(v: [number, number, number]): [number, number, number] {
    const length: number = Math.hypot(v[0], v[1], v[2]);
    return [v[0] / length, v[1] / length, v[2] / length];
  }

  /*
   * The cross product `a × b`.
   */
  function cross(
    a: [number, number, number],
    b: [number, number, number],
  ): [number, number, number] {
    return [
      a[1] * b[2] - a[2] * b[1],
      a[2] * b[0] - a[0] * b[2],
      a[0] * b[1] - a[1] * b[0],
    ];
  }

  /*
   * Linear interpolation from `a` to `b` by `t`.
   */
  function lerp(a: number, b: number, t: number): number {
    return a + t * (b - a);
  }

  /*
   * The sample point in the surface's sampling space, metres.
   */
  function samplePoint(
    props: IAutoMovieSampleProceduralSurface.IProps,
  ): [number, number, number] {
    if (props.type === "object")
      return [props.point.x, props.point.y, props.point.z];
    const piece: IAutoMovieProceduralSurface.IPiece = props.surface.piece;
    const {
      offset,
      scale,
      rotationDeg,
    }: IAutoMovieProceduralSurface.IPiece["transform"] = piece.transform;
    const angle: number = (-rotationDeg * Math.PI) / 180;
    const cosine: number = Math.cos(angle);
    const sine: number = Math.sin(angle);
    const u: number = props.uv.u;
    const v: number = props.uv.v;
    const sheet: [number, number, number] = [
      (scale.x * (cosine * u - sine * v) + offset.x) * piece.tile.u,
      (scale.y * (sine * u + cosine * v) + offset.y) * piece.tile.v,
      props.offset,
    ];
    if (piece.sheet === "face") return sheet;
    const shift: [number, number, number] = proceduralPieceOffset(
      props.surface.seed,
      piece.transform.id,
      props.surface.scale,
    );
    return [sheet[0] + shift[0], sheet[1] + shift[1], sheet[2] + shift[2]];
  }
}
