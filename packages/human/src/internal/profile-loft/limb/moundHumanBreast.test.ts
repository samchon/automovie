import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { humanHeadAnatomyResolve } from "../../head/head-anatomy/humanHeadAnatomyResolve";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { inspectHumanSketchStage } from "../../test/stage-witness/inspectHumanSketchStage";
import type { IHumanSkinSketch } from "../IHumanSkinSketch";
import { floorHumanChin } from "../face/floorHumanChin";
import { HUMAN_TRUNK_FORM } from "./HUMAN_TRUNK_FORM";
import type { IHumanBreastBase } from "./IHumanBreastBase";
import { layHumanTrunk } from "./layHumanTrunk";
import { moundHumanBreast } from "./moundHumanBreast";
import { prepareHumanBodyDrawing } from "./prepareHumanBodyDrawing";

const BASE: IHumanBreastBase = { half: 66, fold: 64, upper: 100 };

test("upper fullness fixes the observed meridian while the apex tape and return stay put", () => {
  for (const fullness of [0, 25, 60, 100]) {
    const observed = { ...BASE, fullness };
    assert.ok(Math.abs(moundHumanBreast(observed, 0, 50) - fullness / 100) < 1e-12);
    for (const up of [-64, -30, 0, 100])
      for (const across of [-30, 0, 20])
        assert.equal(moundHumanBreast(observed, across, up), moundHumanBreast(BASE, across, up));
  }
});

test("movement of the centre and the medial boundary act on both sides of the apex", () => {
  const h = 1e-5;
  for (const inner of [16, 24, 29]) for (const x of [-24.3, -4.2, 0, 7.13, 15.7, 28.3]) {
    const [offset, width] = moundHumanBreast.slopeZero(30, inner, x);
    const read = (at: number, span: number) => moundHumanBreast.prepareZero(30, span)(at);
    assert.ok(Math.abs(offset - (read(x + h, inner) - read(x - h, inner)) / (2 * h)) < 1e-6);
    assert.ok(Math.abs(width - (read(x, inner + h) - read(x, inner - h)) / (2 * h)) < 1e-6);
  }
});

test("a breast is whole at its foremost point and gone at its edge", (): void => {
  assert.equal(moundHumanBreast(BASE, 0, 0), 1);
  for (const [across, up] of [[66, 0], [-66, 0], [0, -64], [0, 100], [60, 90]] as const)
    assert.equal(moundHumanBreast(BASE, across, up), 0);
});

test("all four margins run out C1-smoothly while the lower pole stays fuller than the sides and upper pole", (): void => {
  const slopeUp = (up: number, step: number): number => moundHumanBreast(BASE, 0, up + step) / Math.abs(step);
  const slopeSide = (across: number, step: number): number => moundHumanBreast(BASE, across + step, 0) / Math.abs(step);
  // C1 smoothness: boundary slope vanishes as step -> 0 at all four poles.
  assert.ok(slopeUp(-64, 1e-4) < slopeUp(-64, 0.01) / 3);
  assert.ok(slopeUp(-64, 0.01) < 0.005);
  assert.ok(slopeUp(100, -0.01) < 0.001);
  assert.ok(slopeSide(66, -0.01) < 0.001);
  assert.ok(slopeSide(-66, 0.01) < 0.001);
  // Teardrop asymmetry: at 90% radius, lower pole > lateral > upper pole.
  const lower = moundHumanBreast(BASE, 0, -0.9 * BASE.fold);
  const lateral = moundHumanBreast(BASE, 0.9 * BASE.half, 0);
  const upper = moundHumanBreast(BASE, 0, 0.9 * BASE.upper);
  assert.ok(lower > lateral && lateral > upper && upper > 0, `${lower}, ${lateral}, ${upper}`);
});

test("the upper pole is hollow from its middle on and wanes without a border", (): void => {
  const shares: number[] = Array.from({ length: 11 }, (_, i) => moundHumanBreast(BASE, 0, 10 * i));
  const falls: number[] = shares.slice(1).map((share, i) => shares[i]! - share);
  assert.ok(falls.slice(6).every((fall, i) => fall < falls[i + 5]!), falls.join(" "));
  // The last tenth holds less than a fiftieth of the projection. With the exponent of the sides it would hold nine hundredths, a border.
  assert.ok(falls[9]! < 0.02, `${falls[9]}`);
});

test("the fold below is the only sharp border", (): void => {
  // Sharpest turn out of the chest wall, in projections over the square of the way from the point to the border.
  const sharpest = (read: (way: number) => number): number =>
    Math.max(...Array.from({ length: 21 }, (_, i) => (read(i / 20 - 0.05) - 2 * read(i / 20) + read(i / 20 + 0.05)) / 0.0025));
  const [below, above, median] = [
    (way: number) => moundHumanBreast(BASE, 0, -way * BASE.fold),
    (way: number) => moundHumanBreast(BASE, 0, way * BASE.upper),
    (way: number) => moundHumanBreast(BASE, way * 50, 0, 50),
  ].map(sharpest) as [number, number, number];
  // With the exponent of the side the border at the median would turn by 6.
  assert.ok(above < 6 && median < 5 && below > 12, `${below}, ${above}, ${median}`);
});

test("the two halves meet without a step", (): void => {
  for (const across of [0, 30, 60])
    assert.ok(Math.abs(moundHumanBreast(BASE, across, 1e-6) - moundHumanBreast(BASE, across, -1e-6)) < 1e-6);
});

