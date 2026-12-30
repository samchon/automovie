import type {
  IAutoMovieMotionGround,
  IAutoMovieVector3,
  IAutoMovieWorldGroundSample,
} from "@automovie/interface";

import { prepareFirstAfter } from "../keyframes/keyframeSearch/prepareFirstAfter";
import { upwardNormal } from "../surface-ground/upwardNormal";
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
    const [time, displacement] = history[0]!;
    first = Math.min(first, time);
    const row: Map<number, (t: number) => number> = rows.get(x) ?? new Map();
    rows.set(x, row);
    if (history.length === 1) {
      row.set(z, (t: number): number => t < time ? 0 : displacement);
      continue;
    }
    const after: (t: number) => number = prepareFirstAfter(
      history.length,
      (i: number): number => history[i]![0],
    );
    row.set(z, (t: number): number => history[after(t) - 1]?.[1] ?? 0);
  }
  return (t: number): IAutoMovieMotionGround => {
    if (t < first) return ground;
    function heightOffset(x: number, z: number): number {
      const sx: number = x / spacing;
      const sz: number = z / spacing;
      const i: number = Math.floor(sx);
      const j: number = Math.floor(sz);
      const left: Map<number, (t: number) => number> | undefined = rows.get(i);
      const right: Map<number, (t: number) => number> | undefined = rows.get(i + 1);
      if (left === undefined && right === undefined) return 0;
      const a: number = left?.get(j)?.(t) ?? 0;
      const b: number = right?.get(j)?.(t) ?? 0;
      const c: number = left?.get(j + 1)?.(t) ?? 0;
      const d: number = right?.get(j + 1)?.(t) ?? 0;
      if (a === 0 && b === 0 && c === 0 && d === 0) return 0;
      const u: number = sx - i;
      const v: number = sz - j;
      const near: number = (1 - u) * a + u * b;
      const far: number = (1 - u) * c + u * d;
      return (1 - v) * near + v * far;
    }
    function offset(x: number, z: number): IOffset | null {
      const sx: number = x / spacing;
      const sz: number = z / spacing;
      const i: number = Math.floor(sx);
      const j: number = Math.floor(sz);
      const left: Map<number, (t: number) => number> | undefined = rows.get(i);
      const right: Map<number, (t: number) => number> | undefined = rows.get(i + 1);
      if (left === undefined && right === undefined) return null;
      const a: number = left?.get(j)?.(t) ?? 0;
      const b: number = right?.get(j)?.(t) ?? 0;
      const c: number = left?.get(j + 1)?.(t) ?? 0;
      const d: number = right?.get(j + 1)?.(t) ?? 0;
      if (a === 0 && b === 0 && c === 0 && d === 0) return null;
      const u: number = sx - i;
      const v: number = sz - j;
      const near: number = (1 - u) * a + u * b;
      const far: number = (1 - u) * c + u * d;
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
      return upwardNormal(
        normal.x - normal.y * change.alongX,
        normal.y,
        normal.z - normal.y * change.alongZ,
      );
    }
    return {
      height: (x: number, z: number): number =>
        ground.height(x, z) + heightOffset(x, z),
      normal: (x: number, z: number): IAutoMovieVector3 | null => {
        const base: IAutoMovieVector3 | null = ground.normal?.(x, z) ?? null;
        if (base === null) return null;
        return turned(base, offset(x, z));
      },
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
        if (base.normal === null)
          return { height: base.height + heightOffset(x, z), normal: null };
        const change: IOffset | null = offset(x, z);
        return {
          height: base.height + (change?.height ?? 0),
          normal: turned(base.normal, change),
        };
      },
    };
  };
}
