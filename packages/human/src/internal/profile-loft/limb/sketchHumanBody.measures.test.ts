import assert from "node:assert/strict";

import { AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieConstructionDiagnostic,
  IAutoMovieHumanBodyMeasures,
  IAutoMovieHumanParameters,
} from "@automovie/interface";
import { afterAll, describe, test } from "vitest";

import { humanApproximation } from "../../test/skin-rig/humanApproximation";
import { HUMAN_CAST } from "../../../executable/capture/people/HUMAN_CAST";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { humanHeadAnatomyResolve } from "../../head/head-anatomy/humanHeadAnatomyResolve";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { perturbHumanSurvey } from "../../test/people/perturbHumanSurvey";
import { compareHumanSketchMeasures } from "../../test/skin-rig/compareHumanSketchMeasures";
import { flankHumanRibs } from "../../test/skin-rig/flankHumanRibs";
import { readHumanHip } from "../../test/skin-rig/readHumanHip";
import { readHumanOutlineSupport } from "../../test/skin-rig/readHumanOutlineSupport";
import { readHumanSketchLandmarks } from "../../test/skin-rig/readHumanSketchLandmarks";
import { readHumanSkinMeasures } from "../../test/skin-rig/readHumanSkinMeasures";
import { triangulateHumanSketches } from "../../test/skin-rig/triangulateHumanSketches";
import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { reflectHumanJoints } from "../reflectHumanJoints";
import { selectHumanLimbs } from "../limb/selectHumanLimbs";
import { floorHumanChin } from "../face/floorHumanChin";
import { sketchHumanSkin } from "../sketchHumanSkin";
import { drawHumanArms } from "./drawHumanArms";
import { layHumanTrunk } from "./layHumanTrunk";
import { prepareHumanBodyDrawing } from "./prepareHumanBodyDrawing";
import { sketchHumanFoot } from "./sketchHumanFoot";
import { sketchHumanHand } from "./sketchHumanHand";
import { sliceHumanSkin } from "./sliceHumanSkin";
import { tapeHumanPoints } from "./tapeHumanPoints";

// Read the actual row edges before neighbouring parts are joined. A tape
// round an oblique arm has to lie in the plane across its long axis.
function tape(
  rows: readonly (readonly AutoMovieVector3Tuple[])[],
  centre: AutoMovieVector3Tuple,
  axis: AutoMovieVector3Tuple,
): number {
  const side = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.cross(axis, [0, 0, 1]))!;
  const front = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.cross(side, axis))!;
  const cut: [number, number][] = [];
  const edge = (a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple): void => {
    const low = AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(a, centre), axis);
    const high = AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(b, centre), axis);
    if ((low < 0) === (high < 0)) return;
    const point = AutoMovieGeometrySolidVector.add(a, AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.sub(b, a), low / (low - high)));
    cut.push([AutoMovieGeometrySolidVector.dot(point, side), AutoMovieGeometrySolidVector.dot(point, front)]);
  };
  rows.forEach((row, i) => row.forEach((point, j) => {
    edge(point, row[(j + 1) % row.length]!);
    if (i) edge(point, rows[i - 1]![j]!);
  }));
  assert.ok(cut.length >= 3);
  return tapeHumanPoints(cut);
}

const PEOPLE = ["child", "averageWoman", "largeMan"] as const;

type Edge = readonly [AutoMovieVector3Tuple, AutoMovieVector3Tuple];

/** Every edge of a closed, triangulated sketch, exactly once. */
function edges({ rows, start, end }: IHumanSkinSketch, flip: boolean): Edge[] {
  assert.ok(start && end);
  const edges: Edge[] = [];
  rows.forEach((row, i) => row.forEach((a, j) => {
    const k = (j + 1) % row.length;
    const b = row[k]!;
    edges.push([a, b], [a, i === 0 ? start : rows[i - 1]![j]!]);
    if (i > 0) edges.push(flip ? [a, rows[i - 1]![k]!] : [b, rows[i - 1]![j]!]);
    if (i + 1 === rows.length) edges.push([a, end]);
  }));
  return edges;
}

/** Heights on the median, including edges in the plane and both ends of a chord. */
function floorOf(edges: readonly Edge[]): number {
  let bottom = Infinity;
  for (const [a, b] of edges) {
    if (a[0] === 0) bottom = Math.min(bottom, a[1]);
    if (b[0] === 0) bottom = Math.min(bottom, b[1]);
    if (a[0] * b[0] < 0)
      bottom = Math.min(bottom, a[1] + (b[1] - a[1]) * a[0] / (a[0] - b[0]));
  }
  return bottom;
}

