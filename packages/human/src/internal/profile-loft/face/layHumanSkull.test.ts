import assert from "node:assert/strict";

import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic } from "@automovie/interface";
import { test } from "vitest";

import { HUMAN_HEAD_FORM } from "../limb/HUMAN_HEAD_FORM";
import { closeHumanHead } from "./closeHumanHead";
import { layHumanSkull } from "./layHumanSkull";

test.each([-40, 0, 40])("the tape cuts the corrected vault in the ear plane at %i mm", (plane) => {
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const ear: AutoMovieVector3Tuple = [65, 190, plane];
  const draw = (arc?: number) => layHumanSkull(
    HUMAN_HEAD_FORM, [[0, 0, 0], [0, 100, 0], [0, 200, 0], [0, 300, 0]],
    [0, 210, 100], 310, { length: 200, cephalicIndex: 80, circumference: 560 },
    { at: (place, turn) => [50 * AutoMovieGeometryMath.cos(AutoMovieGeometryMath.radians(turn)), 100 * place, 50 * AutoMovieGeometryMath.sin(AutoMovieGeometryMath.radians(turn))] },
    "female", {}, ear, [55, 215, 73], arc, notes,
  ).back;
  // Independently intersect rays in physical millimetres with the finished
  // surface. Four times the angular resolution of the fitting polygon.
  const tape = ({ close }: ReturnType<typeof draw>): number => {
    let length = 0;
    let previous = ear;
    for (let i = 0; i <= 96; ++i) {
      const angle = Math.PI / 2 * i / 96;
      const ray = (z: number) => close([80 * AutoMovieGeometryMath.cos(angle), 210 + 100 * AutoMovieGeometryMath.sin(angle), z]);
      const point = ray(AutoMovieGeometryMath.bracketedRoot((z) => ray(z)[2] - plane, -200, 200, 1e-7));
      length += AutoMovieGeometryMath.hypot(point[0] - previous[0], point[1] - previous[1]);
      previous = point;
    }
    return 2 * length;
  };
  const baseline = tape(draw());
  for (const change of [-4, 4]) {
    const target = baseline + change;
    const actual = tape(draw(target));
    // A 24-chord quarter of a 100 mm circle falls short by 0.028 mm.
    // Allow twice that whole-tape deficit for the unequal radii.
    assert.ok(Math.abs(actual - target) < 0.12, JSON.stringify({ target, actual }));
  }
  assert.deepEqual(notes, []);
  draw(1);
  const full = draw(1000);
  // Even the fullest permitted vault must rise to its one measured
  // vertex. Close physical rays, independently of the fitted tape.
  if (plane === 0) {
    let previous = 210;
    for (let x = 80; x >= 0; --x) {
      const point = full.close([x, 310, 0]);
      assert.ok(point[1] > previous && point[1] <= 310, JSON.stringify(point));
      previous = point[1];
    }
    assert.ok(Math.abs(previous - 310) < 1e-9);
  }
  assert.deepEqual(notes.map(({ contract }) => contract), ["bitragionCoronalArc", "bitragionCoronalArc"]);
});

test.each([8, 16])("the rear ellipse closes %i oblique rays in the original section units", (count) => {
  const { back, vault } = layHumanSkull(
    HUMAN_HEAD_FORM, [[0, 0, 0], [0, 100, 0], [0, 200, 0], [0, 300, 0]],
    [0, 210, 100], 310, { length: 200, cephalicIndex: 80, circumference: 560 },
    { at: (place, turn) => [50 * AutoMovieGeometryMath.cos(AutoMovieGeometryMath.radians(turn)), 100 * place, 50 * AutoMovieGeometryMath.sin(AutoMovieGeometryMath.radians(turn))] },
    "female", {}, [80, 190, 0], [55, 215, 73], undefined, [],
  );
  // At brow height the ear holds the full width. In this plane the
  // crown and forehead contribute nothing, leaving the 7% rear fullness.
  for (let i = 1; i <= count; ++i) {
    const side = 3 * i + 0.5;
    const behind = -91 + i / 3;
    const a = side / 80;
    const b = behind / 100;
    const radius = AutoMovieGeometryMath.hypot(a, 0, b);
    const x = a * (1 / radius);
    const z = b * (1 / radius);
    const scale = (1 + 4 * 0.07 * x * x * z * z) / radius;
    assert.deepEqual(back.close([side, 210, behind]), [side * scale, 210, behind * scale]);

    // Above the brow the blend needs all three coordinates, once each.
    const point: AutoMovieVector3Tuple = [side, 245 + i, behind];
    let reads = 0;
    const counted = new Proxy(point, {
      get(target, key) {
        if (key === "0" || key === "1" || key === "2") ++reads;
        return Reflect.get(target, key);
      },
    });
    assert.deepEqual(vault(counted), vault(point));
    assert.equal(reads, 3);
  }
});

