import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieLoftRelief,
} from "@automovie/interface";

import type { AutoMovieHumanFeatureNet } from "../../../generation/AutoMovieHumanFeatureNet";
import { humanFeatureTemplateUnion } from "../feature-template/humanFeatureTemplateUnion";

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
export function humanFeatureNetCreate(props: IProps): IAutoMovieLoftRelief {
  const { rows, columns, stations, phases }: IProps = props;
  if (rows < 7 || columns < 7) throw new Error("feature net: " + props.name + " needs seven controls or more a side");
  if (stations.end <= stations.start) throw new Error("feature net: " + props.name + "'s stations must increase");
  if (phases.end <= phases.start || phases.end - phases.start >= 2 * Math.PI)
    throw new Error("feature net: " + props.name + "'s phases must increase by less than a turn");
  const heights: number[] = new Array<number>(rows * columns).fill(0);
  for (let i: number = 3; i < rows - 3; ++i) {
    const s: number = stations.start + ((i - 1) / (rows - 3)) * (stations.end - stations.start);
    for (let j: number = 3; j < columns - 3; ++j) {
      const t: number = phases.start + ((j - 1) / (columns - 3)) * (phases.end - phases.start);
      heights[i * columns + j] = humanFeatureTemplateUnion(props.templates, props.at(s, t), props.normal?.(s, t));
    }
  }
  return {
    name: props.name,
    stations: { start: stations.start, end: stations.end },
    phases: { start: phases.start, end: phases.end },
    axis: props.axis,
    ...(props.stand === undefined ? {} : { turn: props.stand.turn, bearing: bearing(props) }),
    rows,
    columns,
    heights,
  };
}

type IProps = AutoMovieHumanFeatureNet.IProps;

/**
 * The direction field's angle nets: at every control's Greville point (clamped into the window, where the base is read), the turn
 * `atan2(n . b, n . a)` and the tilt `asin(n . (a x b))` of the base's normal `n` from `a = axis` toward `b = turn`.
 */
function bearing(props: IProps): IAutoMovieLoftRelief.IBearing {
  const { rows, columns, stations, phases }: IProps = props;
  const a: AutoMovieVector3Tuple = props.axis;
  const b: AutoMovieVector3Tuple = props.stand!.turn;
  const c: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.cross(a, b);
  const turn: number[] = [];
  const tilt: number[] = [];
  for (let i: number = 0; i < rows; ++i) {
    const s: number = Math.min(
      stations.end,
      Math.max(
        stations.start,
        stations.start + ((i - 1) / (rows - 3)) * (stations.end - stations.start),
      ),
    );
    for (let j: number = 0; j < columns; ++j) {
      const t: number = Math.min(
        phases.end,
        Math.max(
          phases.start,
          phases.start + ((j - 1) / (columns - 3)) * (phases.end - phases.start),
        ),
      );
      const n: AutoMovieVector3Tuple = props.stand!.normal(s, t);
      turn.push(
        Math.atan2(
          AutoMovieEngineSolidVector.dot(n, b),
          AutoMovieEngineSolidVector.dot(n, a),
        ),
      );
      tilt.push(
        Math.asin(
          Math.max(-1, Math.min(1, AutoMovieEngineSolidVector.dot(n, c))),
        ),
      );
    }
  }
  return { turn, tilt };
}
