import { AutoMovieGeometryMath as M } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { createHumanTestShoulder } from "../../test/skin-rig/createHumanTestShoulder";
import { pitHumanSkins } from "../../test/skin-rig/pitHumanSkins";
import { humanBodySketchScale } from "./humanBodySketchScale";
import { joinHumanShoulders } from "./joinHumanShoulders";
import { lineHumanShoulder } from "./lineHumanShoulder";
import { prepareHumanBodyDrawing } from "./prepareHumanBodyDrawing";
import { readHumanShoulderWall } from "./readHumanShoulderWall";
import { shoulderHumanTrunk } from "./shoulderHumanTrunk";
import { tautHumanShoulder } from "./tautHumanShoulder";

/** Rows of a trunk from the chest to the neck, every 5 mm. */
const drawTrunk = ({ tube }: Pick<shoulderHumanTrunk.IDrawn, "tube">): AutoMovieVector3Tuple[][] =>
  Array.from({ length: 29 }, (_, i) => Array.from({ length: 72 }, (__, k) => tube.at(2 + i / 14, 5 * k)));

test("the skin runs from the trunk to the deltoid without a groove in front and behind", () => {
  const { trunk, rows, joints, body, half } = createHumanTestShoulder();
  const joined = joinHumanShoulders(trunk, [{ rows, joints, half }], body);
  for (const sign of [1, -1] as const) for (const height of [112, 122, 132]) {
    const pit = (torso: AutoMovieVector3Tuple[][], arm: typeof rows) => pitHumanSkins([torso, arm], height, sign, [0, 120]);
    assert.ok(pit(drawTrunk(trunk), rows) > 10, `${pit(drawTrunk(trunk), rows)}`);
    // ESTIMATE: 1 mm cannot be seen in a fold as broad as the shoulder.
    assert.ok(pit(drawTrunk(joined.trunk), joined.arms[0]!) < 1, `${pit(drawTrunk(joined.trunk), joined.arms[0]!)} at ${height}, side ${sign}`);
  }
});

// Each step that laid an arm used to read the trunk for itself, by a search for every point of the arm.
test("one reading of the trunk serves both arms", () => {
  const counts = [1, 2].map((sides) => {
    const { trunk, rows, joints, body, half, reads } = createHumanTestShoulder();
    joinHumanShoulders(trunk, Array.from({ length: sides }, () => ({ rows, joints, half })), body);
    return reads();
  });
  // 37 directions of the left half at 52 places.
  assert.deepEqual(counts, [1924, 1924]);
});

test("the shoulder wall shares bearings and keeps the same points where no layer covers the ribs", () => {
  const work = [2, 4].map((span) => {
    const { trunk } = createHumanTestShoulder();
    const form = { ...trunk.form, stations: trunk.form.stations.map((one) =>
      one.level === "sideNeck" ? { ...one, place: 2 + span } : one) };
    // Observe the binary64 angle reduction. The real tube reads both
    // bearings itself, so measure that one row before laying the wall.
    const angles = new Set(Array.from({ length: 37 }, (_, i) => (5 * i - 90) * Math.PI / 180));
    angles.delete(0);
    const magnitude = vi.spyOn(Math, "abs");
    const reductions = () => magnitude.mock.calls.filter(([radians]) => angles.has(radians)).length;
    try {
      for (let i = 0; i < 37; ++i) trunk.tube.at(2, 5 * i - 90);
      const row = reductions();
      assert.ok(row > 0);
      magnitude.mockClear();
      const wall = readHumanShoulderWall({ ...trunk, form })!;
      const n = wall.columns.length * wall.columns[0]!.length;
      const points = wall.columns.flat();
      const counted = [reductions() - row * wall.columns[0]!.length, points.filter((p) => p.skin !== p.ribs).length];
      assert.equal(n, 37 * (span / 0.04 + 2));
      for (const [k, column] of wall.columns.entries()) {
        const angle = (5 * k - 90) * Math.PI / 180;
        for (const point of column) {
          assert.deepEqual(point.skin, point.ribs);
          assert.deepEqual(point.out, [M.cos(angle), 0, M.sin(angle)]);
        }
      }
      const layer = readHumanShoulderWall.at({ ...trunk.tube, bust: () => 4 }, trunk.tube.frame(2), 2, 0);
      assert.equal(layer.ribs[0], layer.skin[0] - 4);
      for (const turn of [-405, -180, -17.5, 0, 71.25, 270, 360]) {
        const angle = turn * Math.PI / 180;
        const one = readHumanShoulderWall.at(trunk.tube, trunk.tube.frame(2), 2, turn);
        assert.deepEqual(one.out, [M.cos(angle), 0, M.sin(angle)]);
        assert.deepEqual(one.skin, trunk.tube.at(2, turn));
      }
      return counted;
    } finally {
      magnitude.mockRestore();
    }
  });
  // The fixture reads one sine and cosine per point. The same directions already exist on the tape.
  assert.deepEqual(work, [[0, 0], [0, 0]]);
});