// Between consecutive vertex heights the cut points are affine in height.
// Each projected width is convex there, hence so is the taut perimeter by
// Cauchy's formula (https://arxiv.org/abs/1604.05815, Theorem 1). On the
// isolated calf the largest tape occurs at an endpoint of such an interval.
function belly(edges: readonly Edge[], ankle: number, knee: number, target: number) {
  const grid = (a: number, b: number): number[] =>
    Array.from({ length: 49 }, (_, i) => a + (b - a) * i / 48);
  const ordered = edges.map(([a, b]): Edge => a[1] < b[1] ? [a, b] : [b, a])
    .filter(([a, b]) => a[1] <= knee && b[1] >= ankle)
    .sort(([a], [b]) => a[1] - b[1]);
  function read(levels: number[]) {
    const active = new Set<Edge>();
    let next = 0;
    return levels.map((y) => {
      while (next < ordered.length && ordered[next]![0][1] <= y) active.add(ordered[next++]!);
      const points: [number, number][] = [];
      for (const edge of active) {
        const [a, b] = edge;
        if (b[1] < y) active.delete(edge);
        else if (b[1] === a[1]) points.push([a[0], a[2]], [b[0], b[2]]);
        else {
          const t = (y - a[1]) / (b[1] - a[1]);
          points.push([a[0] + t * (b[0] - a[0]), a[2] + t * (b[2] - a[2])]);
        }
      }
      assert.ok(points.length >= 3);
      return { y, girth: tapeHumanPoints(points) };
    });
  }
  const sub = read(grid(ankle + (knee - ankle) * 0.7, knee))
    .reduce((a, b) => a.girth <= b.girth ? a : b).y;
  const sampled = read(grid(ankle, sub)).reduce((a, b) => a.girth >= b.girth ? a : b);
  const events = new Set([ankle, sub]);
  for (const edge of ordered)
    for (const [, y] of edge) if (y > ankle && y < sub) events.add(y);
  const peak = read([...events].sort((a, b) => a - b)).reduce((a, b) => a.girth >= b.girth ? a : b);
  return { sampled, peak, asked: read([target])[0]! };
}

function lower({ joints, stated, sketches: { leg, trunk } }: ReturnType<typeof draw>): void {
  assert.ok(leg && trunk && trunk.start);
  const ankle = joints.leftFoot![1];
  const knee = joints.leftLowerLeg![1];
  const target = ankle + stated.inseam;
  const misses: string[] = [];
  for (const flip of [false, true]) {
    const side = edges(leg, flip);
    const firstLeg = floorOf(side);
    const firstTrunk = floorOf(edges(trunk, flip));
    const firstRow = Math.min(...trunk.rows[0]!.filter(([x]) => x === 0).map(([, y]) => y));
    const floor = Math.min(firstLeg, firstTrunk);
    if (!humanApproximation.position([0, floor, 0], [0, target, 0], stated.inseam))
      misses.push(`inseam ${floor - target} mm: leg ${firstLeg - target}, trunk ${firstTrunk - target}, cap ${trunk.start[1] - target}, row ${firstRow - target}`);
    // The sampled levels lie farther apart than the budget of the height, so
    // they only check that the exact peak is one.
    const { sampled, peak, asked } = belly(side, ankle, knee, stated.calfHeight);
    assert.ok(peak.girth >= sampled.girth);
    const height = peak.y - stated.calfHeight;
    const size = peak.girth - stated.calfCircumference;
    if (!humanApproximation.size(peak.y, stated.calfHeight) || !humanApproximation.size(peak.girth, stated.calfCircumference))
      misses.push(`calf height ${height}, girth ${size}, girth at requested height ${asked.girth - stated.calfCircumference}`);
  }
  assert.deepEqual(misses, []);
}

/** The person's own survey, or one whose sizes all differ from it. */
const SURVEYS = ["as surveyed", "with altered sizes"] as const;
/** A boy of 8, a girl of 10 and a boy of 14 years, each by the sizes that they state themselves. */
const MINORS = ["eli", "mai", "alex"] as const;
type Name = (typeof PEOPLE | typeof MINORS)[number];
const CASES: readonly (readonly [Name, (typeof SURVEYS)[number]])[] = [
  ...PEOPLE.flatMap((name) => SURVEYS.map((survey) => [name, survey] as const)),
  ...MINORS.map((name) => [name, "as surveyed"] as const),
];

