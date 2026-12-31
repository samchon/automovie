import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieDressing, IAutoMovieGarmentWearer, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { it } from "vitest";

import { measureGarmentWearer } from "./measureGarmentWearer";

/** A level of a block: half its width, then its depths before and behind. */
type Row = readonly [y: number, half: number, front: number, back: number];

/** Closed upright blocks of rectangular sections, each about its own distance to the left. */
function build(
  blocks: readonly (readonly [left: number, rows: readonly Row[]])[],
): Pick<IAutoMovieGarmentWearer, "positions" | "indices"> {
  const positions: number[] = [];
  const indices: number[] = [];
  for (const [left, rows] of blocks) {
    const base: number = positions.length / 3;
    const sides: number = 8;
    for (const [y, half, front, back] of rows)
      for (const [across, depth] of [
        [1, 0], [1, front], [0, front], [-1, front], [-1, 0], [-1, -back], [0, -back], [1, -back],
      ] as const) positions.push(depth, y, -(left + across * half));
    for (const row of [rows[0]!, rows[rows.length - 1]!]) positions.push(0, row[0], -left);
    const caps: number = base + sides * rows.length;
    const top: number = caps - sides;
    for (let i: number = 0; i < sides; ++i) {
      const next: number = (i + 1) % sides;
      for (let row: number = base; row < top; row += sides)
        indices.push(row + i, row + next, row + next + sides, row + i, row + next + sides, row + i + sides);
      indices.push(caps, base + next, base + i, caps + 1, top + i, top + next);
    }
  }
  return { positions, indices };
}

const LEG: readonly Row[] = [
  [0.05, 0.04, 0.04, 0.04], [0.45, 0.05, 0.05, 0.05], [0.7, 0.08, 0.08, 0.08], [0.8, 0.07, 0.07, 0.07],
];
const TRUNK: readonly Row[] = [
  [0.8, 0.16, 0.08, 0.08], [0.9, 0.17, 0.09, 0.14], [1.05, 0.12, 0.08, 0.09], [1.25, 0.16, 0.14, 0.1], [1.38, 0.17, 0.1, 0.1],
];
/** Measures that a tape takes round the body, whole or behind. */
const GIRTHS: ReadonlySet<string> = new Set(["waist", "waistBack", "seat", "seatBack", "hips", "chest", "upperLeg", "neck"]);
const ARM: readonly Row[] = [[0.9, 0.04, 0.04, 0.04], [1.38, 0.04, 0.04, 0.04]];

function blocks(trunk: readonly Row[]): ReturnType<typeof build> {
  return build([
    [0.09, LEG], [-0.09, LEG], [0.25, ARM], [-0.25, ARM],
    [0, trunk],
    [0, [[1.38, 0.29, 0.1, 0.1], [1.42, 0.29, 0.08, 0.08], [1.48, 0.06, 0.06, 0.06]]],
    [0, [[1.48, 0.06, 0.06, 0.06], [1.8, 0.06, 0.06, 0.06]]],
  ]);
}

/** A figure of blocks whose seat, waist, chest, armpits and crotch lie on the rows. */
const FIGURE: IAutoMovieGarmentWearer = {
  ...blocks(TRUNK),
  joints: Object.fromEntries(([
    ["hips", 0.95, 0], ["spine", 1, 0], ["chest", 1.15, 0], ["upperChest", 1.3, 0],
    ["neck", 1.47, 0], ["head", 1.6, 0],
    ["leftUpperLeg", 0.9, 0.09], ["rightUpperLeg", 0.9, -0.09],
    ["leftLowerLeg", 0.45, 0.09], ["rightLowerLeg", 0.45, -0.09],
    ["leftUpperArm", 1.42, 0.25], ["rightUpperArm", 1.42, -0.25],
    ["leftLowerArm", 1.1, 0.25], ["rightLowerArm", 1.1, -0.25],
  ] as const).map(([name, y, left]): [string, IAutoMovieVector3] => [name, { x: 0, y, z: -left }])),
};