test("standing shoulders read only the three joint pairs and reuse each cut frame", () => {
  const work = [1, 2].map((factor) => {
    const { trunk, joints, body, half } = createHumanTestShoulder();
    let frames = 0;
    let unrelated = 0;
    const skeleton: Record<string, AutoMovieVector3Tuple> = { ...joints };
    for (const [name, [x, y, z]] of Object.entries(joints)) skeleton[name.replace("left", "right")] = [-x, y, z];
    for (let i = 0; i < 16 * factor; ++i)
      Object.defineProperty(skeleton, "helper" + i, { enumerable: true, get: () => {
        ++unrelated;
        return [i, 0, 0];
      } });
    const measures = { ...body, axillaryArmCircumference: 2 * Math.PI * half };
    const source = {
      ...trunk,
      shoulderJoints: skeleton,
      tube: { ...trunk.tube, frame: Object.assign((place: number) => {
        ++frames;
        return trunk.tube.frame(place);
      }, trunk.tube.frame) },
    };
    const raised = joinHumanShoulders.standing(source, measures);
    const reads = [unrelated, frames];
    const left = { rows: [], joints, half };
    const reference = joinHumanShoulders(trunk, [left], measures).trunk;
    const right: typeof joints = { ...joints, leftUpperArm: [120, 120, 18] };
    const changed = joinHumanShoulders.standing({ ...source, shoulderJoints: {
      ...joints, rightShoulder: [0, 120, 0], rightUpperArm: [-120, 120, 18], rightLowerArm: [-120, -180, 0],
    } }, measures);
    const separate = joinHumanShoulders(trunk, [left, { ...left, joints: right }], measures).trunk;
    let different = false;
    for (const turn of [30, 45, 135, 150]) {
      assert.deepEqual(raised.tube.at(3, turn), reference.tube.at(3, turn));
      assert.deepEqual(changed.tube.at(3, turn), separate.tube.at(3, turn));
      if (turn > 90 && changed.tube.at(3, turn)[2] !== raised.tube.at(3, turn)[2]) different = true;
    }
    assert.ok(different);
    return reads;
  });
  // Fifty intervals between 2 and 4, both ends and one row below. The bust is already on the chest.
  assert.deepEqual(work, [[0, 52], [0, 52]]);
});

test("standing shoulders keep the right support when only the left clavicle collapses", () => {
  for (const factor of [1, 2]) {
    const { trunk, rows, joints, body, half } = createHumanTestShoulder(factor);
    const measures = { ...body, axillaryArmCircumference: 2 * Math.PI * half };
    const collapsed = { ...joints, leftShoulder: joints.leftUpperArm! };
    const skeleton: Record<string, AutoMovieVector3Tuple> = { ...collapsed, rightShoulder: [0, 120, 0], rightUpperArm: [-120, 120, 0], rightLowerArm: [-120, -180, 0] };
    const right = joinHumanShoulders(trunk, [{ rows, joints, half }], measures);
    const pair = joinHumanShoulders(trunk, [{ rows, joints: collapsed, half }, { rows, joints, half }], measures);
    const standing = joinHumanShoulders.standing({ ...trunk, shoulderJoints: skeleton }, measures);
    assert.equal(pair.arms[0], rows);
    assert.deepEqual(pair.arms[1], right.arms[0]);
    let supported = false;
    for (const place of [2, 2.75, 3, 3.25, 3.5, 4]) for (const turn of [0, 15, 30, 45]) {
      const reflected = 180 - turn;
      const expected = right.trunk.tube.at(place, reflected);
      for (const { tube } of [standing, pair.trunk]) {
        assert.deepEqual(tube.at(place, turn), trunk.tube.at(place, turn));
        assert.deepEqual(tube.at(place, reflected), expected);
      }
      if (Math.abs(expected[0] - trunk.tube.at(place, reflected)[0]) > 1) supported = true;
    }
    assert.ok(supported);
  }
});