test("central vertical and horizontal second derivatives match across both poles and asymmetric widths", (): void => {
  const h: number = 1e-3;
  for (const [label, base, inner] of [
    ["unit", BASE, 50],
    ["trunk", HUMAN_TRUNK_FORM.breast!, 20],
  ] as const) {
    const center: number = moundHumanBreast(base, 0, 0, inner);
    const d2Up: number = 2 * (moundHumanBreast(base, 0, h, inner) - center) / (h * h);
    const d2Down: number = 2 * (moundHumanBreast(base, 0, -h, inner) - center) / (h * h);
    const d2Medial: number = 2 * (moundHumanBreast(base, h, 0, inner) - center) / (h * h);
    const d2Lateral: number = 2 * (moundHumanBreast(base, -h, 0, inner) - center) / (h * h);
    assert.ok(d2Up < 0 && d2Down < 0 && Math.abs(d2Up - d2Down) <= 0.05 * Math.abs(d2Down),
      `${label} vertical curvature mismatch: up=${d2Up}, down=${d2Down}`);
    assert.ok(d2Medial < 0 && d2Lateral < 0 && Math.abs(d2Medial - d2Lateral) <= 0.05 * Math.abs(d2Lateral),
      `${label} horizontal curvature mismatch: medial=${d2Medial}, lateral=${d2Lateral}`);
  }
});

test("reslicing and reversing chest rows preserves the physical section while a shifted row fails #9073", (): void => {
  const { params } = HUMAN_TEST_PEOPLE.averageWoman;
  const body = humanBodyAnatomyResolve(params);
  const joints = humanCanonicalJointsOf(params);
  const head = humanHeadAnatomyResolve(params, body);
  const floor = floorHumanChin(joints.leftEye!, body, head);
  const trunk = layHumanTrunk(joints, body, [], undefined, floor);
  const draw = prepareHumanBodyDrawing(body);
  // Isolate the bare trunk without shoulder fitting.
  const { shoulderJoints: _ignored, ...bareTrunk } = trunk;
  const chest: IHumanSkinSketch = draw.torso(bareTrunk);
  const bustPlace: number = HUMAN_TRUNK_FORM.breast!.place;
  const bustRowIdx: number = chest.places!.reduce((best, p, i) =>
    Math.abs(p - bustPlace) < Math.abs(chest.places![best]! - bustPlace) ? i : best, 0);
  const bustRow = chest.rows[bustRowIdx]!;
  const yMeters: number = bustRow[0]![1] * 0.001;
  // Convert sketch (left, up, forward) mm -> skin (forward, up, right) m for the #9073 section spec.
  const toSkin = ([lx, uy, fz]: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [fz * 0.001, uy * 0.001, -lx * 0.001];
  const skinPts = bustRow.map(toSkin);
  // Compute arc-length-weighted centroid of the bust loop so irregular angular spacing stays neutral.
  let sumX: number = 0;
  let sumZ: number = 0;
  let totalLen: number = 0;
  for (let i: number = 0; i < skinPts.length; ++i) {
    const a = skinPts[i]!;
    const b = skinPts[(i + 1) % skinPts.length]!;
    const len: number = AutoMovieGeometryMath.hypot(b[0] - a[0], b[2] - a[2]);
    sumX += 0.5 * (a[0] + b[0]) * len;
    sumZ += 0.5 * (a[2] + b[2]) * len;
    totalLen += len;
  }
  const origin: AutoMovieVector3Tuple = [sumX / totalLen, yMeters, sumZ / totalLen];
  const spec = {
    sections: [{
      feature: "chestBustLevel",
      side: "midline" as const,
      origin,
      normal: [0, 1, 0] as AutoMovieVector3Tuple,
      uAxis: [1, 0, 0] as AutoMovieVector3Tuple,
      vAxis: [0, 0, 1] as AutoMovieVector3Tuple,
      expectedCenter: origin,
      positionTolerance: 0.001,
    }],
  };
  const originalReport = inspectHumanSketchStage("sampledRing", { trunk: chest }, spec);
  assert.deepEqual(originalReport.findings, []);
  // Reverse row order and reverse ring winding with endpoints swapped: identical physical locus.
  const reversed: IHumanSkinSketch = {
    ...chest,
    rows: [...chest.rows].reverse().map((row) => [...row].reverse()),
    places: chest.places ? [...chest.places].reverse() : undefined,
    start: chest.end,
    end: chest.start,
  };
  const reversedReport = inspectHumanSketchStage("sampledRing", { trunk: reversed }, spec);
  assert.deepEqual(reversedReport.findings, []);
  // Positive fault control: shift the bust row forward by 6 mm; #9073 must catch shiftedRing.
  const shifted: IHumanSkinSketch = {
    ...chest,
    rows: chest.rows.map((row, i) => i === bustRowIdx
      ? row.map(([x, y, z]): AutoMovieVector3Tuple => [x, y, z + 6])
      : row),
  };
  const shiftedReport = inspectHumanSketchStage("sampledRing", { trunk: shifted }, spec);
  assert.ok(shiftedReport.findings.some(({ kind }) => kind === "shiftedRing"), JSON.stringify(shiftedReport.findings));

  // Equal chest & underbust tapes with different supported bustPointWidth produce distinct profiles.
  const wider = layHumanTrunk(joints, { ...body, bustPointWidth: body.bustPointWidth + 12 }, [], undefined, floor);
  assert.notEqual(
    AutoMovieGeometryMath.hypot(trunk.tube.at(bustPlace, 60)[0], trunk.tube.at(bustPlace, 60)[2]),
    AutoMovieGeometryMath.hypot(wider.tube.at(bustPlace, 60)[0], wider.tube.at(bustPlace, 60)[2]),
  );
  // A trunk form without a breast projection stays clean and reports no bust site.
  const { breast: _noBreast, ...plainForm } = HUMAN_TRUNK_FORM;
  const plainTrunk = layHumanTrunk(joints, body, [], plainForm, floor);
  assert.equal(plainTrunk.bust, undefined);
});