it("reads every measure before drafting any layer on a figure of blocks", ({ onTestFinished }) => {
  const compiler = new AutoMovieCompiler();
  onTestFinished(() => compiler.close());
  const dressing: IAutoMovieDressing = {
    type: "dressing", id: "blocks", layers: [],
    wearer: {
      type: "surface", joints: FIGURE.joints,
      positions: Array.from(FIGURE.positions), indices: Array.from(FIGURE.indices),
    },
  };
  const result = compiler.model.product(dressing, { type: "garmentMeasurements" });
  assert.ok(result.success, JSON.stringify(result));
  const measured = measureGarmentWearer(FIGURE);
  assert.ok(measured.success, JSON.stringify(measured));
  assert.deepEqual(result.value, measured.value);
  const { waist, measures } = result.value;
  // A level is found to a step of 2 mm. A tape goes wrong by that step times the change of the
  // girth with the height, which these trunks and legs carry nowhere above this share.
  const steepest: number = Math.max(...[TRUNK, LEG].flatMap((rows) => rows.slice(1).map(([y, half, front, back], i) => {
    const [below, across, before, behind] = rows[i]!;
    return Math.abs(2 * (2 * half + front + back - 2 * across - before - behind) / (y - below));
  })));
  const girth: number = 0.002 * steepest;
  // A length ends at such a level, and a seam is walked there in steps of 5 mm.
  const length: number = 0.006;
  const near = (name: string, value: number, expected: number): void =>
    assert.ok(Math.abs(value - expected) <= (GIRTHS.has(name) ? girth : length), `${name}: ${value} for ${expected}`);
  near("waist level", waist.y, 1.05);
  near("waist centre", waist.x, -0.005);
  near("waist centre", waist.z, 0);
  const arc: number = 2 * Math.sqrt(29 * 29 + 5 * 5 + 6 * 6) / 100;
  for (const [name, expected] of Object.entries({
    waist: 0.82,
    // Behind the middle of the waist, 0.005 behind the joints.
    waistBack: 0.24 + 2 * 0.085,
    seat: 1.14,
    seatBack: 0.34 + 2 * 0.135,
    hips: 0.98,
    chest: 1.12,
    upperLeg: 0.64,
    neck: 0.48,
    waistToArmpit: 0.33,
    waistToHips: 0.075,
    waistToSeat: 0.15,
    waistToSeatSide: Math.sqrt(15 * 15 + 5 * 5) / 100,
    waistToUpperLeg: 0.35,
    crossSeamFront: (Math.sqrt(15 * 15 + 1) + Math.sqrt(10 * 10 + 1) + 8) / 100,
  } satisfies Partial<Record<keyof typeof measures, number>>))
    near(name, measures[name as keyof typeof measures], expected);
  // The back falls to the seat, comes forward to the crotch and meets the front.
  near("crossSeam", measures.crossSeam - measures.crossSeamFront,
    (Math.sqrt(15 * 15 + 5 * 5) + Math.sqrt(10 * 10 + 6 * 6) + 8) / 100);
  // The drop over the horizontal run is 50 / (290 - 60 - 230 / 6) = 6 / 23.
  // Evaluate atan(6 / 23) in degrees independently by its alternating series.
  assert.ok(Math.abs(measures.shoulderSlope - 14.620873988631656) < 1e-9);
  assert.ok(Math.abs(measures.shoulderSlope - AutoMovieGeometryMath.atan2(0.05, 0.29 - 0.06 - 0.23 / 6) * 180 / Math.PI) < 1e-9);
  assert.ok(measures.shoulderToShoulder > arc && measures.shoulderToShoulder < 1.05 * arc);
});