test("the trunk below the chest and a person without an armpit stay as they are", () => {
  const { trunk, rows, joints, half, body } = createHumanTestShoulder();
  const joined = joinHumanShoulders(trunk, [{ rows, joints, half }], body);
  for (const turn of [0, 45, 135, 300]) assert.deepEqual(joined.trunk.tube.at(1.9, turn), trunk.tube.at(1.9, turn));
  const apart = joinHumanShoulders(trunk, [{ rows, joints, half }], { acromialHeight: 150 });
  assert.equal(apart.trunk, trunk);
  assert.equal(apart.arms[0], rows);
});

test("the trunk stays its own reflection", () => {
  const { trunk, rows, joints, half, body } = createHumanTestShoulder();
  const { at } = joinHumanShoulders(trunk, [{ rows, joints, half }], body).trunk.tube;
  for (const turn of [0, 30, 60, 90]) {
    const [[x, y, z], [mx, my, mz]] = [at(3, turn), at(3, 180 - turn)];
    assert.ok(Math.abs(x + mx) + Math.abs(y - my) + Math.abs(z - mz) < 1e-9);
  }
});

test("the shoulder rounds into the ridge without a ledge on either face", () => {
  const { trunk, rows, joints, half, body } = createHumanTestShoulder();
  const { at } = joinHumanShoulders(trunk, [{ rows, joints, half }], body).trunk.tube;
  // At 45 degrees the round trunk recedes by 13.2 mm from this deltoid.
  // Releasing that depth in a single sketch turns the skin nearly level.
  // A 45-degree descent already uses one mm of depth per mm of height.
  for (const turn of [-45, 45]) {
    const depths = Array.from({ length: 31 }, (_, i) => at(2 + (body.acromialHeight - i - 40) / 70, turn)[2]);
    const slope = Math.max(...depths.slice(1).map((z, i) => Math.abs(z - depths[i]!)));
    assert.ok(slope <= 1, `${turn} degrees: ${slope} mm per mm`);
  }
});

test("measured shoulders need no arm rows to support the trunk", () => {
  for (const factor of [1, 2]) {
    const { trunk, rows, joints, half, body } = createHumanTestShoulder(factor);
    const wall = readHumanShoulderWall(trunk)!;
    const watched = [...rows];
    let reads = 0;
    rows.forEach((row, index) => Object.defineProperty(watched, index, { get: () => {
      ++reads;
      return row;
    } }));
    const measures = { ...body, axillaryArmCircumference: 2 * Math.PI * half };
    const measured = tautHumanShoulder(wall, watched, joints, measures, half)!;
    const isolated = tautHumanShoulder(wall, [], joints, measures, half)!;
    const point: AutoMovieVector3Tuple = [100, 112, 0];
    for (const sign of [-1, 1] as const) {
      assert.ok(measured.taut(point, sign) > 0);
      assert.equal(measured.taut(point, sign), isolated.taut(point, sign));
    }
    assert.equal(reads, 0);
    const inferred = tautHumanShoulder(wall, watched, joints, body, half)!;
    assert.ok(reads >= rows.length);
    assert.equal(inferred.taut(point, 1), tautHumanShoulder(wall, rows, joints, body, half)!.taut(point, 1));
  }
});

test("a taper above the deltoid keeps its own wall between cuts and only the arm asks for the widened columns", () => {
  for (const factor of [1, 2]) {
    const { trunk, rows, joints, half, body } = createHumanTestShoulder(factor);
    const base = body.acromialHeight;
    const taper = {
      ...trunk,
      form: { ...trunk.form, shoulder: { half: 40, turn: 0.5 } },
      tube: {
        ...trunk.tube,
        at: (place: number, turn: number): AutoMovieVector3Tuple => {
          const [x, y, z] = trunk.tube.at(place, turn);
          const scale = 1 - Math.max(0, y - base) / 60;
          return [x * scale, y, z * scale];
        },
      },
    };
    const wall = readHumanShoulderWall(taper)!;
    const skin = tautHumanShoulder(wall, rows, joints, { ...body, biacromialBreadth: 240, sideNeckPointHeight: 180 }, half)!;
    const ways = vi.spyOn(skin, "way");
    try {
      const joined = shoulderHumanTrunk(taper, wall, skin);
      assert.equal(ways.mock.calls.length, 0);
      for (const turn of [-60, -45, 45, 60]) for (let i = 0; i <= 30 * factor; ++i) {
        const place = 2 + (base - 40 + i / factor) / 70;
        assert.deepEqual(joined.trunk.tube.at(place, turn), taper.tube.at(place, turn));
      }
      assert.equal(ways.mock.calls.length, 0);
      const columns = joined.columns;
      const expected = wall.columns.reduce((count, column) => count + column.filter(({ ribs }) => ribs[1] < base).length, 0);
      assert.ok(expected > 0);
      assert.equal(ways.mock.calls.length, expected);
      assert.equal(joined.columns, columns);
      assert.equal(ways.mock.calls.length, expected);
      assert.ok(columns.some((column, i) => column.some((point, k) => point[2] > wall.columns[i]![k]!.skin[2])));
    } finally {
      ways.mockRestore();
    }
  }
});

