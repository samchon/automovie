import { AutoMovieGeometryLoftAssembly } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieHumanParameters } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { humanApproximation } from "../../test/skin-rig/humanApproximation";
import { HUMAN_CAST } from "../../../executable/capture/people/HUMAN_CAST";
import { HUMAN_MEASURE_PLANES } from "../../measure-landmarks/HUMAN_MEASURE_PLANES";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import type { IHumanTestBody } from "../../test/skin-rig/IHumanTestBody";
import type { IHumanTestHip } from "../../test/skin-rig/IHumanTestHip";
import { drawHumanTestBody } from "../../test/skin-rig/drawHumanTestBody";
import { readHumanOutlineRadii } from "../../test/skin-rig/readHumanOutlineRadii";
import { readHumanOutlineSupport } from "../../test/skin-rig/readHumanOutlineSupport";
import { readHumanSkinFlat } from "../../test/skin-rig/readHumanSkinFlat";
import { readHumanSkinLevel } from "../../test/skin-rig/readHumanSkinLevel";
import { readHumanTestHip } from "../../test/skin-rig/readHumanTestHip";
import { tellHumanTestHip } from "../../test/skin-rig/tellHumanTestHip";
import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { sliceHumanSkin } from "./sliceHumanSkin";
import { tapeHumanPoints } from "./tapeHumanPoints";

const PEOPLE: readonly (readonly [string, IAutoMovieHumanParameters])[] = [
  ...(["averageWoman", "averageMan", "largeMan", "heavyMan", "child"] as const).map((name) => [name, HUMAN_TEST_PEOPLE[name].params] as const),
  // A slight and a heavy woman of one stature, an old man, and the young of 8 and 14 years.
  ...["hana", "imani", "oscar", "eli", "alex"].map((name) => [name, HUMAN_CAST[name]!.parameters] as const),
];

/**
 * Least radius of the inner half of the outline round a thigh as a share of the least one of an ellipse of the same breadth and depth. Own:
 * the thighs of a heavy man, which press on each other, turn beside that flat side with 0.53. The ridge beside the groin had 0.4 and less.
 */
const LEAST: number = 0.5;

/** Length of the outline over which its slope is taken, in millimetres. */
const SPAN: number = 10;
/** Change of the slope over that length on a skin with a radius of 30 mm. A sharper turn shows as an edge. */
const EDGE: number = SPAN / 30;

const bodies = new Map<IAutoMovieHumanParameters, IHumanTestBody>();
afterAll(() => bodies.clear());

function standingHip(params: IAutoMovieHumanParameters): IHumanTestBody {
  const found = bodies.get(params);
  if (found) return found;
  const body = drawHumanTestBody(params, undefined, "leg");
  bodies.set(params, body);
  return body;
}

test.each([1, 2])("each of %d hips shares one drawing between its levels and outlines", (count): void => {
  const people = PEOPLE.slice(0, count);
  const drawings = new Set(people.map(([, params]) => standingHip(params)));
  for (const [, params] of people.reverse()) drawings.add(standingHip(params));
  assert.equal(drawings.size, count);
});

test.each(["caio", "jun", "kojo"])("the seat and upper thigh of %s meet their tapes at the stated heights", (name): void => {
  const { body, joints, sketches: { leg, trunk, "leg.right": other } } = standingHip(HUMAN_CAST[name]!.parameters);
  assert.ok(leg && trunk);
  // The seat includes both thighs. The single-leg tape goes round the
  // fold or the crotch, whichever is lower, even if a higher cut is wider.
  const seat = sliceHumanSkin(body.buttockHeight, [trunk.rows, leg.rows], [other?.rows ?? leg.rows]);
  const fold = Math.min(body.glutealFurrowHeight, joints.leftFoot![1] + body.inseam);
  const thigh = sliceHumanSkin(fold, [leg.rows], []);
  for (const [section, asked] of [[seat, body.hipCircumference], [thigh, body.thighCircumference]] as const) {
    const drawn = tapeHumanPoints(section);
    assert.ok(humanApproximation.size(drawn, asked), `${drawn} for ${asked}`);
  }
});

