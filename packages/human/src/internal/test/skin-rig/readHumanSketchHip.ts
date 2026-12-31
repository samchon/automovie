import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import assert from "node:assert/strict";

import type { AutoMovieVector3Tuple, IAutoMovieHumanBodyMeasures, IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanSkinContour } from "../../garment-wearer/IHumanSkinContour";
import { prepareHumanSkinContours } from "../../garment-wearer/prepareHumanSkinContours";
import type { IHumanSkinSketch } from "../../profile-loft/IHumanSkinSketch";
import { tapeHumanPoints } from "../../profile-loft/limb/tapeHumanPoints";
import { readHumanHipTape } from "./readHumanHipTape";

interface ISection {
  readonly y: number;
  readonly back: number;
  readonly girth: number;
  readonly breadth: number;
  readonly depth: number;
  readonly owners: readonly string[];
  readonly backOwner: string;
  readonly sideOwner: string;
  readonly trunkBreadth: number;
  readonly trunkGirth: number;
}

interface IReading {
  /** Where the skin lies farthest behind. */
  readonly both: ISection;
  /** At the person's own seat. */
  readonly station: ISection;
  /** The broadest of all levels from the fold of the buttock to the spine's first joint. */
  readonly widest: ISection;
  readonly withoutLeft: number;
  readonly withoutRight: number;
  /** The tape round both thighs, and round either with the trunk, at the fold of the buttock. */
  readonly fold: { readonly both: number; readonly withoutLeft: number; readonly withoutRight: number };
}

/** Cut the trunk and both unjoined thighs in the same planes, in millimetres left, up and forward. */
export function readHumanSketchHip(
  sketches: Readonly<Record<string, IHumanSkinSketch>>,
  joints: Readonly<Record<string, AutoMovieVector3Tuple>>,
  { glutealFurrowHeight: furrow, buttockHeight }: Pick<IAutoMovieHumanBodyMeasures, "glutealFurrowHeight" | "buttockHeight">,
  flip: boolean,
  trunkDiagonal: "same" | "opposite" | "paired",
): IReading {
  const up: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
  // Keep each part separate so that a shared point inside two hulls cannot
  // cause the larger one to take the place of both parts.
  const trunk = slice(sketches.trunk!, 1, trunkDiagonal === "opposite" ? !flip : flip, trunkDiagonal === "paired");
  const left = slice(sketches.leg!, 1, flip);
  const right = slice(sketches["leg.right"] ?? sketches.leg!, -1, flip);
  const at = (a: string, b: string, y: number): IAutoMovieVector3 => {
    const p: AutoMovieVector3Tuple = joints[a]!;
    const q: AutoMovieVector3Tuple = joints[b]!;
    const t: number = (y - p[1]) / (q[1] - p[1]);
    return { x: p[0] + t * (q[0] - p[0]), y, z: p[2] + t * (q[2] - p[2]) };
  };
  let station: ISection | undefined;
  let widest: ISection | undefined;
  let fold: IReading["fold"] | undefined;
  let seat: Pick<IReading, "both" | "withoutLeft" | "withoutRight"> | undefined;
  // Read the person's own seat separately from all 49 levels of the survey.
  const levels: number[] = Array.from({ length: 49 }, (_, i) => furrow + i * (joints.spine![1] - furrow) / 48);
  for (const [index, y] of [buttockHeight, ...levels].entries()) {
    const centre: IAutoMovieVector3 = at("hips", "neck", y);
    const body = trunk(centre, up);
    const leg = left(centre, up);
    const other = right(centre, up);
    const all = [...body, ...leg, ...other];
    const torso: IAutoMovieVector3[] = body.flatMap((line) => line.points);
    const sides: number[] = torso.map((point) => point.x);
    const trunkBreadth: number = sides.length ? Math.max(...sides) - Math.min(...sides) : 0;
    const trunkGirth: number = torso.length ? tapeHumanPoints(torso.map(({ x, z }) => [x, z])) : 0;
    const part = (line: IHumanSkinContour): string =>
      body.includes(line) ? "trunk" : leg.includes(line) ? "left" : "right";
    function read(lines: readonly IHumanSkinContour[]): ISection {
      const points = lines.flatMap((line) => line.points);
      const xs: number[] = points.map((point) => point.x);
      const zs: number[] = points.map((point) => point.z);
      const back: number = Math.min(...zs);
      const side: number = Math.max(...xs);
      return {
        trunkBreadth, trunkGirth,
        y, back, depth: Math.max(...zs) - back,
        backOwner: part(lines.find((line) => line.points.some((point) => point.z === back))!),
        sideOwner: part(lines.find((line) => line.points.some((point) => point.x === side))!),
        girth: tapeHumanPoints(points.map(({ x, z }) => [x, z])), breadth: side - Math.min(...xs), owners: lines.map(part),
      };
    }
    const both: ISection = read(all);
    const actual: ReturnType<typeof readHumanHipTape> = readHumanHipTape(all, centre);
    assert.ok(Math.abs(actual.girth - both.girth) <= 1e-8, JSON.stringify({ y, tape: actual.girth, both }));
    if (index === 0) {
      station = both;
      continue;
    }
    const single = (): Pick<IReading, "withoutLeft" | "withoutRight"> =>
      ({ withoutLeft: read([...body, ...other]).girth, withoutRight: read([...body, ...leg]).girth });
    if (index === 1) fold = { both: both.girth, ...single() };
    if (!widest || both.breadth > widest.breadth) widest = both;
    if (!seat || both.back < seat.both.back) seat = { both, ...single() };
  }
  assert.ok(seat && station && widest && fold);
  return { ...seat, station, widest, fold };
}

