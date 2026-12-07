import type {
  IAutoMovieHumanHeadDomeHost,
  IAutoMovieLoftSectionFrame,
  IAutoMovieLoftViewSource,
  IAutoMovieViewPart,
} from "@automovie/interface";

/**
 * Locate a plane using an already-admitted identical parent source.
 */
export function humanHeadDomeHostLocate(
  parent: IAutoMovieViewPart,
  source: IAutoMovieLoftViewSource.ISource,
  point: [number, number, number],
): IAutoMovieHumanHeadDomeHost.IHost {
  const first: IAutoMovieLoftSectionFrame = parent.axis.at(source.domain[0]);
  const normal: [number, number, number] = [
    first.v[1] * first.u[2] - first.v[2] * first.u[1],
    first.v[2] * first.u[0] - first.v[0] * first.u[2],
    first.v[0] * first.u[1] - first.v[1] * first.u[0],
  ];
  function plane(station: number): number {
    const frame: IAutoMovieLoftSectionFrame = parent.axis.at(station);
    if (
      Math.hypot(
        ...frame.u.map(
          (value: number, i: number): number => value - first.u[i]!,
        ),
        ...frame.v.map(
          (value: number, i: number): number => value - first.v[i]!,
        ),
      ) > 1e-9
    )
      throw new Error(
        `Dome parent ${parent.name} requires an explicit attachment for its nonparallel source planes`,
      );
    const value: number = normal.reduce(
      (sum: number, component: number, i: number): number =>
        sum + component * (point[i]! - frame.origin[i]!),
      0,
    );
    if (Math.abs(value) === Infinity)
      throw new Error(
        `Dome parent ${parent.name} has an overflowed attachment plane`,
      );
    return value;
  }
  let low: number = source.domain[0];
  let high: number = source.domain[1];
  const start: number = plane(low);
  const end: number = plane(high);
  if (start !== 0 && end !== 0 && start > 0 === end > 0)
    throw new Error(
      `Dome parent ${parent.name} source planes [${low}, ${high}] do not bracket anatomical attachment [${point}]`,
    );
  let station: number;
  if (start === 0) station = low;
  else if (end === 0) station = high;
  else {
    let value: number = start;
    for (let i: number = 0; i < 56; i++) {
      const middle: number = (low + high) / 2;
      const next: number = plane(middle);
      if (next > 0 === value > 0) {
        low = middle;
        value = next;
      } else high = middle;
    }
    station = (low + high) / 2;
  }
  return {
    part: parent,
    source,
    point: [...point],
    station,
    frame: parent.axis.at(station),
    parameter: null,
  };
}