it("finds the shoulder where the ray crosses a face between widely spaced vertices", () => {
  const positions = Array.from(FIGURE.positions);
  // Slide the middle vertex along each straight shoulder edge, outside
  // the 20 mm search radius. The edge still crosses the same ray.
  for (let i = 0; i < positions.length; i += 3)
    if (positions[i] === 0 && positions[i + 1] === 1.42 && Math.abs(positions[i + 2]!) === 0.29)
      positions[i] = 0.03;
  const before = measureGarmentWearer(FIGURE);
  const after = measureGarmentWearer({ ...FIGURE, positions });
  assert.ok(before.success);
  assert.ok(after.success, after.success ? "" : JSON.stringify(after.errors));
  for (const key of ["shoulderToShoulder", "shoulderSlope"] as const)
    assert.ok(Math.abs(after.value.measures[key] - before.value.measures[key]) < 1e-10);
});

it("the shoulder tape follows only the indexed surface and breaks height ties by the acromion ray", () => {
  const positions = Array.from(FIGURE.positions);
  // Two points at the same height on the left shoulder, one on the ray
  // and one 13 mm in front of it. Both lie in the 20 mm search radius.
  for (let i = 0; i < positions.length; i += 3)
    if (positions[i] === 0.08 && positions[i + 1] === 1.42 && positions[i + 2] === -0.29)
      positions[i] = 0.013;
  const reversed = positions.map((_, i) => positions[positions.length - 3 - 3 * Math.floor(i / 3) + i % 3]!);
  const indices = Array.from(FIGURE.indices, (v) => positions.length / 3 - 1 - v);
  const original = measureGarmentWearer(FIGURE);
  assert.ok(original.success);
  const { shoulderToShoulder, chest } = original.value.measures;
  // A symmetric natural cubic through both tips and the back of the neck
  // follows (3t - t^3)/2 of its rise from either tip to the centre.
  // The neck joint is 10 mm below the 1.48 m row of the 60 mm taper.
  const back = 0.06 + (0.08 - 0.06) / 6;
  const arc = 2 * Array.from({ length: 1024 }, (_, i) => {
    const t = (i + 0.5) / 1024;
    return Math.hypot(0.29, 1.5 * (1 - t * t) * Math.hypot(0.05, back)) / 1024;
  }).reduce((a, b) => a + b);
  assert.ok(Math.abs(shoulderToShoulder - arc) < 0.0001);
  for (const surface of [
    { ...FIGURE, positions }, { ...FIGURE, positions: reversed, indices },
    { ...FIGURE, positions: [...positions, 0, 1.439, -0.28] },
  ]) {
    const measured = measureGarmentWearer(surface);
    assert.ok(measured.success);
    assert.equal(measured.value.measures.shoulderToShoulder, shoulderToShoulder);
    assert.equal(measured.value.measures.chest, chest);
  }
});

it("takes the chest at the foremost skin even with a wider rib cage and a leaning spine", () => {
  const positions = Array.from(FIGURE.positions);
  // The trunk at the armpit measures 1.18 m around, still clear of the arms at 0.21 m.
  for (let i = 0; i < positions.length; i += 3)
    if (positions[i + 1] === 1.38 && Math.abs(positions[i + 2]!) === 0.17)
      positions[i + 2] = Math.sign(positions[i + 2]!) * 0.195;
  // The spine moves forward faster than the skin from 1.15 to 1.25 m.
  const joints = { ...FIGURE.joints, upperChest: { x: 0.055, y: 1.3, z: 0 } };
  const result = measureGarmentWearer({ ...FIGURE, joints, positions });
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  // At 1.25 m the rectangle is 0.32 by 0.24 m. Either adjacent 2 mm step
  // changes its perimeter by at most 2 * (0.08 + 0.06 + 0.01) / 0.2 times the step.
  const { chest } = result.value.measures;
  assert.ok(Math.abs(chest - 1.12) <= 1.5 * 0.002, String(chest));
});

