import { AutoMovieCoreViewChain } from "@automovie/core";
import { AutoMovieGeometryLoftViewRead } from "@automovie/geometry";
import type {
  AutoMovieVector2Tuple,
  IAutoMovieGeometryError,
  IAutoMovieLoftSectionFrame,
  IAutoMovieLoftViewRead,
  IAutoMovieLoftViewSource,
  IAutoMovieResult,
  IAutoMovieViewChain,
} from "@automovie/interface";

const GUIDE_TANGENTS: readonly AutoMovieVector2Tuple[] = [
  [0, 1],
  [-1, 0],
  [0, -1],
  [1, 0],
];

/** Reuse a uniform phase grid and its chart buffer across all nail stations. */
export function prepareHumanNailRing(
  source: IAutoMovieLoftViewSource.ISource,
  phases: Float64Array,
  net: Float64Array,
): (row: number, station: number, frame: IAutoMovieLoftSectionFrame) => boolean {
  const count: number = phases.length;
  const cosines: Float64Array = phases.map(Math.cos);
  const sines: Float64Array = phases.map(Math.sin);
  const uv: Float64Array = new Float64Array(count * 2);
  return function write(
    row: number,
    station: number,
    frame: IAutoMovieLoftSectionFrame,
  ): boolean {
    const values: IAutoMovieResult<
      IAutoMovieLoftViewRead.IValues,
      IAutoMovieGeometryError,
      null
    > = AutoMovieGeometryLoftViewRead.values(source, station);
    if (!values.success) return false;
    const input: IAutoMovieViewChain.IInput | null = buildNativeChainInput(
      values.value,
    );
    if (input === null) return false;
    const section: IAutoMovieViewChain.ISection = AutoMovieCoreViewChain.of(
      input,
    );
    if (!AutoMovieCoreViewChain.ringPoints(section, phases, cosines, sines, uv))
      return false;
    const [ox, oy, oz] = frame.origin;
    const [ux, uy, uz] = frame.u;
    const [vx, vy, vz] = frame.v;
    let out: number = row * count * 3;
    for (let i: number = 0; i < count * 2; i += 2) {
      const x: number = uv[i]!;
      const y: number = uv[i + 1]!;
      if (!(x * x + y * y > 0)) return false;
      net[out++] = ox + x * ux + y * vx;
      net[out++] = oy + x * uy + y * vy;
      net[out++] = oz + x * uz + y * vz;
    }
    return true;
  };
}

function buildNativeChainInput(
  inputs: IAutoMovieLoftViewRead.IValues,
): IAutoMovieViewChain.IInput | null {
  if (inputs.splits !== undefined && inputs.pieces !== undefined) return null;
  const extents: readonly number[] = inputs.extents;
  const shoulders: readonly number[] = inputs.shoulders;
  const touch: readonly number[] | undefined = inputs.touch;
  if (
    extents.length !== 4 ||
    shoulders.length !== 4 ||
    (touch !== undefined && touch.length !== 4)
  )
    return null;

  const t0: number = touch === undefined ? 0 : touch[0]!;
  const t1: number = touch === undefined ? 0 : touch[1]!;
  const t2: number = touch === undefined ? 0 : touch[2]!;
  const t3: number = touch === undefined ? 0 : touch[3]!;
  const guides: readonly AutoMovieVector2Tuple[] = [
    [extents[0]!, t0],
    [t1, extents[1]!],
    [-extents[2]!, t2],
    [t3, -extents[3]!],
  ];

  const points: AutoMovieVector2Tuple[] = [];
  const tangents: AutoMovieVector2Tuple[] = [];
  const pieces: number[] = [];
  for (let q: number = 0; q < 4; ++q) {
    points.push(guides[q]!);
    tangents.push(GUIDE_TANGENTS[q]!);
    pieces.push(shoulders[q]!);
    const singleSplit: readonly number[] | undefined = inputs.splits?.[q];
    if (singleSplit !== undefined) {
      if (singleSplit.length !== 4) return null;
      const angle: number = singleSplit[2]!;
      points.push([singleSplit[0]!, singleSplit[1]!]);
      tangents.push([Math.cos(angle), Math.sin(angle)]);
      pieces.push(singleSplit[3]!);
    } else {
      const splitList: readonly (readonly number[])[] | undefined =
        inputs.pieces?.[q];
      if (splitList !== undefined) {
        for (let i: number = 0; i < splitList.length; ++i) {
          const split: readonly number[] = splitList[i]!;
          if (split.length !== 4) return null;
          const angle: number = split[2]!;
          points.push([split[0]!, split[1]!]);
          tangents.push([Math.cos(angle), Math.sin(angle)]);
          pieces.push(split[3]!);
        }
      }
    }
  }
  return { points, tangents, shoulders: pieces };
}
