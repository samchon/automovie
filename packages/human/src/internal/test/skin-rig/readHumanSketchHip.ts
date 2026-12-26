import assert from "node:assert/strict";

import type { AutoMovieVector3Tuple, IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanSkinContour } from "../../garment-wearer/IHumanSkinContour";
import { findHumanSkinTape } from "../../garment-wearer/findHumanSkinTape";
import { prepareHumanSkinContours } from "../../garment-wearer/prepareHumanSkinContours";
import type { IHumanSkinSketch } from "../../profile-loft/IHumanSkinSketch";
import { HUMAN_TRUNK_FORM } from "../../profile-loft/limb/HUMAN_TRUNK_FORM";
import { frameHumanLimb } from "../../profile-loft/limb/frameHumanLimb";
import { layHumanTrunkWay } from "../../profile-loft/limb/layHumanTrunkWay";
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
  readonly medial: readonly [number, number];
}

interface IReading {
  readonly both: ISection;
  readonly station: ISection;
  readonly widest: ISection;
  readonly trunkMaximum: number;
  readonly picked: ISection;
  readonly pickedAtSeat: ISection;
  readonly withoutLeft: number;
  readonly withoutRight: number;
  readonly posterior: readonly (readonly [x: number, z: number, side: number])[];
  readonly gaps: readonly (readonly [number, number])[];
}

/** Cut the trunk and both unjoined thighs in the same planes, in millimetres left, up and forward. */
export function readHumanSketchHip(
  sketches: Readonly<Record<string, IHumanSkinSketch>>,
  joints: Readonly<Record<string, AutoMovieVector3Tuple>>,
  furrow: number,
  flip: boolean,
  trunkDiagonal: "same" | "opposite" | "paired",
): IReading {
  const plane = { left: { x: 1, y: 0, z: 0 }, up: { x: 0, y: 1, z: 0 }, front: { x: 0, y: 0, z: 1 } };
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
  const way: AutoMovieVector3Tuple[] = layHumanTrunkWay(joints.hips!, joints.neck!);
  const stationY: number = frameHumanLimb(way, [0, 0, 1])(HUMAN_TRUNK_FORM.swellings.buttock!.place).origin[1];
  let station: ISection | undefined;
  let widest: ISection | undefined;
  let trunkMaximum: number = 0;
  const gaps: (readonly [number, number])[] = [];
  let seat: Omit<IReading, "station" | "widest" | "trunkMaximum" | "gaps"> | undefined;
  let picked: ISection | undefined;
  // Read the form's fitting plane separately from all 49 levels of the survey.
  const levels: number[] = Array.from({ length: 49 }, (_, i) => furrow + i * (joints.spine![1] - furrow) / 48);
  for (const [index, y] of [stationY, ...levels].entries()) {
    const centre: IAutoMovieVector3 = at("hips", "neck", y);
    const body = trunk(centre, plane.up);
    const leg = left(centre, plane.up);
    const other = right(centre, plane.up);
    const all = [...body, ...leg, ...other];
    const torso: IAutoMovieVector3[] = body.flatMap((line) => line.points);
    const sides: number[] = torso.map((point) => point.x);
    const trunkBreadth: number = sides.length ? Math.max(...sides) - Math.min(...sides) : 0;
    const trunkGirth: number = torso.length ? tapeHumanPoints(torso.map(({ x, z }) => [x, z])) : 0;
    const medial: readonly [number, number] = [
      Math.min(...leg.flatMap((line) => line.points.map(({ x }) => x))),
      Math.min(...other.flatMap((line) => line.points.map(({ x }) => -x))),
    ];
    const part = (line: IHumanSkinContour): string =>
      body.includes(line) ? "trunk" : leg.includes(line) ? "left" : "right";
    function read(lines: readonly IHumanSkinContour[], reflect: boolean): ISection {
      const points = lines.flatMap((line) => line.points);
      const xs: number[] = points.map((point) => point.x);
      const pairs = points.map(({ x, z }) => [x, z] as const);
      if (reflect) {
        pairs.push(...points.map(({ x, z }) => [-x, z] as const));
        xs.push(...points.map((point) => -point.x));
      }
      const zs: number[] = points.map((point) => point.z);
      const back: number = Math.min(...zs);
      const side: number = Math.max(...xs);
      return {
        trunkBreadth, trunkGirth, medial,
        y, back, depth: Math.max(...zs) - back,
        backOwner: part(lines.find((line) => line.points.some((point) => point.z === back))!),
        sideOwner: part(lines.find((line) => line.points.some((point) => point.x === side || (reflect && -point.x === side)))!),
        girth: tapeHumanPoints(pairs), breadth: Math.max(...xs) - Math.min(...xs), owners: lines.map(part),
      };
    }
    const both: ISection = read(all, false);
    gaps.push(medial);
    const actual: ReturnType<typeof readHumanHipTape> = readHumanHipTape(all, centre);
    assert.ok(Math.abs(actual.girth - both.girth) <= 1e-8, JSON.stringify({ y, tape: actual.girth, both }));
    if (index === 0) {
      station = both;
      continue;
    }
    if (!widest || both.breadth > widest.breadth) widest = both;
    trunkMaximum = Math.max(trunkMaximum, trunkBreadth);
    // Repeat the two point selections of the joined-skin reader with the
    // same left-only input as the separate sketch survey.
    const candidates = [...body, ...leg];
    const chosen = [at("leftLowerLeg", "leftUpperLeg", y), centre].map((point) => {
      const tape = findHumanSkinTape(candidates, point, plane);
      assert.ok(tape);
      return tape.contour;
    });
    const current: ISection = read(chosen, true);
    if (!picked || current.back < picked.back) picked = current;
    if (!seat || both.back < seat.both.back)
      seat = {
        both, picked: current, pickedAtSeat: current,
        posterior: all.flatMap((line) => line.points.map(({ x, z }) =>
          [x, z, body.includes(line) ? 0 : leg.includes(line) ? 1 : -1] as const)),
        withoutLeft: read([...body, ...other], false).girth,
        withoutRight: read(candidates, false).girth,
      };
  }
  assert.ok(seat && picked && station && widest);
  return { ...seat, picked, station, widest, trunkMaximum, gaps };
}

/** Triangulate the closed sketch, reversing the lateral coordinate for a right thigh. */
function slice(
  { start, end, rows }: IHumanSkinSketch,
  sign: number,
  flip: boolean,
  paired: boolean = false,
): ReturnType<typeof prepareHumanSkinContours> {
  assert.ok(start && end);
  const positions: number[] = [];
  const indices: number[] = [];
  const point = ([x, y, z]: AutoMovieVector3Tuple): number => positions.push(sign * x, y, z) / 3 - 1;
  const bottom: number = point(start);
  const top: number = point(end);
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
      if (i + 1 === rows.length) indices.push(top, a, b);
    }
  });
  return prepareHumanSkinContours({ positions, indices });
}