it("finds the bust on a chest that recedes or stays level from the ribs to the arms", () => {
  // A slight woman's chest leans back over her belly, so the foremost skin lies at the lowest rib, some 100 mm below her bust.
  for (const lower of [0.15, 0.125]) {
    const positions = Array.from(FIGURE.positions);
    for (let i = 0; i < positions.length; i += 3) {
      if (positions[i]! <= 0) continue;
      if (positions[i + 1] === 1.05) positions[i] = lower;
      if (positions[i + 1] === 1.25) positions[i] = 0.125;
    }
    const result = measureGarmentWearer({ ...FIGURE, positions });
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    // The front bends back at 1.25 m, where the rectangle is 0.32 by 0.225 m. A step of 2 mm
    // changes its perimeter by at most 2 * (0.08 + 0.06 + 0.025) / 0.2 times the step.
    const { chest, hpsToBust, hpsToWaistFront } = result.value.measures;
    assert.ok(Math.abs(chest - 1.09) <= 1.65 * 0.002, `${chest} for 1.09`);
    // Below the bust the tape falls straight over the 200 mm to the waist.
    assert.ok(Math.abs(hpsToWaistFront - hpsToBust - 0.2) <= 0.004, `${hpsToWaistFront - hpsToBust} for 0.2`);
  }
});

it("takes the seat at the buttocks of a body whose girth grows up to its belly", () => {
  const positions = Array.from(FIGURE.positions);
  // Only the front and the sides grow. The back still stands out farthest at 0.9 m.
  for (let i = 0; i < positions.length; i += 3) {
    if (positions[i + 1] !== 1.05) continue;
    if (positions[i]! > 0) positions[i] = 0.24;
    positions[i + 2]! *= 0.18 / 0.12;
  }
  const result = measureGarmentWearer({ ...FIGURE, positions });
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  const { waist, measures } = result.value;
  // The rows of 0.34 by 0.23 m and of 0.36 by 0.33 m make the girth grow all the way.
  assert.ok(Math.abs(waist.y - measures.waistToSeat - 0.9) <= 0.002, `${waist.y - measures.waistToSeat} for 0.9`);
  assert.ok(Math.abs(measures.seat - 1.14) <= 2 * 0.12 / 0.15 * 0.002, `${measures.seat} for 1.14`);
});

it("a millimetre of projection leaves the chest tape and the lower tapes in place", () => {
  const lower = [-1, 0, 1].map((change) => {
    const shape = blocks([
      ...TRUNK.slice(0, 3),
      [1.17, 0.145, 0.125, 0.1],
      [1.25, 0.16, (125 + change) / 1000, 0.1],
      TRUNK[4]!,
    ]);
    const result = measureGarmentWearer({ ...shape, joints: FIGURE.joints });
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    const { waist, measures } = result.value;
    // The front is level within a millimetre from 1.17 to 1.25 m and then falls back by 24 to 26 in 130 mm. It leaves the line
    // between the ends of the chest at 1.25 m, where the tape is 1.09 m and 2 mm for each one of projection. A step of 2 mm
    // changes it by at most 2 * (15 + 1) / 80 times the step.
    const expected = 1.09 + change / 500;
    assert.ok(Math.abs(measures.chest - expected) <= 0.4 * 0.002, `${measures.chest} for ${expected}`);
    return [
      waist, measures.waist, measures.waistBack, measures.hips, measures.seat, measures.seatBack,
      measures.upperLeg, measures.waistToHips, measures.waistToSeat, measures.waistToSeatSide,
      measures.waistToUpperLeg, measures.crossSeam, measures.crossSeamFront,
    ];
  });
  assert.deepEqual(lower[0], lower[1]);
  assert.deepEqual(lower[2], lower[1]);
});

