import type {
  IAutoMovieModelRoundSection,
  IAutoMovieModelShape,
  IAutoMovieModelShapeDome,
  IAutoMovieModelShapeLoft,
  IAutoMovieModelShapeTube,
} from "@automovie/interface";

import { cosBinary64, sinBinary64 } from "../binary64/binary64Operations";
import { DRAWN_DEVIATION } from "../drawn-deviation/DRAWN_DEVIATION";
import { roundSegments } from "../model-form/roundSegments";
import type { IRoundWall } from "./IRoundWall";
import { roundRadiiAt } from "./roundRadiiAt";

/** The wall of a shape that goes round its own Y, if it has one there. */
export function roundWall(shape: IAutoMovieModelShape): IRoundWall | undefined {
  if (shape.type === "dome") return domeWall(shape);
  if (shape.type === "loft") return loftWall(shape);
  if (shape.type !== "tube") return undefined;
  const stations: readonly IAutoMovieModelShapeTube.IStation[] = [...shape.stations].sort(
    (a, b) => a.y - b.y,
  );
  return walled(
    stations.map(({ y, outer }) => ({ y, x: outer, z: outer })),
    stations.map(({ y, inner = 0 }) => ({ y, x: inner, z: inner })),
    shape.arc,
  );
}

function walled(
  outer: readonly IRoundWall.IRow[],
  inner: readonly IRoundWall.IRow[],
  arc: IAutoMovieModelShapeTube.IArc | undefined,
): IRoundWall {
  const thickness: number = Math.min(...[...outer, ...inner].map(({ y }) => {
    const [out, bore] = [roundRadiiAt(outer, y), roundRadiiAt(inner, y)];
    return Math.min(out.x - bore.x, out.z - bore.z);
  }));
  const ends: readonly [number, number] = [
    Math.min(outer[0]!.y, inner[0]!.y),
    Math.max(outer.at(-1)!.y, inner.at(-1)!.y),
  ];
  return { outer, inner, ends, thickness, ...(arc && { arc }) };
}

/**
 * Both surfaces go on beyond the band of latitudes, so that a rim, which the shape itself
 * cuts toward its centre, may stand level.
 */
function domeWall(
  { radii: { x, y, z }, wall, latitude, arc }: IAutoMovieModelShapeDome,
): IRoundWall {
  const least: number = Math.min(x, y, z);
  const scale: number = Math.max(0, 1 - wall / least);
  // A chord leaves a surface curved both ways by the sum of its two errors.
  const quarter: number = roundSegments(Math.max(x, y, z), 90, {
    from: 0,
    within: DRAWN_DEVIATION / 2,
  });
  const outer: IRoundWall.IRow[] = Array.from(
    { length: 2 * quarter + 1 },
    (_, k): IRoundWall.IRow => {
      if (k % (2 * quarter) === 0) return { y: k ? y : -y, x: 0, z: 0 };
      const angle: number = (k / quarter - 1) * Math.PI / 2;
      const level: number = cosBinary64(angle);
      return { y: y * sinBinary64(angle), x: x * level, z: z * level };
    },
  );
  const heights: readonly number[] = [latitude.from, latitude.to].flatMap(
    (degrees) => {
      const height: number = y * sinBinary64(degrees * Math.PI / 180);
      return [height, height * scale];
    },
  );
  return {
    outer,
    inner: scale > 0
      ? outer.map((row) => ({
          y: row.y * scale,
          x: row.x * scale,
          z: row.z * scale,
        }))
      : [{ y: 0, x: 0, z: 0 }],
    ends: [Math.min(...heights), Math.max(...heights)],
    thickness: Math.min(wall, least),
    ...(arc && { arc }),
  };
}

/** Level round sections of one arc, one above the other. */
function loftWall(
  { outer, inner, closed }: IAutoMovieModelShapeLoft,
): IRoundWall | undefined {
  if (!inner) return undefined;
  const [outside, bore] = [levels(outer), levels(inner)];
  if (!outside || !bore) return undefined;
  const { arc } = outside[0]!;
  const same = (section: IAutoMovieModelRoundSection): boolean =>
    section.arc?.from === arc?.from && section.arc?.to === arc?.to;
  // A whole circle that is not closed lacks the side between its last corner and its first.
  if (!(arc ?? closed) || ![...outside, ...bore].every(same)) return undefined;
  return walled(outside.map(row), bore.map(row), arc);
}

function levels(
  sections: readonly IAutoMovieModelShapeLoft.Section[],
): readonly IAutoMovieModelRoundSection[] | undefined {
  const round: readonly IAutoMovieModelRoundSection[] = sections.filter(
    (section): section is IAutoMovieModelRoundSection => "radius" in section && !section.at?.length,
  );
  if (round.length < sections.length) return undefined;
  const up: readonly IAutoMovieModelRoundSection[] = round[0]!.y > round.at(-1)!.y
    ? [...round].reverse()
    : round;
  return up.some(({ y }, k) => k > 0 && y < up[k - 1]!.y) ? undefined : up;
}

function row({ y, radius }: IAutoMovieModelRoundSection): IRoundWall.IRow {
  return typeof radius === "number"
    ? { y, x: radius, z: radius }
    : { y, x: radius.x, z: radius.z };
}