// With one fullness of 7 % all round, the vault stood 4.7 mm outside the least breadth of the mean woman's forehead.
test.each([[52, 25], [55, 27], [58, 30]] as const)("the vault passes through a temple %s mm aside and %s behind the glabella", (aside, behind) => {
  const draw = (temple: AutoMovieVector3Tuple) => layHumanSkull(
    HUMAN_HEAD_FORM, [[0, 0, 0], [0, 100, 0], [0, 200, 0], [0, 300, 0]],
    [0, 210, 100], 310, { length: 200, cephalicIndex: 80, circumference: 560 },
    { at: (place, turn) => [50 * AutoMovieGeometryMath.cos(AutoMovieGeometryMath.radians(turn)), 100 * place, 50 * AutoMovieGeometryMath.sin(AutoMovieGeometryMath.radians(turn))] },
    "female", {}, [65, 190, 0], temple, undefined, [],
  ).back.close;
  const close = draw([aside, 215, 100 - behind]);
  const [x, y, z] = close([aside, 215, 100 - behind]);
  assert.ok(AutoMovieGeometryMath.hypot(x - aside, y - 215, z - 100 + behind) < 0.05, `${x} ${y} ${z}`);
  // The back of the head does not follow the temple.
  assert.deepEqual(close([60, 230, -70]), draw([50, 215, 70])([60, 230, -70]));
});

test.each([-72, -60,-100 + 75.6 * (1 - Math.sqrt(1 - 85 * 85 / (102 * 102)))])(
  "the measured hollow stops a sloping nape on both sides of the join at %f", (depth) => {
  const neck = {
    at(place: number, turn: number): AutoMovieVector3Tuple {
      const angle = AutoMovieGeometryMath.radians(turn);
      return [50 * AutoMovieGeometryMath.cos(angle), 100 * place, 50 * AutoMovieGeometryMath.sin(angle) - 38 + 12 * place];
    },
  };
  const tragion: AutoMovieVector3Tuple = [65, 190, 0];
  const draw = (ahead?: number) => layHumanSkull(
    HUMAN_HEAD_FORM, [[0, 0, 0], [0, 100, 0], [0, 200, 0], [0, 300, 0]],
    [0, 210, 100], 310, { length: 200, cephalicIndex: 80, circumference: 560 },
    neck, "female", ahead === undefined ? {} : { ahead, up: 125 }, tragion, [55, 215, 73], undefined, [],
  ).back;
  const plain = draw();
  const back = draw(depth);
  const skin = closeHumanHead(neck.at, back, {
    tragion, gonion: [50, 142, 0], menton: [0, 129, 84], cervical: neck.at(1, 90), throatPlace: 1,
  })((p) => p);
  for (const p of [0.5, 0.75, 1, 1.25]) {
    assert.deepEqual(plain.nape(p, -90), neck.at(p, -90));
    assert.deepEqual(back.nape(p, 0), neck.at(p, 0));
  }
  const at = (p: number) => skin(p, -90)[2];
  assert.ok(Math.abs(at(1.25) - depth) < 1e-9);
  // Check the outline independently of the blend into the neck.
  assert.ok(Math.abs(back.line(125) - depth) < 1e-9);
  assert.ok(Math.abs(back.line(125.001) - depth) < 1e-6);
  for (let y = 126; y <= 210; ++y)
    assert.ok(back.line(y) < back.line(y - 1), String(y));
  for (let i = 1; i <= 75; ++i) {
    const p = 0.5 + i / 100;
    assert.ok(at(p) > at(p - 0.01));
  }
  // The nape is upright at its hollow. A lean of 0.001 mm/mm there moves the skin by 0.085 mm over the 85 mm up to the skull, less than the
  // tenth of a millimetre that is seen (`HUMAN_SKIN_ACCURACY`). A step of 0.001 mm reads that lean as 1e-6 mm either way.
  for (const sign of [-1, 1]) {
    const drop = at(1.25) - at(1.25 + sign * 1e-5);
    assert.ok(Math.abs(drop) < 1e-6, String(drop));
  }
});

test("a low chin raises an unmeasured nape without moving a measured hollow", () => {
  const draw = (chinDrop: number, apex: { up?: number; ahead?: number } = {}) => layHumanSkull(
    HUMAN_HEAD_FORM, [[0, 0, 0], [0, 100, 0], [0, 200, 0], [0, 300, 0]],
    [0, 210, 100], 310, { length: 200, cephalicIndex: 80, circumference: 560 },
    { chinDrop, at: (place, turn) => [50 * AutoMovieGeometryMath.cos(AutoMovieGeometryMath.radians(turn)), 100 * place, 50 * AutoMovieGeometryMath.sin(AutoMovieGeometryMath.radians(turn))] },
    "female", apex, [65, 190, 0], [55, 215, 73], undefined, [],
  ).back.hollow;
  const usual = draw(0);
  const low = draw(1);
  assert.equal(low.up, (usual.up + 200) / 2);
  assert.equal(draw(0.5).up, (usual.up + low.up) / 2);
  for (const measured of [{ up: 130 }, { ahead: -60 }, { up: 145, ahead: -62 }])
    assert.deepEqual(draw(1, measured), draw(0, measured));
});