it("keeps the seat below the crest and the waist above it when girth increases through both", () => {
  const positions = Array.from(FIGURE.positions);
  // The hip section narrows to 0.30 by 0.18 m, then widens to 0.32 by 0.20 m.
  for (let i = 0; i < positions.length; i += 3) {
    const y = positions[i + 1]!;
    if (Math.abs(positions[i + 2]!) > 0.17 || (y !== 0.9 && y !== 1.05)) continue;
    positions[i] = Math.sign(positions[i]!) * (y === 0.9 ? 0.09 : 0.1);
    positions[i + 2] = Math.sign(positions[i + 2]!) * (y === 0.9 ? 0.15 : 0.16);
  }
  const result = measureGarmentWearer({ ...FIGURE, positions });
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  // The 975 mm crest falls between even millimetres swept up from the legs.
  // The waist sweep starts one step above it. Allow roundoff from the repeated steps.
  const { waist, measures } = result.value;
  assert.ok(Math.abs(waist.y - 0.977) < 1e-12, String(waist.y));
  assert.ok(Math.abs(waist.y - measures.waistToSeat - 0.974) < 1e-12, String(measures.waistToSeat));
  assert.ok(Math.abs(waist.y - measures.waistToHips - 0.9755) < 1e-12, String(measures.waistToHips));
});

it("lays the lengths from the shoulder along a body whose chest stands forward", () => {
  // A ridge down the sides of the neck and the shoulders puts both side neck points level with the joints.
  const positions: number[] = Array.from(FIGURE.positions);
  for (let i: number = 0; i < positions.length; i += 3)
    if (positions[i] === 0 && positions[i + 1]! >= 1.42) positions[i + 2]! *= 1.02;
  const result = measureGarmentWearer({ ...FIGURE, positions });
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  const { hpsToBust, hpsToWaistFront, hpsToWaistBack } = result.value.measures;
  const run = (...way: readonly (readonly [depth: number, y: number])[]): number => way.slice(1).reduce((sum, [depth, y], i) =>
    sum + AutoMovieGeometryMath.hypot(depth - way[i]![0], y - way[i]![1]), 0);
  // The tape first meets the skin 2 / 15 of the 0.5 between the shoulders below its start, where the depth has grown from
  // 0.08 at 1.42 towards 0.1 at 1.38. It then lies on the rows, whose slopes fall off all the way down.
  const met: number = 1.47 - 0.5 * 2 / 15;
  const depth: number = 0.08 + 0.02 * (1.42 - met) / 0.04;
  const front: number = run([0, 1.47], [depth, met], [0.1, 1.38], [0.14, 1.25]);
  const back: number = run([0, 1.47], [depth, met], [0.1, 1.38], [0.1, 1.25], [0.09, 1.05]);
  assert.ok(front > 0.22 + 0.05 && back > 0.42 + 0.04);
  assert.ok(Math.abs(hpsToBust - front) <= 0.003, `${hpsToBust} for ${front}`);
  // From the chest it hangs straight down in front, and follows the back to the waist behind.
  assert.ok(Math.abs(hpsToWaistFront - front - 0.2) <= 0.003, `${hpsToWaistFront} for ${front + 0.2}`);
  assert.ok(Math.abs(hpsToWaistBack - back) <= 0.003, `${hpsToWaistBack} for ${back}`);
});

it("a shoulder of uniform depth keeps its thirteen degree fall on both pieces of cloth", () => {
  // An upright box. Its roof is 110 mm wide on each side, with a 200 mm drop
  // from neck to armpit. The central ridge gives each tape a unique start.
  const neck: number = 1.58;
  const tip: number = neck - 0.11 * AutoMovieGeometryMath.tan(AutoMovieGeometryMath.radians(13));
  const arm: Row[] = [[0.9, 0.015, 0.04, 0.04], [1.38, 0.015, 0.04, 0.04]];
  const shape = build([
    [0.09, LEG], [-0.09, LEG], [0.1875, arm], [-0.1875, arm],
    [0, [...TRUNK.slice(0, -1), [1.38, 0.17, 0.08, 0.08]]],
    [0, [[1.38, 0.22, 0.08, 0.08], [tip, 0.22, 0.08, 0.08], [neck, 0.11, 0.08, 0.08],
      [1.59, 0.06, 0.06, 0.06], [1.8, 0.06, 0.06, 0.06]]],
  ]);
  const positions: number[] = Array.from(shape.positions);
  for (let i: number = 0; i < positions.length; i += 3)
    if (positions[i] !== 0 && positions[i + 1]! >= tip) positions[i + 2]! *= 0.995;
  const joints = {
    ...FIGURE.joints, neck: { x: 0, y: neck, z: 0 }, head: { x: 0, y: 1.7, z: 0 },
    leftUpperArm: { x: 0, y: tip, z: -0.1875 }, rightUpperArm: { x: 0, y: tip, z: 0.1875 },
    leftLowerArm: { x: 0, y: 1.1, z: -0.1875 }, rightLowerArm: { x: 0, y: 1.1, z: 0.1875 },
  };
  const result = measureGarmentWearer({ ...shape, positions, joints });
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  const { shoulderSlope, shoulderSlopeFront, shoulderSlopeBack } = result.value.measures;
  assert.ok(Math.abs(shoulderSlope - 13) < 1e-9);
  // A 2 mm level step over the 110 mm run subtends about one degree.
  for (const slope of [shoulderSlopeFront, shoulderSlopeBack]) assert.ok(Math.abs(slope - 13) < 1, String(slope));
});