/** The tests for one fixed person and survey share just that drawing. */
describe.each(CASES)("%s %s", (name, survey): void => {
  let drawing: ReturnType<typeof draw> | undefined;
  const layout = (): ReturnType<typeof draw> => drawing ??= draw(name, survey);
  afterAll((): void => {
    drawing = undefined;
  });
  test(`the survey reaches its landmarks before joining the sketches on ${name} ${survey}`, (): void => landmarks(layout()));
  test(`the same survey tapes crossed section rows in either direction on ${name} ${survey}`, (): void => crossings(layout()));
  if (survey === "with altered sizes") {
    test(`the lower trunk and both calf tapes agree with the survey on ${name}`, (): void => lower(layout()));
    test(`the stated back arc and both wrist axes reach the drawing independently on ${name}`, (): void => independent(layout()));
  }
});

function draw(name: Name, survey: (typeof SURVEYS)[number]) {
  const params: IAutoMovieHumanParameters = name === "eli" || name === "mai" || name === "alex"
    ? HUMAN_CAST[name]!.parameters : HUMAN_TEST_PEOPLE[name].params;
  // The same simultaneous changes as the final surface test. A single
  // edit cannot detect a later constraint overwriting an earlier fit.
  const stated: IAutoMovieHumanBodyMeasures = survey === "as surveyed"
    ? humanBodyAnatomyResolve(params) : perturbHumanSurvey(params);
  const person = { ...params, body: { ...params.body, anatomy: stated } };
  const joints = humanCanonicalJointsOf(person);
  const body: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(person);
  const head: ReturnType<typeof humanHeadAnatomyResolve> = humanHeadAnatomyResolve(person, body);
  // Keep the actual shoulder fit for the wrist comparison below. A
  // different shoulder would change the rows even with an identical wrist.
  let ridge: Parameters<typeof drawHumanArms>[0]["ridge"];
  const readArms: drawHumanArms.Read = (input) => {
    ridge = input.ridge;
    return drawHumanArms(input);
  };
  const skin = sketchHumanSkin(joints, body, head, undefined, undefined, undefined, undefined, undefined, readArms);
  return { joints, body, stated, chin: floorHumanChin(joints.leftEye!, body, head), ...skin, ridge };
}

