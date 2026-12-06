import type { IAutoMovieProceduralSurface } from "@automovie/interface";
import { clampUnitInterval } from "../scalar-arithmetic/scalarArithmetic/clampUnitInterval";
import { proceduralCells } from "./proceduralCells";
import { proceduralFractal } from "./proceduralFractal";
import { proceduralFrame } from "./proceduralFrame";
import { proceduralHash } from "./proceduralHash";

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
      return clampUnitInterval(
        noise(x / s, y / s, z / s),
      );
    case "stone": {
      const [f1, f2]: [number, number] = proceduralCells(
        seed,
        x / s,
        y / s,
        z / s,
      );
      return clampUnitInterval(
        0.75 * clampUnitInterval(f2 - f1) +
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
      return clampUnitInterval(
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
      return clampUnitInterval(Math.max(warp, weft));
    }
    case "brushedMetal": {
      const [along, across, normal]: [number, number, number] = axes();
      return clampUnitInterval(
        noise(along / s, (100 * across) / s, (100 * normal) / s),
      );
    }
  }
}
