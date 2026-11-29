import type {
  AutoMovieVector3Tuple,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import { AutoMovieHumanFeatureTemplate as T } from "./AutoMovieHumanFeatureTemplate";

/**
 * A relief net (`IAutoMovieLoftRelief`) drawn from feature templates over a base wall's chart window: the templates' height field
 * carried onto the wall's own control grid, so the features ride the wall's chart as every other net does.
 *
 * Each interior control takes the templates' union (`AutoMovieHumanFeatureTemplate.union`) at its Greville point, the abscissa the
 * uniform cubic B-spline gives that control (control `i` of `n` stands at parameter `i - 1` of `[0, n - 3]`), read at the base's point
 * there; the three outer rings stay zero, as every net's must. This is Schoenberg's variation-diminishing spline approximation: it
 * reproduces every function linear in the chart exactly, and since the uniform cubic's weights satisfy `sum B_i(x) (tau_i - x)^2 =
 * h^2 / 3`, it stands within `h^2 |f''| / 6` of the field along each chart direction of control spacing `h`, the two directions'
 * bounds adding over the tensor product. A net fine against the features' half widths therefore reproduces them, and one coarser
 * flattens them by that bound, never with overshoot. The zero rings hold the bound only where the field is zero within two control
 * spacings of them, so the window holds every footprint with that much to spare.
 */
export namespace AutoMovieHumanFeatureNet {
  /** What the net is drawn over and with. */
  export interface IProps {
    /** The net's name. */
    name: string;

    /** The features, in one segment's frame, each branch after the template it joins (`AutoMovieHumanFeatureTemplate.union`). */
    templates: readonly T.ITemplate[];

    /** The bare base wall's point at a chart address, in the templates' segment frame, mm. */
    at: (station: number, phase: number) => AutoMovieVector3Tuple;

    /** The base wall's unit normal there, in the same frame; read only for templates standing on their host. */
    normal?: (station: number, phase: number) => AutoMovieVector3Tuple;

    /** The window's stations, mm. */
    stations: IAutoMovieLoftRelief.IRange;

    /** The window's phases, increasing radians. */
    phases: IAutoMovieLoftRelief.IRange;

    /** Controls across the stations, at least 7. */
    rows: number;

    /** Controls across the phases, at least 7. */
    columns: number;

    /**
     * The world direction the heights move the base along: the templates' footprint normal carried into the world, for features that
     * stand on their frame.
     */
    axis: AutoMovieVector3Tuple;
  }

  /**
   * Draw the net.
   *
   * @param props The templates, the base and the window.
   * @returns The relief.
   *
   * @evidence contracts/development/implementation.md#principled-implementation Schoenberg's quasi-interpolant at the uniform cubic's Greville abscissae: exact on linear fields, within `h^2 |f''| / 6` a direction otherwise, with no linear system to solve and no overshoot.
   * @evidence contracts/development/implementation.md#clear-and-simple-structure One union per interior control.
   * @evidence contracts/development/implementation.md#prohibited-implementation-shortcuts Fewer than seven controls a side, an empty or reversed window and a phase window of a whole turn or more are refused; the outer rings are zero by construction, not clipped.
   * @evidence contracts/development/common.md#meaningful-documentation States the frame, the units, the control abscissae and the error bound.
   * @evidence contracts/development/implementation.md#efficient-algorithms `rows * columns` union readings.
   * @evidenceExclude contracts/development/implementation.md#reuse-equivalent-work A pure map coordinates no shared work.
   * @evidenceExclude contracts/development/implementation.md#bound-retention-and-release-resources Returns one record.
   */
  export function create(props: IProps): IAutoMovieLoftRelief {
    const { rows, columns, stations, phases } = props;
    if (!(rows >= 7 && columns >= 7)) throw new Error("feature net: " + props.name + " needs seven controls or more a side");
    if (!(stations.end > stations.start)) throw new Error("feature net: " + props.name + "'s stations must increase");
    if (!(phases.end > phases.start && phases.end - phases.start < 2 * Math.PI))
      throw new Error("feature net: " + props.name + "'s phases must increase by less than a turn");
    const heights: number[] = new Array<number>(rows * columns).fill(0);
    for (let i: number = 3; i < rows - 3; ++i) {
      const s: number = stations.start + ((i - 1) / (rows - 3)) * (stations.end - stations.start);
      for (let j: number = 3; j < columns - 3; ++j) {
        const t: number = phases.start + ((j - 1) / (columns - 3)) * (phases.end - phases.start);
        heights[i * columns + j] = T.union(props.templates, props.at(s, t), props.normal?.(s, t));
      }
    }
    return {
      name: props.name,
      stations: { start: stations.start, end: stations.end },
      phases: { start: phases.start, end: phases.end },
      axis: props.axis,
      rows,
      columns,
      heights,
    };
  }
}