test.each(["luiza", "karim", "oscar"])("the front of %s descends onto the thigh without a shelf before joining", (name): void => {
  const { body, joints, sketches: { leg, trunk } } = standingHip(HUMAN_CAST[name]!.parameters);
  assert.ok(leg && trunk);
  const height: number = HUMAN_MEASURE_PLANES.thighCircumference({ joints }, body).point[1];
  const tape: number = tapeHumanPoints(sliceHumanSkin(height, [leg.rows], []));
  assert.ok(humanApproximation.size(tape, body.thighCircumference), `${tape} for ${body.thighCircumference}`);
  // The supporting column changes from the middle of the trunk to the
  // thigh. Neither part alone measures the turn across that change.
  for (const degrees of [-90, -45, 0, 45, 90]) {
    const cuts = Array.from({ length: 13 }, (_, i) => {
      const y: number = body.buttockHeight + (3 - i) * SPAN;
      const hit = readHumanOutlineSupport({ trunk, leg }, y, degrees)[0]!;
      return { y, owner: hit.owner, reach: hit.reach };
    });
    for (let i: number = 1; i + 1 < cuts.length; ++i) {
      const change: number = (cuts[i - 1]!.reach - 2 * cuts[i]!.reach + cuts[i + 1]!.reach) / SPAN;
      assert.ok(Math.abs(change) <= EDGE, `${degrees} degrees, ${change} at ${cuts[i]!.y}, ${JSON.stringify(cuts)}`);
    }
  }
});

/**
 * Turn at the seat of a smooth skin that takes half of the hip down to the thigh. The heavier a person
 * and the closer the fold lies under the seat, the sharper the stated girths themselves make it.
 */
function turnOf({ joints, body }: IHumanTestBody): number {
  const drop: number = body.hipBreadth / 2 * (1 - body.thighCircumference / (body.hipCircumference / 2 + body.buttockDepth));
  const share: number = SPAN / (body.buttockHeight - HUMAN_MEASURE_PLANES.thighCircumference({ joints }, body).point[1]);
  // It bends evenly to halfway and back again, and over the seat as much as under it.
  return 4 * drop * share * share / SPAN;
}

test.each(["averageWoman", "averageMan"] as const)("the thighs of %s are round inside and no flat faces", (name): void => {
  const { body, joints, sketches: { leg } }: IHumanTestBody = standingHip(HUMAN_TEST_PEOPLE[name].params);
  const [, fold]: AutoMovieVector3Tuple = HUMAN_MEASURE_PLANES.thighCircumference({ joints }, body).point;
  for (const level of [fold, fold - 20, fold - 40, fold - 60]) {
    const points = sliceHumanSkin(level, [leg!.rows], []);
    const [across, along]: number[] = [0, 1].map((axis) => Math.max(...points.map((point) => point[axis]!)) - Math.min(...points.map((point) => point[axis]!)));
    // That of an ellipse of the same breadth and depth. Own: the adductors may fill the inner side by half as much again. A flat face has three times as much.
    const round: number = along! * Math.sqrt(4 / across!);
    assert.ok(readHumanSkinFlat(points) < 1.5 * round, `${readHumanSkinFlat(points).toFixed(1)} for ${round.toFixed(1)} at ${level.toFixed(0)}, ${across!.toFixed(1)} by ${along!.toFixed(1)}`);
  }
});

test.each(["averageWoman", "averageMan", "smallWoman", "largeMan", "heavyMan"] as const)("the upper thigh of %s is an oval without a ridge beside the groin", (name): void => {
  const { body, joints, sketches: { leg } }: IHumanTestBody = standingHip(HUMAN_TEST_PEOPLE[name].params);
  const [, fold]: AutoMovieVector3Tuple = HUMAN_MEASURE_PLANES.thighCircumference({ joints }, body).point;
  const knee: number = joints.leftLowerLeg![1];
  const rows = leg!.rows.filter(([point]) => point![1] <= fold && point![1] >= (fold + knee) / 2);
  assert.ok(rows.length > 5);
  const edges: string[] = rows.flatMap((row) => {
    const { ellipse, radii } = readHumanOutlineRadii(row);
    const sides: number[] = row.map(([left]) => left);
    // The outer half comes down from the hip with the roundness of its sides.
    const middle: number = (Math.min(...sides) + Math.max(...sides)) / 2;
    return radii.flatMap((radius, i) => (sides[i]! < middle && radius < LEAST * ellipse
      ? [`${radius.toFixed(0)} for ${(LEAST * ellipse).toFixed(0)} at ${row[i]!.map((one) => one.toFixed(0)).join(" ")}`]
      : []));
  });
  assert.deepEqual(edges, []);
});