test("layHumanSkull bounds nape reads during station placement with derived tolerances", () => {
  let neckReads = 0;
  const neck = {
    at(place: number, turn: number): AutoMovieVector3Tuple {
      ++neckReads;
      const angle = AutoMovieGeometryMath.radians(turn);
      return [50 * AutoMovieGeometryMath.cos(angle), 100 * place, 50 * AutoMovieGeometryMath.sin(angle) - 38 + 12 * place];
    },
  };
  const skull = layHumanSkull(
    HUMAN_HEAD_FORM, [[0, 0, 0], [0, 100, 0], [0, 200, 0], [0, 300, 0]],
    [0, 210, 100], 310, { length: 200, cephalicIndex: 80, circumference: 560 },
    neck, "female", {}, [65, 190, 0], [55, 215, 73], undefined, [],
  );
  // Derived tolerances and reused bracket endpoints keep neck reads well below 1e-6 searches.
  assert.ok(neckReads <= 90, `expected <= 90 neck reads, got ${neckReads}`);
  // Midline and below-glabella points converge in one pass without drift.
  const midline = skull.back.close([0, 260, 80]);
  assert.equal(midline[0], 0);
  const lateral = skull.back.close([55, 215, 73]);
  assert.ok(AutoMovieGeometryMath.hypot(lateral[0] - 55, lateral[1] - 215, lateral[2] - 73) < 0.05);
});

test.each([2, 4])("Reuse skull pole residuals and shared nape endpoints in vault fitting — the fixed dimensions of %i vaults need one read and no ear plane without a tape", (count) => {
  const costs: {
    lengths: number;
    girths: number;
    planes: number;
    requested: boolean;
  }[] = [];
  for (let i = 0; i < count; ++i) {
    const z = i % 2 ? 40 : 0;
    const draw = (arc?: number) => {
      let lengths = 0;
      let girths = 0;
      let planes = 0;
      const ear = new Proxy([65, 190, z] as AutoMovieVector3Tuple, {
        get: (point, key) => {
          if (key === "2") ++planes;
          return Reflect.get(point, key);
        },
      });
      const notes: IAutoMovieConstructionDiagnostic[] = [];
      const skull = layHumanSkull(
        HUMAN_HEAD_FORM, [[0, 0, 0], [0, 100, 0], [0, 200, 0], [0, 300, 0]],
        [0, 210, 100], 310, {
          get length() { ++lengths; return 200; },
          cephalicIndex: 80,
          get circumference() { ++girths; return 560 + i; },
        },
        { at: (p, d) => [50 * AutoMovieGeometryMath.cos(AutoMovieGeometryMath.radians(d)), 100 * p, 50 * AutoMovieGeometryMath.sin(AutoMovieGeometryMath.radians(d))] },
        "female", {}, ear, [55, 215, 73], arc, notes,
      );
      costs.push({ lengths, girths, planes, requested: arc !== undefined });
      return { notes, point: skull.back.close([60, 260, z]) };
    };
    assert.deepEqual(draw().notes, []);
    const low = draw(0);
    // A zero target leaves the exact arc in the measured residual.
    const limit = Number(low.notes[0]?.detail.match(/ mm by ([^ ]+) and /)?.[1]);
    assert.ok(limit > 0);
    const exact = draw(limit);
    assert.deepEqual(exact.notes, []);
    assert.deepEqual(exact.point, low.point);
    const high = draw(1000);
    assert.notDeepEqual(high.point, low.point);
    assert.deepEqual(draw(limit), exact);
  }
  assert.ok(costs.every(({ lengths, girths, planes, requested }) =>
    lengths <= 1 && girths <= 1 && planes <= (requested ? 1 : 0)), JSON.stringify(costs));
});

test.each([2, 4])("Reuse skull pole residuals and shared nape endpoints in vault fitting — nape sections of %i skulls share the foot of the bracket and its final reading", (count) => {
  const costs: { feet: number; consecutive: number }[] = [];
  for (let i = 0; i < count; ++i) {
    const draw = (measure: boolean) => {
      let feet = 0;
      let consecutive = 0;
      let previous: number | undefined;
      const notes: IAutoMovieConstructionDiagnostic[] = [];
      const skull = layHumanSkull(
        HUMAN_HEAD_FORM, [[0, 0, 0], [0, 100, 0], [0, 200, 0], [0, 300, 0]],
        [0, 210, 100], 310, { length: 200, cephalicIndex: 80, circumference: 560 },
        { at(place, turn) {
          assert.equal(turn, -90);
          if (place === -0.25) ++feet;
          if (previous === place) ++consecutive;
          previous = place;
          return [0, place * 100, -88 + (11 + i) * place];
        } },
        "female", i % 2 ? { ahead: -72 } : {}, [65, 190, 0], [55, 215, 73], undefined, notes,
      );
      if (measure) costs.push({ feet, consecutive });
      return { stations: skull.laid.stations, notes, line: [120, 150, 180].map((height) => skull.back.line(height)) };
    };
    assert.deepEqual(draw(true), draw(false));
  }
  assert.ok(costs.every(({ feet, consecutive }) => feet <= 1 && consecutive === 0), JSON.stringify(costs));
});