it("lets a shoulder fall in flat cloth by the lengths over it, one face at a time", () => {
  // The same ridge, on a figure whose chest and back stand out by their own depths at the armpit.
  const slopesOf = (front: number, back: number): readonly [number, number] => {
    const positions: number[] = Array.from(FIGURE.positions);
    for (let i: number = 0; i < positions.length; i += 3) {
      if (positions[i] === 0 && positions[i + 1]! >= 1.42) positions[i + 2]! *= 1.02;
      if (positions[i + 1] === 1.38 && Math.abs(positions[i]!) === 0.1) positions[i] = positions[i]! > 0 ? front : -back;
    }
    const result = measureGarmentWearer({ ...FIGURE, positions });
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    return [result.value.measures.shoulderSlopeFront, result.value.measures.shoulderSlopeBack];
  };
  // Half the neck at the level of its joint, and the tip.
  const [half, tip]: [number, number] = [1.02 * (0.06 + 0.23 / 6), 1.02 * 0.29];
  const met: number = 1.47 - 0.5 * 2 / 15;
  /** How far the three lengths and the slope are from a triangle whose upper end lies outward by what the tape has on top. */
  const misses = (deep: number, degrees: number): number => {
    const depth: number = 0.08 + (deep - 0.08) * (1.42 - met) / 0.04;
    const down: number = AutoMovieGeometryMath.hypot(depth, 1.47 - met) + AutoMovieGeometryMath.hypot(deep - depth, met - 1.38);
    const seam: number = AutoMovieGeometryMath.hypot(tip - half, 0.05);
    // In projection the 40 mm drop from the tip and the 50 mm rise of the
    // shoulder together leave 90 mm between roof and armpit. The tape meets
    // the box when that gap reaches the free length. Its depth varies linearly.
    const fraction: number = (1.47 - met) / 0.09;
    const diagonal: number = AutoMovieGeometryMath.hypot(tip - half, 0.04);
    const first: number = 0.08 + fraction * (deep - 0.08);
    const over: number = AutoMovieGeometryMath.hypot(fraction * diagonal, first)
      + AutoMovieGeometryMath.hypot((1 - fraction) * diagonal, deep - first);
    const slope: number = degrees * Math.PI / 180;
    const aside: number = (down - (1.47 - 1.38)) * AutoMovieGeometryMath.sin(slope);
    const upper = { x: aside, y: Math.sqrt(down * down - aside * aside) };
    return AutoMovieGeometryMath.hypot(
      upper.x + seam * AutoMovieGeometryMath.cos(slope), upper.y - seam * AutoMovieGeometryMath.sin(slope),
    ) - over;
  };
  // A level is found to 2 mm, which the lengths take up.
  for (const [front, back] of [[0.1, 0.1], [0.1, 0.14]] as const) {
    const [one, other] = slopesOf(front, back);
    assert.ok(Math.abs(misses(front, one)) < 0.002 && Math.abs(misses(back, other)) < 0.002, `${one} and ${other}`);
  }
});