/**
 * Points of a closed sketch with one more between each two, on the cubic through the four around it. The loft of the skin
 * runs round, and straight chords between the points of the trunk, 5 degrees apart, would take half a millimetre from its tape.
 */
function between(row: readonly AutoMovieVector3Tuple[]): AutoMovieVector3Tuple[] {
  const at = (i: number): AutoMovieVector3Tuple => row[(i + row.length) % row.length]!;
  return row.flatMap((point, i) => [point, AutoMovieGeometrySolidVector.combine([[-1 / 16, at(i - 1)], [9 / 16, point], [9 / 16, at(i + 1)], [-1 / 16, at(i + 2)]])]);
}

/** Triangulate the closed sketch, reversing the lateral coordinate for a right thigh. */
function slice(
  { start, end, rows: sketched }: IHumanSkinSketch,
  sign: number,
  flip: boolean,
  paired: boolean = false,
): ReturnType<typeof prepareHumanSkinContours> {
  assert.ok(start);
  const rows: readonly AutoMovieVector3Tuple[][] = sketched.map(between);
  const positions: number[] = [];
  const indices: number[] = [];
  const point = ([x, y, z]: AutoMovieVector3Tuple): number => positions.push(sign * x, y, z) / 3 - 1;
  const bottom: number = point(start);
  // A proximal sample ends below all the cuts and has no distal cap.
  const top: number | undefined = end && point(end);
  const n: number = rows[0]!.length;
  rows.forEach((row, i) => {
    assert.equal(row.length, n);
    const base: number = positions.length / 3;
    for (const p of row) point(p);
    for (let k: number = 0; k < n; ++k) {
      const a: number = base + k;
      const b: number = base + (k + 1) % n;
      if (!i) indices.push(bottom, b, a);
      // The second half of a trunk row visits the mirrored points in reverse order.
      else if (flip !== (paired && k >= n / 2)) indices.push(a - n, b - n, a, a, b - n, b);
      else indices.push(a - n, b - n, b, a - n, b, a);
      if (top !== undefined && i + 1 === rows.length) indices.push(top, a, b);
    }
  });
  return prepareHumanSkinContours({ positions, indices });
}