describe.each(["averageWoman", "averageMan", "smallWoman", "largeMan"] as const)("the seat of %s", (name): void => {
  let drawn: ReturnType<typeof readSeat> | undefined;
  afterAll((): void => {
    drawn = undefined;
  });
  /** The same drawing for each case: half the hip breadth, and the skin so many millimetres over the seat. */
  const seatOf = (): ReturnType<typeof readSeat> => {
    drawn ??= readSeat(HUMAN_TEST_PEOPLE[name].params);
    return drawn;
  };

  test("has two masses with the cleft between them", (): void => {
    const { half, over } = seatOf();
    // Own: the cleft lies as deep as a sixth of half the hip breadth, and it is still half as deep 40 mm higher up, on the sacrum.
    const deepAt = (height: number): number => over(height).at(0)[0] - Math.min(...[0.2, 0.3, 0.4, 0.5].map((share) => over(height).at(share * half)[0]));
    assert.ok(deepAt(0) > half / 6, `${deepAt(0).toFixed(1)} for ${(half / 6).toFixed(1)}`);
    assert.ok(deepAt(40) > deepAt(0) / 2, `${deepAt(40).toFixed(1)} for ${deepAt(0).toFixed(1)}`);
  });

  test("has a fold that runs out before the outer side", (): void => {
    const { half, fold, over } = seatOf();
    const goesIn = (share: number): number => over(fold).at(share * half)[0] - over(0).at(share * half)[0];
    // Own: outside less than two fifths of the way in that the inner third has. A level fold across the whole thigh has more than half.
    assert.ok(goesIn(0.8) < 0.4 * goesIn(0.35), `${goesIn(0.8).toFixed(1)} for ${goesIn(0.35).toFixed(1)}`);
  });

  test("runs out into the thigh without a corner at its side", (): void => {
    const { fold, over } = seatOf();
    const slopes: number[] = Array.from({ length: Math.floor(-fold / SPAN) }, (_, i) => over(-(i + 1) * SPAN).outside - over(-i * SPAN).outside);
    // Own: the line that is upright at the seat turns out under it in a corner, so it leaves the seat at a third of its greatest slope.
    assert.ok((over(-SPAN / 2).outside - over(SPAN / 2).outside) > Math.max(...slopes) / 3, slopes.map((one) => one.toFixed(1)).join());
  });

  test("hangs down before the pubis and does not turn under at once", (): void => {
    const { crotch, over } = seatOf();
    const back: number = over(0).at(0)[1] - over(crotch / 2).at(0)[1];
    // Own: over the upper half of its way to the crotch the front goes back by less than half as much as down.
    assert.ok(back < -crotch / 4, `${back.toFixed(1)} on ${(-crotch / 2).toFixed(1)}`);
  });
});

/** Draw one person's hip. The fold and the crotch count from the seat, in millimetres upwards. */
function readSeat(params: IAutoMovieHumanParameters): {
  readonly half: number; readonly fold: number; readonly crotch: number; readonly over: (height: number) => ReturnType<typeof readHumanSkinLevel>;
} {
  const { body, joints, sketches: { trunk, leg } }: IHumanTestBody = standingHip(params);
  const levels = new Map<number, ReturnType<typeof readHumanSkinLevel>>();
  return {
    half: body.hipBreadth / 2,
    fold: HUMAN_MEASURE_PLANES.thighCircumference({ joints }, body).point[1] - body.buttockHeight,
    crotch: joints.leftFoot![1] + body.inseam - body.buttockHeight,
    over: (height) => {
      const found = levels.get(height);
      if (found) return found;
      const level = readHumanSkinLevel([trunk!.rows, leg!.rows], body.buttockHeight + height);
      levels.set(height, level);
      return level;
    },
  };
}