function landmarks({ joints, stated, sketches, notes }: ReturnType<typeof draw>): void {
  const { arm, trunk } = sketches;
  assert.ok(arm && trunk);
  const { hips, right, seat, waist, highHip } = readHumanSketchLandmarks(sketches, joints, stated);
  const delta = AutoMovieGeometrySolidVector.sub(joints.leftLowerArm!, joints.leftUpperArm!);
  // The armpit's height is taken with a hanging arm, so it lies that far down the bone of a raised one.
  const top = AutoMovieGeometrySolidVector.add(joints.leftUpperArm!, AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.unit(delta)!, joints.leftUpperArm![1] - stated.axillaHeight));
  // Integrate the back of the trunk only where it crosses this interval.
  let back = 0;
  let statedBack = 0;
  for (let i = 1; i < trunk.rows.length; ++i) {
    const a = trunk.rows[i - 1]![0]!;
    const b = trunk.rows[i]![0]!;
    const above = Math.min(Math.max(a[1], b[1]), stated.cervicaleHeight);
    const below = Math.max(Math.min(a[1], b[1]), waist.y);
    if (above > below) back += AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(b, a)) * (above - below) / Math.abs(b[1] - a[1]);
    const low = Math.max(Math.min(a[1], b[1]), stated.waistHeight);
    if (above > low && a[1] !== b[1]) statedBack += AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(b, a)) * (above - low) / Math.abs(b[1] - a[1]);
  }
  const atSeat = readHumanHip(seat, hips, right);
  const observed = {
    highHipCircumference: highHip,
    hipCircumference: atSeat[0],
    waistCircumference: waist.girth,
    backNeckToWaist: back,
    axillaryArmCircumference: tape(arm.rows, top, delta),
    upperArmCircumference: tape(arm.rows, AutoMovieGeometrySolidVector.add(joints.leftUpperArm!, AutoMovieGeometrySolidVector.scale(delta, 0.5)), delta),
  };
  const misses = (Object.keys(observed) as (keyof typeof observed)[]).flatMap((key) => {
    const asked = stated[key];
    // Nobody has asked for a high hip that the survey leaves out.
    if (asked === undefined) return [];
    const error = observed[key] - asked;
    if (humanApproximation.size(observed[key], asked)) return [];
    const findings = notes.filter((note: IAutoMovieConstructionDiagnostic) => note.detail.includes(key));
    return [{ key, error, findings }];
  });
  if (!misses.length) return;
  const seatAt = (height: number, belt: number) => {
    const middle: number = (height + belt) / 2;
    return {
      height, middle, highHip: middle === (seat + waist.y) / 2 ? highHip : readHumanHip(middle, hips, right)[0],
      seat: height === seat ? atSeat : readHumanHip(height, hips, right),
      behind: readHumanOutlineSupport({ trunk, leg: sketches.leg!, right: sketches["leg.right"] ?? sketches.leg! }, height, -90),
    };
  };
  const course: string[] = Array.from({ length: 21 }, (_, i) => {
    const y: number = stated.glutealFurrowHeight + i * (waist.y - stated.glutealFurrowHeight) / 20;
    const back: number = Math.min(...sliceHumanSkin(y, hips, right).map(([, z]) => z));
    return `y ${y.toFixed(1)}: ${[...readHumanHip(y, hips, right), back].map((size) => size.toFixed(1)).join(" ")}`;
  });
  assert.deepEqual(misses, [], [
    JSON.stringify({ highHipAsked: stated.highHipCircumference, stated: seatAt(stated.buttockHeight, stated.waistHeight), found: seatAt(seat, waist.y) }),
    JSON.stringify(misses), `stature ${stated.stature}, seat ${seat}, crotch ${joints.leftFoot![1] + stated.inseam}, waist stated at ${stated.waistHeight}`,
    `back to stated height ${statedBack} mm, to waist at ${waist.y} mm: ${back} mm, requested ${stated.backNeckToWaist} mm`,
    `hips at ${joints.hips}, neck at ${joints.neck}, hip joint at ${joints.leftUpperLeg}, knee at ${joints.leftLowerLeg}, ankle at ${joints.leftFoot}`,
    "girth, breadth, depth and hindmost skin from the furrow to the waist", ...course,
  ].join("\n"));
}

function crossings({ joints, stated, sketches, notes, chin }: ReturnType<typeof draw>): void {
  // Paired measurements in readHumanSkinMeasures take the left side. The hip
  // tape goes round both thighs and leaves out a hand that hangs beside them.
  const parts: Parameters<typeof triangulateHumanSketches>[0] = [
    { sketch: sketches.trunk!, owner: "trunk" },
    { sketch: sketches.head!, owner: "head.mass" },
    { sketch: sketches.arm!, owner: "arm.left" },
    { sketch: sketches.thumb!, owner: "finger.left.thumb" },
    { sketch: sketches.leg!, owner: "leg.left" },
    { sketch: sketches["leg.right"] ?? sketches.leg!, owner: "leg.right", mirrored: true },
    { sketch: sketches.foot!, owner: "leg.left.foot" },
  ];
  const tapes: string[] = [];
  const sections = new Map<string, string>();
  const flanks = flankHumanRibs(joints, stated, chin);
  const errors = compareHumanSketchMeasures(stated, notes, (flip) => readHumanSkinMeasures({
    ...triangulateHumanSketches(parts, flip), joints, stated, chin, sections, flanks, separateTrunk: true,
    onBust: (height, face, owner, length) => tapes.push(`flip=${flip} y=${height} face=${face} ${owner} length=${length} mm`),
  }));
  assert.deepEqual(errors, [], errors.length ? [
    ...errors, ...tapes, ...notes.map(({ node, detail }) => `fit ${node} ${detail}`),
    ...Array.from(sections, ([key, value]) => `cut ${key} ${value}`),
  ].join("\n") : undefined);
}