test("a sloping breastbone and spine stay on the skin between shoulder cuts", () => {
  for (const factor of [1, 2]) {
    const { trunk, rows, joints, half, body } = createHumanTestShoulder(factor);
    const taper = {
      ...trunk,
      tube: {
        ...trunk.tube,
        at: (place: number, turn: number): AutoMovieVector3Tuple => {
          const [x, y, z] = trunk.tube.at(place, turn);
          return [x, y, z * (1 + (body.acromialHeight - y) / 80)];
        },
      },
    };
    const joined = joinHumanShoulders(taper, [{ rows, joints, half }], body);
    for (const turn of [-90, 90]) for (let i = 0; i <= 30 * factor; ++i) {
      const place = 3 + i / (70 * factor);
      const own = taper.tube.at(place, turn);
      const drawn = joined.trunk.tube.at(place, turn);
      assert.ok(Math.abs(drawn[2] - own[2]) < 1e-9, `${drawn} for ${own}`);
    }
  }
});

test("a bend at the notch stays on both medians between the horizontal cuts", () => {
  const { trunk, rows, joints, half, body } = createHumanTestShoulder();
  const notch = 122;
  const bent = {
    ...trunk,
    tube: {
      ...trunk.tube,
      at: (place: number, turn: number): AutoMovieVector3Tuple => {
        const [x, y, z] = trunk.tube.at(place, turn);
        const rise = y - notch;
        return [x, y, z * (1 + Math.max(-rise, rise / 4) / 45)];
      },
    },
  };
  const joined = joinHumanShoulders(bent, [{ rows, joints, half }], body);
  for (const factor of [1, 2]) for (const sign of [-1, 1]) {
    for (let i = -6 * factor; i <= 6 * factor; ++i) {
      const place = 2 + (notch + i / factor - 40) / 70;
      const own = bent.tube.at(place, sign * 90);
      const point = joined.trunk.tube.at(place, sign * 90);
      assert.ok(Math.abs(point[2] - own[2]) < 1e-9, `${point} for ${own}`);
    }
  }
});

test("the inclined shoulder releases no faster than the round descent at the cap", () => {
  const { trunk, rows, joints, half, body } = createHumanTestShoulder();
  const form = { ...trunk.form, shoulder: { half: 40, turn: 0.5 } };
  const wall = readHumanShoulderWall({ ...trunk, form })!;
  const measures = { ...body, biacromialBreadth: 240, sideNeckPointHeight: 180 };
  const skin = tautHumanShoulder(wall, rows, joints, measures, half)!;
  // The round cap loses about 0.3 radii over its first 45 degrees.
  const fall = 0.3 * half;
  for (const steps of [24, 48]) {
    const descent = 2 * fall / steps;
    const weights = Array.from({ length: steps + 1 }, (_, i) =>
      skin.weight([100, body.acromialHeight - i * descent, 0], half));
    assert.equal(weights[0], 0);
    assert.equal(weights.at(-1), 1);
    const slopes = weights.slice(1).map((value, i) => (value - weights[i]!) / descent);
    assert.ok(slopes.every((slope) => slope >= 0 && slope <= 1 / fall), String(Math.max(...slopes)));
  }
});

test("the release follows the shoulder line all the way to the neck", () => {
  const { trunk, rows, joints, half, body } = createHumanTestShoulder();
  const measures = { ...body, biacromialBreadth: 240, sideNeckPointHeight: 180 };
  for (const turn of [0, 0.5, 1]) {
    const shoulder = { half: 40, turn };
    const wall = readHumanShoulderWall({ ...trunk, form: { ...trunk.form, shoulder } })!;
    const skin = tautHumanShoulder(wall, rows, joints, measures, half)!;
    for (const rise of [0, 0.25, 0.5, 0.75, 1]) {
      const x = 120 - 80 * lineHumanShoulder(rise, turn);
      const y = body.acromialHeight + rise * 30;
      assert.ok(skin.ridge([x, y, 0]) < 1e-12);
      assert.equal(skin.ridge([x, y - 18, 0]), 1);
    }
  }
});