it("gives the same signed shoulder slope as the deterministic angle on rectangular necks", () => {
  // Each side starts at the vertical 60 mm half-width of the neck.
  // A tip sits 1.42 m high and farther out than the arm's 250 mm axis.
  const expected: number[] = [];
  const actual: number[] = [];
  // Independent angles in degrees for an 80 mm drop from the same neck.
  for (const [half, degrees] of [
    [0.265, 21.31791227546155], [0.28125, 19.879074353857856],
    [0.29, 19.17900802581072], [0.3125, 17.579851426655287],
    [0.3375, 16.081651956813706],
  ] as const) {
    const neck = { ...FIGURE.joints.neck!, y: 1.5 };
    const positions = Array.from(FIGURE.positions);
    for (let offset = 0; offset < positions.length; offset += 3)
      if (positions[offset + 1] === 1.42 && Math.abs(positions[offset + 2]!) === 0.29)
        positions[offset + 2] = Math.sign(positions[offset + 2]!) * half;
    const result = measureGarmentWearer({ ...FIGURE, positions, joints: { ...FIGURE.joints, neck } });
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    assert.ok(Math.abs(result.value.measures.shoulderSlope - degrees) < 1e-9);
    actual.push(result.value.measures.shoulderSlope);
    expected.push(AutoMovieGeometryMath.atan2(neck.y - 1.42, half - 0.06) * 180 / Math.PI);
  }
  assert.deepEqual(actual, expected);
});

it("refuses a figure without a joint or with an arm against the trunk", () => {
  const { leftUpperLeg: _, ...joints } = FIGURE.joints;
  const missing = measureGarmentWearer({ ...FIGURE, joints });
  assert.ok(!missing.success);
  assert.equal(missing.errors[0]!.path, "joints.leftUpperLeg");
  const inside = measureGarmentWearer({
    ...FIGURE,
    joints: { ...FIGURE.joints, leftLowerArm: FIGURE.joints.chest!, leftUpperArm: FIGURE.joints.neck! },
  });
  assert.ok(!inside.success);
  assert.equal(inside.errors[0]!.path, "armpit");
});

it("measures touching thighs and the crumbs of a fold as it measures the same body without them", () => {
  const plain = measureGarmentWearer(FIGURE);
  assert.ok(plain.success);
  // One outline around both thighs below the crotch, and a crumb nearer to the left
  // leg's line than the middle of the trunk is.
  const touching = build([
    [0, [[0.6, 0.18, 0.08, 0.08], [0.75, 0.18, 0.08, 0.08]]],
    [0.05, [[0.81, 0.002, 0.002, 0.002], [0.89, 0.002, 0.002, 0.002]]],
  ]);
  const base: number = FIGURE.positions.length / 3;
  const measured = measureGarmentWearer({
    ...FIGURE, positions: [...Array.from(FIGURE.positions), ...Array.from(touching.positions)],
    indices: [...Array.from(FIGURE.indices), ...Array.from(touching.indices, (i) => base + i)],
  });
  assert.ok(measured.success, JSON.stringify(measured));
  const { upperLeg, waistToUpperLeg, ...rest } = measured.value.measures;
  const { upperLeg: thigh, waistToUpperLeg: below, ...expected } = plain.value.measures;
  assert.deepEqual(rest, expected);
  // The fullest thigh is taken where a tape still goes around it: 0.79 and not 0.7.
  assert.ok(upperLeg > 0.55 && upperLeg < thigh);
  assert.ok(waistToUpperLeg < below);
});