test.each(PEOPLE)(
  "independent thumb and heel calipers change their sections or give a finding on %s",
  (name) => {
    const { params } = HUMAN_TEST_PEOPLE[name];
    const joints = humanCanonicalJointsOf(params);
    const measures = humanBodyAnatomyResolve(params);
    const notes: IAutoMovieConstructionDiagnostic[] = [];
    const thumb = (body: IAutoMovieHumanBodyMeasures) => sketchHumanHand(joints, body, notes).digits.thumb!;
    const heel = (body: IAutoMovieHumanBodyMeasures) =>
      sketchHumanFoot(joints, body, { girdle: body.ankleCircumference / (2 * Math.PI) }, notes).parts.foot!;
    const lost: string[] = [];
    for (const [key, draw] of [["thumbBreadth", thumb], ["heelBreadth", heel]] as const) {
      const baseline = draw(measures);
      for (const share of [0.85, 1.15]) {
        const asked = measures[key] * share;
        const first = notes.length;
        const changed = draw({ ...measures, [key]: asked });
        const reported = notes.slice(first).some(({ detail }) => detail.includes(key));
        if (!reported && changed.rows.length === baseline.rows.length && changed.rows.every((row, i) =>
          row.length === baseline.rows[i]!.length && row.every((point, j) =>
            point.every((value, axis) => Object.is(value, baseline.rows[i]![j]![axis])))))
          lost.push(`${key}: ${measures[key]} to ${asked} mm`);
      }
      assert.deepEqual(draw(measures), baseline);
    }
    assert.deepEqual(lost, []);
  },
);

function independent({ joints, stated, body, sketches, chin, ridge }: ReturnType<typeof draw>): void {
  const lost: string[] = [];
  for (const key of Object.keys(stated) as (keyof typeof stated)[])
    if (!Object.is(stated[key], body[key]))
      lost.push(`${key}: requested ${stated[key]}, resolved ${body[key]}`);
  const rows: IHumanSkinSketch["rows"] = sketches.trunk!.rows;
  const waist: number = readHumanSketchLandmarks(sketches, joints, stated).waist.y;
  function behind(y: number): number {
    return Math.min(...sliceHumanSkin(y, [rows]).map(([, z]) => z));
  }
  const drop: number = stated.cervicaleHeight - waist;
  const step: number = behind(stated.cervicaleHeight) - behind(waist);
  const chord: number = Math.sqrt(drop * drop + step * step);
  function changed(key: "backNeckToWaist" | "wristSkinBreadth" | "wristDepth", update: Partial<IAutoMovieHumanBodyMeasures>): boolean {
    const notes: IAutoMovieConstructionDiagnostic[] = [];
    const altered: IAutoMovieHumanBodyMeasures = { ...body, ...update };
    const draw = prepareHumanBodyDrawing(altered);
    const part: string = key === "backNeckToWaist" ? "trunk" : "arm";
    const before: IHumanSkinSketch["rows"] = sketches[part]!.rows;
    let after: IHumanSkinSketch["rows"];
    if (part === "trunk") {
      // The same chin and clearance must hold on both sides of this comparison.
      const trunk = layHumanTrunk(joints, altered, notes, undefined, chin);
      const mirror = reflectHumanJoints(joints);
      const torso = draw.torso(trunk, draw.leg(trunk, joints, []),
        mirror && selectHumanLimbs(joints, mirror, false).leg ? draw.leg(trunk, mirror, []) : undefined);
      draw.back(torso, notes);
      after = torso.rows;
    } else {
      const hand = draw.hand(draw.arm(joints, notes, undefined, ridge), joints, {});
      notes.push(...hand.told);
      after = hand.arm.rows;
    }
    const reported = notes.some(({ detail }) => detail.includes(key));
    if (key === "wristSkinBreadth") return reported;
    return (key === "backNeckToWaist" && reported) || after.length !== before.length ||
      after.some((row, i) => row.length !== before[i]!.length || row.some((point, j) =>
        point.some((value, axis) => !Object.is(value, before[i]![j]![axis]))));
  }
  if (!changed("backNeckToWaist", { backNeckToWaist: body.backNeckToWaist * 1.1 }))
    lost.push(`backNeckToWaist ${body.backNeckToWaist} unchanged, vertical ${drop}, straight ${chord}, stated height gap ${body.cervicaleHeight - body.waistHeight}`);
  const { wristSkinBreadth: width, wristDepth: depth, wristCircumference: perimeter } = body;
  // Scaling both axes by an exact power of two preserves their ratio.
  // A caliper beyond half the perimeter requires a finding.
  assert.ok(2 * width > perimeter / 2);
  if (!changed("wristSkinBreadth", { wristSkinBreadth: 2 * width, wristDepth: 2 * depth }))
    lost.push(`wrist axes ${width} and ${depth} doubled without a finding at perimeter ${perimeter}`);
  if (!changed("wristDepth", { wristDepth: 1.1 * depth }))
    lost.push("wristDepth ignored even when the ratio changes");
  assert.deepEqual(lost, []);
}
