import type {
  IAutoMovieMotionGround,
  IAutoMovieVector3,
  IAutoMovieWorldGroundSample,
} from "@automovie/interface";

import { prepareFirstAfter } from "../keyframes/keyframeSearch/prepareFirstAfter";
import type { IImprintColumn } from "./IImprintColumn";

/** Read the pressed ground at a second, bilinear between its columns. */
export function readImprintedGround(
  ground: IAutoMovieMotionGround,
  spacing: number,
  changed: Iterable<IImprintColumn>,
): (t: number) => IAutoMovieMotionGround {
  interface IOffset {
    readonly height: number;
    readonly alongX: number;
    readonly alongZ: number;
  }
  const rows: Map<number, Map<number, (t: number) => number>> = new Map();
  let first: number = Infinity;
  for (const { x, z, history } of changed) {
    first = Math.min(first, history[0]![0]);
    const row: Map<number, (t: number) => number> = rows.get(x) ?? new Map();
    rows.set(x, row);
    const after: (t: number) => number = prepareFirstAfter(
      history.length,
      (i: number): number => history[i]![0],
    );
    row.set(z, (t: number): number => history[after(t) - 1]?.[1] ?? 0);
  }
  return (t: number): IAutoMovieMotionGround => {
    if (t < first) return ground;
    function offset(x: number, z: number): IOffset | null {
      const i: number = Math.floor(x / spacing),
        j: number = Math.floor(z / spacing);
      const left: Map<number, (t: number) => number> | undefined = rows.get(i),
        right: Map<number, (t: number) => number> | undefined = rows.get(i + 1);
      const a: number = left?.get(j)?.(t) ?? 0,
        b: number = right?.get(j)?.(t) ?? 0,
        c: number = left?.get(j + 1)?.(t) ?? 0,
        d: number = right?.get(j + 1)?.(t) ?? 0;
      if (a === 0 && b === 0 && c === 0 && d === 0) return null;
      const u: number = x / spacing - i,
        v: number = z / spacing - j;
      const near: number = (1 - u) * a + u * b,
        far: number = (1 - u) * c + u * d;
      return {
        height: (1 - v) * near + v * far,
        alongX: ((1 - v) * (b - a) + v * (d - c)) / spacing,
        alongZ: (far - near) / spacing,
      };
    }
    function turned(
      normal: IAutoMovieVector3 | null,
      change: IOffset | null,
    ): IAutoMovieVector3 | null {
      if (normal === null || change === null) return normal;
      const x: number = normal.x / normal.y - change.alongX,
        z: number = normal.z / normal.y - change.alongZ,
        length: number = Math.sqrt(x * x + 1 + z * z);
      return { x: x / length, y: 1 / length, z: z / length };
    }
    return {
      height: (x: number, z: number): number =>
        ground.height(x, z) + (offset(x, z)?.height ?? 0),
      normal: (x: number, z: number): IAutoMovieVector3 | null =>
        turned(ground.normal?.(x, z) ?? null, offset(x, z)),
      ...(ground.friction === undefined
        ? {}
        : {
            friction: (x: number, z: number): number => ground.friction!(x, z),
          }),
      sample: (x: number, z: number): IAutoMovieWorldGroundSample => {
        const base: IAutoMovieWorldGroundSample = ground.sample?.(x, z) ?? {
          height: ground.height(x, z),
          normal: ground.normal?.(x, z) ?? null,
        };
        const change: IOffset | null = offset(x, z);
        return {
          height: base.height + (change?.height ?? 0),
          normal: turned(base.normal, change),
        };
      },
    };
  };
}