describe.each(PEOPLE)("the hip of %s", (_, params): void => {
  // All cases read the same drawing.
  let hip: IHumanTestHip | undefined;
  const distances = new Map<IHumanSkinSketch, ReturnType<typeof AutoMovieGeometryLoftAssembly.prepareDistance>>();
  afterAll((): void => {
    hip = undefined;
    distances.clear();
  });
  const drawBody = (): IHumanTestBody => standingHip(params);
  const distanceOf = (part: IHumanSkinSketch) => {
    const found = distances.get(part);
    if (found) return found;
    const distance = AutoMovieGeometryLoftAssembly.prepareDistance(part);
    distances.set(part, distance);
    return distance;
  };
  const drawOnce = (): readonly [IHumanTestBody, IHumanTestHip] => {
    const body: IHumanTestBody = drawBody();
    hip ??= readHumanTestHip(body);
    return [body, hip];
  };

  test("stands out farthest behind at the height of the seat", (): void => {
    const [body, hip] = drawOnce();
    const { buttockHeight } = body.body;
    if (!humanApproximation.size(hip.seat, buttockHeight)) assert.fail(tellHumanTestHip(body, hip));
  });

  test("runs from the waist into the thigh without an edge", (): void => {
    const [body, hip] = drawOnce();
    const seat: number = Math.max(EDGE, turnOf(body));
    const failed = hip.turns.filter(({ level, change }) => Math.abs(change) > (Math.abs(level - hip.seat) > SPAN ? EDGE : seat));
    const edges = failed.map(({ line, level, change }) => `${change.toFixed(3)} at ${level.toFixed(0)}, ${line} degrees`);
    const supports = failed.map(({ line, level }) => {
      const right: boolean = line > 90;
      const { trunk, leg, "leg.right": other } = body.sketches;
      return [line, ...[level - SPAN, level, level + SPAN].map((y) =>
        [y, readHumanOutlineSupport({ trunk: trunk!, leg: right ? other! : leg! }, y, right ? 180 - line : line, right)])];
    });
    assert.deepEqual(edges, [], edges.length ? `${edges.join(", ")}\nOutline ${JSON.stringify(supports)}\n${tellHumanTestHip(body, hip)}` : undefined);
  });

  test("the smooth pelvic floor faces down from the crotch to its first ring", (): void => {
    const { sketches: { trunk } } = drawBody();
    assert.ok(trunk?.start);
    // The drawn fan can face down even when its cubic folds back near the pole.
    // Sample twice as many bearings as the drawing along the closing span.
    const columns: number = 2 * trunk.rows[0]!.length;
    const levels: number = 12;
    const charts = new Float64Array(2 * columns * levels);
    for (let i = 0; i < columns * levels; ++i) {
      charts[2 * i] = (1 + Math.floor(i / columns)) / levels - 1;
      charts[2 * i + 1] = (i % columns) / columns;
    }
    const xyz: Float64Array = AutoMovieGeometryLoftAssembly.sample(trunk, charts);
    const x = (i: number): number => i < 0 ? trunk.start![0] : xyz[3 * i]!;
    const z = (i: number): number => i < 0 ? trunk.start![2] : xyz[3 * i + 2]!;
    const down = (a: number, b: number, c: number): boolean =>
      (x(a) - x(c)) * (z(b) - z(c)) > (x(b) - x(c)) * (z(a) - z(c));
    for (let i = 0; i < columns * levels; ++i) {
      const j: number = (i + 1) % columns ? i + 1 : i + 1 - columns;
      if (down(i, j, i - columns) && (i < columns || down(i - columns, j, j - columns))) continue;
      assert.fail(`floor doubles back at station ${charts[2 * i]}, turn ${charts[2 * i + 1]}`);
    }
  });

  test("ends inside both thighs and not as a blade in the gap between them", (): void => {
    const { sketches: { trunk, leg, "leg.right": right } } = drawBody();
    const leftDepth = distanceOf(leg!);
    const rightDepth = right && right !== leg ? distanceOf(right) : leftDepth;
    for (const side of [1, -1]) {
      const widest = trunk!.rows[0]!.reduce((best, point) => side * point[0] > side * best[0] ? point : best);
      const depth: number = (side === 1 ? leftDepth : rightDepth)([side * widest[0], widest[1], widest[2]]);
      const blend: number = 0.1836 * (side === 1 ? leg! : (right ?? leg)!).half!;
      assert.ok(depth < -0.8 * blend, `side ${side} depth ${depth} at ${widest} for a join of ${blend}`);
    }
  });

  test("has only the thighs for its skin beside the floor below the seat", (): void => {
    const { body: { buttockHeight }, sketches: { trunk, leg, "leg.right": right } } = drawBody();
    const shallow: string[] = [];
    const end: number = Math.min(...trunk!.rows.flat().map(([, y]) => y));
    let read: number = 0;
    for (const side of [1, -1]) {
      const own = side === 1 ? leg! : (right ?? leg)!;
      const depthOf = distanceOf(own);
      const blend: number = 0.1836 * own.half!;
      // Nearer to the skin than the two are joined, the end of the trunk lifts the thigh in a step round the hip.
      // It leaves the seat evenly, so it has gone that deep a third of a thigh's radius lower. The thighs of a heavy person are wide and
      // the crotch is close under the seat, so there the last quarter of the way to it counts.
      const deep: number = Math.max(buttockHeight - own.half! / 3, end + (buttockHeight - end) / 4);
      for (const row of trunk!.rows) for (const [x, y, z] of row) {
        if (y > deep || side * x < 3 * blend) continue;
        ++read;
        const depth: number = -depthOf([side * x, y, z]);
        if (depth < blend) shallow.push(`${depth.toFixed(1)} for ${blend.toFixed(1)} at ${[x, y, z].map((one) => one.toFixed(0)).join(", ")}`);
      }
    }
    assert.ok(read > 0);
    assert.deepEqual(shallow, []);
  });

  test("has its girth, breadth and depth at the seat", (): void => {
    const [body, hip] = drawOnce();
    const { hipCircumference, hipBreadth, buttockDepth } = body.body;
    const wrong: string[] = [hipCircumference, hipBreadth, buttockDepth].flatMap((asked, i) =>
      (!humanApproximation.size(hip.sizes[i]!, asked) ? [`${["girth", "breadth", "depth"][i]} ${(hip.sizes[i]! - asked).toFixed(1)}`] : []));
    assert.deepEqual(wrong, [], wrong.length ? tellHumanTestHip(body, hip) : undefined);
  });
});