test("each shoulder follows its own arm through the drawn trunk, even when its opposite has no join", () => {
  const { trunk, rows, joints, half, body } = createHumanTestShoulder();
  const left = { rows, joints, half };
  const right = {
    rows: rows.map((row) => row.map(([x, y, z]): AutoMovieVector3Tuple => [x, y, z * 1.4])),
    joints, half,
  };
  const loose = { ...left, half: undefined };
  const source = {
    ...trunk,
    tube: {
      ...trunk.tube,
      reach: { from: 2, root: 2, to: 4, depth: 0 },
      girdle: 45,
      bearing: () => ({ direction: 0, out: [1, 0, 0] as AutoMovieVector3Tuple }),
    },
  };
  const draw = prepareHumanBodyDrawing({ ...body, stature: 1650 } as Parameters<typeof prepareHumanBodyDrawing>[0]);
  const single = [left, right, loose].map((arm) => joinHumanShoulders(source, [arm], body));
  const pairs = [[left, right], [loose, right], [left, loose]] as const;
  for (const [a, b] of pairs) {
    const joined = joinHumanShoulders(source, [a, b], body);
    const sketch = draw.torso(joined.trunk);
    assert.equal(sketch.places!.length, sketch.rows.length);
    for (const [side, arm] of [a, b].entries()) {
      const reference = single[arm === left ? 0 : arm === right ? 1 : 2]!;
      assert.deepEqual(joined.arms[side], reference.arms[0]);
      for (const [i, row] of sketch.rows.entries()) {
        const place = sketch.places![i]!;
        for (let k = 1; k < row.length / 2; ++k) {
          const turn = 5 * k - 90;
          const [x, y, z] = reference.trunk.tube.at(place, turn);
          const expected: AutoMovieVector3Tuple = [side ? -x : x, y, z];
          for (const point of [row[side ? row.length - k : k]!, joined.trunk.tube.at(place, side ? 180 - turn : turn)])
            assert.ok(point.every((value, j) => Math.abs(value - expected[j]!) < 1e-9), `side ${side}, ${place}/${turn}: ${point} vs ${expected}`);
        }
      }
    }
  }
});

test("the trunk spaces closing rows on the buried skin and skips bearings above the root until it dives", () => {
  const { trunk, body } = createHumanTestShoulder();
  const stature = 1650;
  const draw = prepareHumanBodyDrawing({ ...body, stature } as Parameters<typeof prepareHumanBodyDrawing>[0]);
  const reach = { from: 2, root: 2, tip: 3.5, to: 4, depth: 0.8 };
  let bearings = 0;
  const sketch = draw.torso({
    ...trunk,
    tube: {
      ...trunk.tube, reach, girdle: 45,
      bearing: ([x, , z], place) => {
        assert.ok(place > reach.tip);
        ++bearings;
        const length = M.hypot(x, z);
        return { direction: 0, out: [x / length, 0, z / length] };
      },
    },
  });
  // Fifty search intervals with 37 bearings each. The other half is reflected.
  assert.equal(bearings, 50 * 37);
  const { step } = humanBodySketchScale(stature);
  for (const [i, row] of sketch.rows.slice(1).entries()) {
    row.forEach(([x, y, z], k) => {
      const [a, b, c] = sketch.rows[i]![k]!;
      assert.ok(M.hypot(x - a, y - b, z - c) <= step);
    });
  }
});

test("a shoulder with no possible join reads no trunk wall", () => {
  for (const factor of [1, 2]) {
    const { trunk, rows, joints, half, body, reads } = createHumanTestShoulder(factor);
    const arm = { rows, joints, half };
    for (const joined of [
      joinHumanShoulders(trunk, [], body),
      joinHumanShoulders(trunk, [arm], { acromialHeight: body.axillaHeight, axillaHeight: body.axillaHeight }),
      joinHumanShoulders(trunk, [{ ...arm, half: undefined }], body),
    ]) {
      assert.equal(joined.trunk, trunk);
      for (const received of joined.arms) assert.equal(received, rows);
    }
    assert.equal(reads(), 0);
  }
});
