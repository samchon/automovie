import type { IAutoMovieVector3 } from "@automovie/interface";

/** One blade's share of a canopy. */
export interface IModelShadedBlade {
  /** Its middle in the model, metres. */
  readonly middle: IAutoMovieVector3;

  /** One-sided area, square metres. */
  readonly area: number;
}

/**
 * The share of light from straight above that reaches each blade through the
 * blades over it, from 0 to 1.
 *
 * Direct light falls off as `exp(-twostext × leaf area index)` with
 * `twostext = gdir / cosz`: `TwoStream` of CTSM `05034f489f`
 * (`src/biogeophys/SurfaceAlbedoMod.F90`), here with the sun at the zenith. The
 * index is the area over a blade in its own square column, over the column's
 * base. Blades of one height lie over none of each other, so their order never
 * matters.
 *
 * @param cell Side of a column, metres.
 * @throws {Error} If `cell` is no positive length.
 */
export function shadeModelBlades(
  blades: readonly IModelShadedBlade[],
  cell: number,
): number[] {
  if (!(cell > 0 && cell < Infinity))
    throw new Error(`its shade's columns of ${cell} m are no positive length`);
  const columns: Map<string, number[]> = new Map();
  blades.forEach(({ middle }: IModelShadedBlade, i: number): void => {
    const key: string = `${Math.floor(middle.x / cell)}/${Math.floor(middle.z / cell)}`;
    const column: number[] | undefined = columns.get(key);
    if (column === undefined) columns.set(key, [i]);
    else column.push(i);
  });
  const light: number[] = new Array<number>(blades.length);
  for (const column of columns.values()) {
    column.sort((a: number, b: number): number => blades[b]!.middle.y - blades[a]!.middle.y);
    let over: number = 0;
    let level: number = 0;
    let height: number = Infinity;
    for (const i of column) {
      const { middle, area }: IModelShadedBlade = blades[i]!;
      if (middle.y < height) {
        over += level;
        level = 0;
        height = middle.y;
      }
      light[i] = Math.exp((-PROJECTION * over) / (cell * cell));
      level += area;
    }
  }
  return light;
}

/**
 * `chil`, the leaves' departure from facing every way alike. CTSM raises one
 * nearer to 0 to this.
 */
const CHIL: number = 0.01;

/** `phi1`. */
const LEVEL: number = 0.5 - 0.633 * CHIL - 0.33 * CHIL * CHIL;

/**
 * `gdir` with `cosz` of 1, the share of their area the leaves turn to light from
 * straight above: `phi1 + phi2`.
 */
const PROJECTION: number = LEVEL + 0.877 * (1 - 2 * LEVEL);