it("measures thighs that touch from the knees up at the crotch", () => {
  const plain = measureGarmentWearer(FIGURE);
  assert.ok(plain.success);
  // One outline around both thighs at every level between the knees and the crotch, which is found at 0.798.
  const touching = build([[0, [[0.44, 0.18, 0.08, 0.08], [0.7975, 0.18, 0.08, 0.08]]]]);
  const base: number = FIGURE.positions.length / 3;
  const measured = measureGarmentWearer({
    ...FIGURE, positions: [...Array.from(FIGURE.positions), ...Array.from(touching.positions)],
    indices: [...Array.from(FIGURE.indices), ...Array.from(touching.indices, (i) => base + i)],
  });
  assert.ok(measured.success, JSON.stringify(measured));
  const { upperLeg, waistToUpperLeg, ...rest } = measured.value.measures;
  const { upperLeg: _, waistToUpperLeg: __, ...expected } = plain.value.measures;
  assert.deepEqual(rest, expected);
  // The leg narrows from 0.08 at 0.7 to 0.07 at 0.8, and a square has eight times its half.
  assert.ok(Math.abs(upperLeg - 8 * 0.0702) < 1e-9, `${upperLeg}`);
  assert.ok(Math.abs(waistToUpperLeg - (measured.value.waist.y - 0.798)) < 1e-9, `${waistToUpperLeg}`);
});

it("joins the cross seam in the middle of the median plane where the buttocks lie behind it", () => {
  // The trunk's middle behind is hollow, so its edges beside the middle lie farther back.
  const positions = Array.from(FIGURE.positions);
  for (let i = 0; i < positions.length; i += 3)
    if (positions[i + 1] === 0.8 && positions[i + 2] === 0 && positions[i] === -0.08) positions[i] = -0.02;
  const result = measureGarmentWearer({ ...FIGURE, positions });
  assert.ok(result.success, JSON.stringify(result));
  // From 0.08 before the joints to midway between that and 0.02 behind them.
  const expected: number = (Math.sqrt(15 * 15 + 1) + Math.sqrt(10 * 10 + 1) + 5) / 100;
  const { crossSeamFront } = result.value.measures;
  assert.ok(Math.abs(crossSeamFront - expected) <= 0.006, `${crossSeamFront} for ${expected}`);
});

it("ends the cross seam on the joined side when a trace step lands between separate legs", () => {
  const positions = Array.from(FIGURE.positions);
  for (let i = 1; i < positions.length; i += 3)
    if (positions[i] === 0.8) positions[i] = 0.80125;
  const result = measureGarmentWearer({ ...FIGURE, positions });
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  assert.ok(result.value.measures.crossSeam > result.value.measures.crossSeamFront);
});

/** The figure with every height moved. */
function moved(height: (y: number) => number, scale: number = 1): IAutoMovieGarmentWearer {
  return {
    ...FIGURE,
    positions: Array.from(FIGURE.positions, (value, i) => scale * (i % 3 === 1 ? height(value) : value)),
    joints: Object.fromEntries(Object.entries(FIGURE.joints as Record<string, IAutoMovieVector3>).map(([name, { x, y, z }]): [string, IAutoMovieVector3] =>
      [name, { x: scale * x, y: scale * height(y), z: scale * z }])),
  };
}

it("measures one trunk alike on short and on long legs", () => {
  const [short, long] = [0.7, 1].map((leg) => {
    const result = measureGarmentWearer(moved((y) => y < 0.8 ? y * leg / 0.8 : y - 0.8 + leg));
    if (!result.success) assert.fail(JSON.stringify(result.errors));
    return result.value.measures;
  });
  for (const name of ["waist", "seat", "chest"] as const)
    assert.ok(Math.abs(short![name] - long![name]) < 0.001, `${name}: ${short![name]} and ${long![name]}`);
});

it("finds a child's waist between its hip bone and its ribs", () => {
  const scale: number = 1 / 1.8;
  const result = measureGarmentWearer(moved((y) => y, scale));
  if (!result.success) assert.fail(JSON.stringify(result.errors));
  // The narrowest row of the figure stands at 1.05 m of its 1.8 m.
  assert.ok(Math.abs(result.value.waist.y - 1.05 * scale) < 0.003, `${result.value.waist.y}`);
});
