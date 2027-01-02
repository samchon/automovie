import { AutoMovieGeometryLoftAssembly, AutoMovieGeometryMath, AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test, vi } from "vitest";

import { HUMAN_CAST } from "../../../executable/capture/people/HUMAN_CAST";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { humanHeadAnatomyResolve } from "../../head/head-anatomy/humanHeadAnatomyResolve";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { createHumanTestShoulder } from "../../test/skin-rig/createHumanTestShoulder";
import { humanApproximation } from "../../test/skin-rig/humanApproximation";
import { pitHumanSkins } from "../../test/skin-rig/pitHumanSkins";
import { floorHumanChin } from "../face/floorHumanChin";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import { humanBodySketchScale } from "./humanBodySketchScale";
import { joinHumanShoulders } from "./joinHumanShoulders";
import { layHumanTrunk } from "./layHumanTrunk";
import { lineHumanShoulder } from "./lineHumanShoulder";
import { prepareHumanBodyDrawing } from "./prepareHumanBodyDrawing";
import { readHumanShoulderWall } from "./readHumanShoulderWall";
import { shapeHumanLimb } from "./shapeHumanLimb";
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

test("the trunk dives from each face of the oblique shoulder seam", () => {
  for (const factor of [1, 2]) {
    const { trunk, rows, joints, half, body } = createHumanTestShoulder(factor);
    const wall = readHumanShoulderWall(trunk)!;
    for (const tilt of [-1, 1]) {
      // The clavicle has length 125 mm. Its bisector with the vertical
      // humerus meets the two flat supports at z = ±45 mm. Reversing
      // its tilt must exchange the front and back of the dive.
      const bones = { ...joints, leftShoulder: [0, 120, -35 * tilt] as AutoMovieVector3Tuple };
      const skin = tautHumanShoulder(wall, rows, bones, body, half)!;
      const joined = joinHumanShoulders(trunk, [{ rows, joints: bones, half }], body);
      for (const sign of [-1, 1] as const) {
        // At y = 110 the cut is 10 mm below the head. The seam is a
        // quarter radius inwards and the dive radius is a third.
        const depth = (x: number): number => {
          const past = 45 / 4 + ((x - 120) * 120 / 125 + 10 + sign * tilt * 45 * 35 / 125) / Math.SQRT2;
          return 45 - Math.max(0, past) ** 2 / 30;
        };
        for (const x of [90, 105]) {
          const from: AutoMovieVector3Tuple = [x, 110, 0];
          assert.ok(humanApproximation.size(skin.taut(from, sign), 45));
          const way = skin.way(from, [0, 0, sign]);
          assert.ok(humanApproximation.size(way, depth(x)), `tilt ${tilt}, face ${sign}, x ${x}: ${way} vs ${depth(x)}`);
        }
        // The rib rays on both sides meet the same shoulder in reflection.
        for (const turn of [sign * 40, 180 - sign * 40]) {
          const [x, , z] = joined.trunk.tube.at(3, turn);
          assert.ok(humanApproximation.size(sign * z, depth(Math.abs(x))), `tilt ${tilt}, turn ${turn}: ${x}, ${z}`);
        }
      }
    }
  }
});

test("the pectoral fold crosses the trunk once on perpendicular cuts and meets the supported arm", () => {
  for (const factor of [1, 2]) for (const phase of [0, 0.5]) {
    const fixture = createHumanTestShoulder(factor);
    const { trunk, half } = fixture;
    // Leave room between the cap and the tape for two inclined cuts
    // through the same returning edge of the cylindrical arm.
    const joints: Record<string, AutoMovieVector3Tuple> = {
      ...fixture.joints, leftShoulder: [0, 145, 0], leftUpperArm: [120, 145, 0],
    };
    const rows = fixture.rows.map((row) => row.map(([, y], k): AutoMovieVector3Tuple => {
      const angle = (k + phase) * 2 * Math.PI / row.length;
      return [120 - half * AutoMovieGeometryMath.cos(angle), y, half * AutoMovieGeometryMath.sin(angle)];
    }));
    const joined = joinHumanShoulders(trunk, [{ rows, joints, half }], { ...fixture.body, axillaHeight: 30 });
    const wall = AutoMovieGeometryLoftAssembly.prepareDistance({
      rows: drawTrunk(joined.trunk), start: [0, 35, 0], end: [0, 185, 0], detail: 2.8,
    });
    const arm = joined.arms[0]!;
    checkShoulderStrips(arm, 12 * factor);
    // A straight edge from the sternum touches the highest vertex
    // of the circular section. At half phase the outer tie wins.
    const peak = rows[0]![12 * factor]!;
    const support = (x: number) => half + (peak[2] - half) * x / peak[0];
    for (const slope of [-1, 1]) {
      const cut = (k: number): AutoMovieVector3Tuple => {
        const x = rows[0]![k]![0];
        const y = 95 + slope * (x - 80);
        const index = (160 - y) * factor / 5;
        const i = Math.floor(index);
        const z = arm[i]![k]![2];
        return [x, y, z + (index - i) * (arm[i + 1]![k]![2] - z)];
      };
      const terminal = 6 * factor;
      let outside = false;
      for (let k = 0; k <= terminal + 1; ++k) {
        const point = cut(k);
        const gap = wall(point);
        assert.ok(Number.isFinite(gap));
        if (k === 0) assert.ok(gap < 0);
        if (outside) assert.ok(gap > 0, `returned at ${point} by ${gap} mm`);
        outside = gap > 0;
        if (k >= terminal) {
          assert.ok(outside);
          assert.ok(humanApproximation.size(point[2], support(point[0])));
        }
      }
      // The depth left to gain decreases more slowly on the last
      // chord. Across the next chord the arm runs along the support.
      const remaining = (k: number) => {
        const [x, , z] = cut(k);
        return support(x) - z;
      };
      const before = remaining(terminal - 2);
      const near = remaining(terminal - 1);
      const edge = remaining(terminal);
      assert.ok(before - near > near - edge && near > edge);
      assert.ok(humanApproximation.direction(
        AutoMovieGeometrySolidVector.sub(cut(terminal + 1), cut(terminal)),
        [1, slope, (peak[2] - half) / peak[0]],
      ));
      // Equal arcs from the two ends of the 45 degree transition
      // should gain and release the same fraction of the available
      // lift. At 30 degrees the normal points half forward, but the
      // section has already travelled two thirds of its arc.
      const first = 2 * factor;
      const last = terminal - first - 2 * phase;
      const [x, , z] = cut(first);
      const original = rows[0]![first]![2];
      const gain = (z - original) / (support(x) - original);
      const point = cut(last);
      const full = support(point[0]);
      const lift = full - rows[0]![last]![2];
      assert.ok(gain > 0 && gain < 1 && point[2] < full);
      const expected: AutoMovieVector3Tuple = [point[0], point[1], full - gain * lift];
      assert.ok(humanApproximation.position(point, expected, lift),
        `density ${factor}, phase ${phase}, slope ${slope}: ${point[2]} vs ${expected[2]}`);
    }
  }
});

// Cut both triangles of each cell in a fixed vertical plane. Keep the
// entire front profile in the crossing band, including the short pieces
// between a row edge and a diagonal. A missing or doubled interval fails.
function pectoralCut(rows: joinHumanShoulders.IArm["rows"], slope: number, diagonal: boolean) {
  type Point = AutoMovieVector3Tuple;
  const segments: [Point, Point][] = [];
  const distance = ([x, y]: Point) => y - 100.25 - slope * (x - 80);
  const triangle = (a: Point, b: Point, c: Point) => {
    const hits: Point[] = [];
    const edge = (p: Point, q: Point) => {
      const first = distance(p);
      const last = distance(q);
      if ((first < 0) === (last < 0)) return;
      // Evaluate a shared edge in the same order from both faces.
      const [low, high] = first < 0 ? [p, q] : [q, p];
      const share = distance(low) / (distance(low) - distance(high));
      hits.push(share === 1 ? high : AutoMovieGeometrySolidVector.add(low, AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.sub(high, low), share)));
    };
    edge(a, b);
    edge(b, c);
    edge(c, a);
    if (!hits.length) return;
    const [left, right] = hits.sort((p, q) => p[0] - q[0]);
    assert.ok(left && right);
    if (right[0] <= 76 || left[0] >= 87 || Math.max(left[2], right[2]) <= 0) return;
    if (left[0] === right[0]) assert.deepEqual(left, right);
    else segments.push([left, right]);
  };
  for (let i = 1; i < rows.length; ++i) {
    const row = rows[i]!;
    const prior = rows[i - 1]!;
    for (let k = 0; k < row.length; ++k) {
      const next = (k + 1) % row.length;
      const a = prior[k]!, b = prior[next]!, c = row[next]!, d = row[k]!;
      if (Math.min(a[0], b[0], c[0], d[0]) >= 87 || Math.max(a[0], b[0], c[0], d[0]) <= 76) continue;
      triangle(a, b, diagonal ? c : d);
      triangle(c, d, diagonal ? a : b);
    }
  }
  segments.sort(([a], [b]) => a[0] - b[0]);
  assert.ok(segments.length && segments[0]![0][0] <= 76 && segments.at(-1)![1][0] >= 87);
  for (let i = 1; i < segments.length; ++i) assert.deepEqual(segments[i - 1]![1], segments[i]![0]);
  return {
    knots: segments.slice(1).map(([a]) => a[0]),
    depth(x: number): number {
      const [a, b] = segments.find(([, end]) => end[0] >= x)!;
      return a[2] + (x - a[0]) * (b[2] - a[2]) / (b[0] - a[0]);
    },
  };
}

test("tilted pectoral facets keep one exit through a change of limiting bearing", () => {
  for (const factor of [1, 2]) for (const phase of [0, 0.5]) {
    const { trunk, rows, joints, body, half } = createHumanTestShoulder(factor);
    const bones: Record<string, AutoMovieVector3Tuple> = {
      ...joints, leftShoulder: [0, 145, 0], leftUpperArm: [120, 145, 0],
    };
    const measures = { ...body, acromialHeight: 175, axillaHeight: 30, axillaryArmCircumference: 80 * Math.PI };
    const draw = (epsilon: number, wrap: number) => {
      const tilted = rows.map((row) => row.map(([, level], k): AutoMovieVector3Tuple => {
        // A 7.5 degree twist over 45 mm at either density. A flat on
        // the cone gives tied normals. Bow it slightly either way as
        // the sampling phase passes the tie, keeping the ends fixed.
        const twist = Math.min(1, Math.max(0, (105 - level) / 45)) * 7.5;
        const angle = AutoMovieGeometryMath.radians(((k + wrap) % row.length + phase) * 360 / row.length + twist + epsilon);
        const radius = half + (level - 100) / 60;
        const z = AutoMovieGeometryMath.sin(angle);
        const flank = 0.5 * z - 1.075;
        const side = Math.max(-AutoMovieGeometryMath.cos(angle), flank + epsilon * (z - 0.4) ** 2);
        const x = 120 + radius * side;
        return [x, level + (x - 120) / 16, radius * z];
      }));
      return joinHumanShoulders(trunk, [{ rows: tilted, joints: bones, half }], measures);
    };
    const before = draw(-1e-5, 0);
    const after = draw(1e-5, 0);
    const wrapped = draw(1e-5, 3 * factor);
    const torso = drawTrunk(before.trunk);
    assert.deepEqual(drawTrunk(after.trunk), torso);
    assert.deepEqual(drawTrunk(wrapped.trunk), torso);
    for (const slope of [-1, 1]) for (const diagonal of [false, true]) {
      const wall = pectoralCut(torso, slope, diagonal);
      const trace = (joined: typeof before) => {
        const arm = pectoralCut(joined.arms[0]!, slope, diagonal);
        // Between consecutive breakpoints of either skin the signed
        // depth difference is linear. No hidden return can fit there.
        const cuts = [76, ...wall.knots, ...arm.knots, 87].sort((a, b) => a - b);
        const gap = (x: number) => arm.depth(x) - wall.depth(x);
        let last = gap(76);
        assert.ok(last < 0);
        let exit: number | undefined;
        for (let i = 1; i < cuts.length; ++i) {
          const x = cuts[i]!;
          const next = gap(x);
          if (exit !== undefined) assert.ok(next > 0, `returned at ${x} on slope ${slope}`);
          else if (next > 0) exit = x - (x - cuts[i - 1]!) * next / (next - last);
          last = next;
        }
        assert.ok(exit !== undefined);
        const point = (x: number): AutoMovieVector3Tuple => [x, 100.25 + slope * (x - 80), arm.depth(x)];
        return [point(exit), ...Array.from({ length: 12 }, (_, i) => point(76 + i))];
      };
      const reference = trace(before);
      const actual = trace(after);
      assert.deepEqual(trace(wrapped), actual);
      actual.forEach((p, i) => assert.ok(humanApproximation.position(p, reference[i]!, half),
        `density ${factor}, phase ${phase}, slope ${slope}, diagonal ${diagonal}: ${p} vs ${reference[i]}`));
    }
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
          assert.deepEqual(point.out, [AutoMovieGeometryMath.cos(angle), 0, AutoMovieGeometryMath.sin(angle)]);
        }
      }
      const layer = readHumanShoulderWall.at({ ...trunk.tube, bust: () => 4 }, trunk.tube.frame(2), 2, 0);
      assert.equal(layer.ribs[0], layer.skin[0] - 4);
      for (const turn of [-405, -180, -17.5, 0, 71.25, 270, 360]) {
        const angle = turn * Math.PI / 180;
        const one = readHumanShoulderWall.at(trunk.tube, trunk.tube.frame(2), 2, turn);
        assert.deepEqual(one.out, [AutoMovieGeometryMath.cos(angle), 0, AutoMovieGeometryMath.sin(angle)]);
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
      const expected = wall.columns.reduce((count, column) => count + column.filter(({ ribs }, i) =>
        (!wall.places || wall.places[i]! > wall.chest) && ribs[1] < base).length, 0);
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
        const length = AutoMovieGeometryMath.hypot(x, z);
        return { direction: 0, out: [x / length, 0, z / length] };
      },
    },
  });
  // Adaptive stride spaces the buried rows within `step` using at most 50 search intervals of 37 bearings.
  assert.ok(bearings > 0 && bearings <= 50 * 37, String(bearings));
  const { step } = humanBodySketchScale(stature);
  for (const [i, row] of sketch.rows.slice(1).entries()) {
    row.forEach(([x, y, z], k) => {
      const [a, b, c] = sketch.rows[i]![k]!;
      assert.ok(AutoMovieGeometryMath.hypot(x - a, y - b, z - c) <= step);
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

test("the acromial section leaves the shoulder smoothly and meets the quadratic upper ridge", () => {
  // The torso is level at the shoulder. The standing ridge above it
  // narrows by 40 mm to a cylindrical neck with a vertical tangent.
  const widths = [80, 65, 85, 100, 100, 60, 60];
  for (const even of [false, true]) {
    const stations: IHumanLimbForm.IStation[] = widths.map((half, place) => ({
      girth: {}, place, front: 0, side: 0, ratio: 50 / half, square: 0,
      ...(place === 3 && { corner: "front" as const, beside: half }),
      ...(place === 4 && { alone: "side" as const, beside: half }),
    }));
    const skin = shapeHumanLimb(
      { stations, swellings: {}, reach: { from: 0, root: 0, to: 6, ...(even && { even: true as const }), depth: 0 } },
      widths.map((half) => (half + 50) / 2), {},
    );
    for (const turn of [0, 180]) {
      const at = (part: number) => skin.radius(4 + part, turn);
      // The ridge passes through the measured joint with one tangent.
      // Below it, halfway along the buried quarter span, the tangent
      // contributes half of 80 * 1/8 mm. Above, at a quarter, the
      // 82.5 mm parabola lies 80/64 mm outside the rounded ridge.
      assert.ok(Math.abs(at(-0.25) - 100) < 0.1);
      assert.ok(Math.abs(at(-0.125) - 105) < 0.1);
      assert.ok(Math.abs(at(0.25) - 81.25) < 0.1);
      const change = (h: number) => Math.abs(at(h) + at(-h) - 2 * at(0));
      assert.ok(Math.abs(at(0) - 100) < 1e-9 && Math.abs(at(1) - 60) < 1e-9);
      assert.ok(change(0.001) < change(0.002) / 3);
      let previous = at(0);
      for (let i = 1; i <= 100; ++i) {
        const part = i / 100;
        const width = at(part);
        assert.ok(width <= previous + 1e-9 && width >= 60 - 1e-9);
        // Beyond the rounded tip, the unique parabola through 100 and
        // 60 with zero slope at the neck is 60 + 40 (1 - t)^2.
        if (part >= 0.5) assert.ok(Math.abs(width - (60 + 40 * (1 - part) ** 2)) < 1e-9, String(width));
        previous = width;
      }
    }
  }
});

/** Degrees per millimetre along a meridian, independent of drift around the section. */
function normalTurn(
  at: (row: number, column: number) => AutoMovieVector3Tuple,
): number {
  const normal = (i: number) => AutoMovieGeometrySolidVector.cross(
    AutoMovieGeometrySolidVector.sub(at(i, 1), at(i, -1)),
    AutoMovieGeometrySolidVector.sub(at(i + 1, 0), at(i - 1, 0)),
  );
  const a = normal(0);
  const b = normal(1);
  assert.ok(AutoMovieGeometrySolidVector.norm(a) > 0 && AutoMovieGeometrySolidVector.norm(b) > 0);
  return AutoMovieGeometryMath.atan2(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.cross(a, b)), AutoMovieGeometrySolidVector.dot(a, b)) * 180 / Math.PI / AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(at(1, 0), at(0, 0)));
}

test("Distinguish true curvature from a turning column on a flat surface", () => {
  const angle = 32.5 * Math.PI / 180;
  for (const count of [8, 16]) {
    let reads = 0;
    for (let i = 0; i < count; ++i) {
      const flat = (row: number, column: number): AutoMovieVector3Tuple => {
        ++reads;
        return row <= 0 ? [i + column, row, 0] : [i + column + row * AutoMovieGeometryMath.sin(angle), row * AutoMovieGeometryMath.cos(angle), 0];
      };
      const first = AutoMovieGeometrySolidVector.sub(flat(0, 0), flat(-1, 0));
      const second = AutoMovieGeometrySolidVector.sub(flat(1, 0), flat(0, 0));
      const proxy = AutoMovieGeometryMath.atan2(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.cross(first, second)), AutoMovieGeometrySolidVector.dot(first, second)) * 180 / Math.PI;
      assert.ok(Math.abs(proxy - 32.5) < 1e-10 && proxy > 15);
      assert.equal(normalTurn(flat), 0);
      for (const degrees of [14, 16]) {
        const theta = degrees * Math.PI / 180;
        const radius = 0.5 / AutoMovieGeometryMath.sin(theta / 2);
        const actual = normalTurn((row, column) => [
          i + column, radius * AutoMovieGeometryMath.sin(row * theta), radius * AutoMovieGeometryMath.cos(row * theta),
        ]);
        assert.ok(Math.abs(actual - degrees) < 1e-10);
        assert.equal(actual <= 15, degrees === 14);
      }
    }
    assert.equal(reads, 14 * count);
  }
});

/** Test each quad on either side of the landmark with both possible diagonals. */
function checkShoulderStrips(rows: joinHumanShoulders.IArm["rows"], index: number): void {
  for (const i of [index - 1, index]) {
    const lower = rows[i]!;
    const upper = rows[i + 1]!;
    assert.equal(lower.length, upper.length);
    for (let j = 0; j < lower.length; ++j) {
      const k = (j + 1) % lower.length;
      const a = lower[j]!;
      const b = upper[j]!;
      const c = upper[k]!;
      const d = lower[k]!;
      // The opposite side supplies an interior direction even if the
      // section is tilted or the two halves differ.
      const across = (j + lower.length / 2) % lower.length;
      const out = AutoMovieGeometrySolidVector.sub(a, AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.add(lower[across]!, upper[across]!), 0.5));
      const up = AutoMovieGeometrySolidVector.sub(b, a);
      const next = AutoMovieGeometrySolidVector.sub(c, d);
      const bottom = AutoMovieGeometrySolidVector.sub(d, a);
      const top = AutoMovieGeometrySolidVector.sub(c, b);
      for (const [one, two] of [
        [AutoMovieGeometrySolidVector.cross(up, top), AutoMovieGeometrySolidVector.cross(next, bottom)],
        [AutoMovieGeometrySolidVector.cross(up, bottom), AutoMovieGeometrySolidVector.cross(next, top)],
      ] as const) {
        assert.ok(AutoMovieGeometrySolidVector.norm(one) > 0 && AutoMovieGeometrySolidVector.norm(two) > 0, `collapsed at ${i}/${j}`);
        assert.ok(AutoMovieGeometrySolidVector.dot(out, one) > 0 && AutoMovieGeometrySolidVector.dot(out, two) > 0, `inverted at ${i}/${j}`);
        assert.ok(AutoMovieGeometrySolidVector.dot(one, two) > 0, `folded at ${i}/${j}`);
      }
    }
  }
}

/** Maximum height at each integer abscissa, or lateral support of a horizontal cut. */
function shoulderOutline(
  parts: readonly joinHumanShoulders.IArm["rows"][], from: number, to: number, diagonal: boolean,
  view: "top" | number,
): Float64Array {
  const outline = new Float64Array(to - from + 1).fill(-Infinity);
  const angle = view === "top" ? 0 : view * Math.PI / 180;
  const cos = AutoMovieGeometryMath.cos(angle);
  const sin = AutoMovieGeometryMath.sin(angle);
  // A linear support reaches its maximum on a triangle edge, including
  // the diagonal when the four corners are out of plane.
  const edge = (one: AutoMovieVector3Tuple, two: AutoMovieVector3Tuple): void => {
    const a = view === "top" ? one[0] : one[1];
    const b = view === "top" ? two[0] : two[1];
    const low = Math.max(from, Math.ceil(Math.min(a, b)));
    const high = Math.min(to, Math.floor(Math.max(a, b)));
    if (low > high) return;
    const first = view === "top" ? one[1] : cos * one[0] + sin * one[2];
    const last = view === "top" ? two[1] : cos * two[0] + sin * two[2];
    for (let cut = low; cut <= high; ++cut) {
      const at = a === b ? Math.max(first, last) : first + (last - first) * ((cut - a) / (b - a));
      outline[cut - from] = Math.max(outline[cut - from]!, at);
    }
  };
  for (const rows of parts) {
    for (const [i, row] of rows.entries()) {
      const prior = rows[i - 1];
      for (let j = 0; j < row.length; ++j) {
        const next = (j + 1) % row.length;
        edge(row[j]!, row[next]!);
        if (!prior) continue;
        edge(prior[j]!, row[j]!);
        if (diagonal) edge(prior[j]!, row[next]!);
        else edge(prior[next]!, row[j]!);
      }
    }
  }
  return outline;
}

/** Radius of the circle through three projected points 3 mm apart on the cut axis. */
function shoulderRound(before: number, middle: number, after: number): number {
  const a = middle - before;
  const b = after - middle;
  if (9 + a * b <= 0) return 0;
  return a === b ? Infinity : AutoMovieGeometryMath.hypot(3, a) * AutoMovieGeometryMath.hypot(3, b) * AutoMovieGeometryMath.hypot(6, a + b) / (6 * Math.abs(b - a));
}

test("the shoulder round distinguishes a flat, a 3-4-5 arc and a reversing pair of chords", () => {
  assert.equal(shoulderRound(6, 3, 0), Infinity);
  assert.ok(Math.abs(shoulderRound(4, 5, 4) - 5) < 1e-12);
  assert.equal(shoulderRound(-4, 0, -4), 0);
});

test.each(["heavyMan", "averageWoman", "averageMan", "jun"] as const)(
  "the posterior arm of %s stays buried until the shoulder exit",
  (name) => {
    const params = name === "jun" ? HUMAN_CAST[name]!.parameters : HUMAN_TEST_PEOPLE[name].params;
    const body = humanBodyAnatomyResolve(params);
    const joints = humanCanonicalJointsOf(params);
    const floor = floorHumanChin(joints.leftEye!, body, humanHeadAnatomyResolve(params, body));
    const source = layHumanTrunk(joints, body, [], undefined, floor);
    const draw = prepareHumanBodyDrawing(body);
    const tube = draw.arm(joints, [], undefined, source.form.shoulder);
    const { arm } = draw.hand(tube, joints, {});
    const pit = tube.rest!.stations.findIndex(({ across, place }) => across !== undefined && place > 1 && place < 1.5);
    assert.ok(pit >= 2);
    assert.deepEqual(arm.deltoid, tube.rest!.stations.slice(pit - 2, pit).map(({ place }) => place));
    for (const place of arm.deltoid!) {
      assert.ok(arm.places!.includes(place));
      assert.equal(arm.places!.indexOf(place), arm.places!.lastIndexOf(place));
    }
    const joined = joinHumanShoulders(source, [{ joints, rows: arm.rows, half: arm.half }], body);
    // The trunk rows tilt. Read the two curved parts independently,
    // before assembly can hide a second crossing behind the shoulder.
    const distance = AutoMovieGeometryLoftAssembly.prepareDistance(draw.torso(joined.trunk));
    const turns = [0.5857, 0.6365];
    const end = arm.places!.findIndex((place) => place >= 2);
    assert.ok(end > 0);
    const charts: number[] = [];
    for (let i = 0; i <= end; ++i) for (const turn of turns) charts.push(i, turn);
    const points = AutoMovieGeometryLoftAssembly.sample({ ...arm, rows: joined.arms[0]! }, Float64Array.from(charts));
    const faults: string[] = [];
    const check = (line: number, at: (i: number) => AutoMovieVector3Tuple): void => {
      let exit: number | undefined;
      for (let i = 0; i <= end; ++i) {
        const place = arm.places![i]!;
        const gap = distance(at(i));
        assert.ok(Number.isFinite(gap));
        if (gap >= 0) exit ??= place;
        else if (exit !== undefined) {
          faults.push(`Line ${line} left at ${exit} and returned at ${place} with a gap of ${gap} mm`);
          break;
        }
      }
      if (exit === undefined || exit <= 0.6) faults.push(`Line ${line} left at ${exit}`);
    };
    for (const [k, turn] of turns.entries()) check(turn, (i) => {
      const j = 3 * (i * turns.length + k);
      return [points[j]!, points[j + 1]!, points[j + 2]!];
    });
    // The two neighbouring wrist bearings also cross the armpit.
    // One leaves above the tape and the other below on a thick arm.
    for (const column of [26, 27]) check(column, (i) => joined.arms[0]![i]![column]!);
    assert.deepEqual(faults, []);
  },
);

test("a synthetic posterior shoulder recrossing fails even when both endpoints stay correctly classified", () => {
  // Endpoints start buried (-2 mm) and end exposed (+3 mm), yet an interior
  // dip returns to -0.25 mm after leaving at station 1.008.
  const gaps: readonly (readonly [place: number, gap: number])[] = [
    [0.5, -2], [0.8, -0.5], [1.008, 0.2], [1.2, 0.4], [1.338, -0.25], [1.6, 1.5], [2.0, 3],
  ];
  const findRecrossing = (samples: readonly (readonly [place: number, gap: number])[]): string | null => {
    let exit: number | undefined;
    for (const [place, gap] of samples) {
      if (gap >= 0) exit ??= place;
      else if (exit !== undefined) return `left at ${exit} and returned at ${place} (${gap} mm)`;
    }
    return null;
  };
  assert.ok(gaps[0]![1] < 0 && gaps.at(-1)![1] > 0);
  assert.ok(findRecrossing(gaps) !== null);
  assert.equal(findRecrossing(gaps.map(([p, g]) => [p, p >= 1.008 ? Math.max(0.2, g) : g] as const)), null);
});

test.each(["averageMan", "averageWoman", "luiza", "karim"] as const)(
  "the shoulder of %s rounds over the acromion on both triangulations",
  (name) => {
    const params = name === "averageMan" || name === "averageWoman"
      ? HUMAN_TEST_PEOPLE[name].params : HUMAN_CAST[name]!.parameters;
    const body = humanBodyAnatomyResolve(params);
    const joints = humanCanonicalJointsOf(params);
    const floor = floorHumanChin(joints.leftEye!, body, humanHeadAnatomyResolve(params, body));
    const source = layHumanTrunk(joints, body, [], undefined, floor);
    const draw = prepareHumanBodyDrawing(body);
    const tube = draw.arm(joints, [], undefined, source.form.shoulder);
    const { arm } = draw.hand(tube, joints, {});
    const joined = joinHumanShoulders(source, [{ joints, rows: arm.rows, half: arm.half }], body);
    const torso = draw.torso(joined.trunk);
    const standing = draw.torso(source);
    // A trunk with shoulder joints restores their support even when the arm is absent.
    const { shoulderJoints: _joints, ...unsupported } = source;
    const bare = draw.torso(unsupported);
    assert.deepEqual(standing.rows, torso.rows);
    // Compare at each drawing's own levels. Adding support can change the row spacing.
    let lifted = false;
    for (const [index, place] of bare.places!.entries()) {
      const point = source.tube.at(place, 0);
      if (point[1] < body.axillaHeight || point[1] >= body.acromialHeight) continue;
      if (AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(joined.trunk.tube.at(place, 0), point)) < 1e-9) continue;
      lifted = true;
      assert.ok(bare.rows[index]!.some((p) => AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(p, point)) < 1e-9), `shoulder support at ${place}`);
    }
    assert.ok(lifted, "the shoulder must lift a section above the armpit");
    const parts = [torso.rows, joined.arms[0]!];
    const base = source.form.shoulder?.base ?? body.acromialHeight;
    const tip = body.biacromialBreadth / 2;
    const faults = [];
    const edge = source.form.stations.find((station) => station.alone === "side" && station.beside !== undefined);
    assert.ok(edge && torso.places);
    // The arm can hide a kink in the bare trunk silhouette. Across the
    // first half of the upper span check the actual 3D meridians at the
    // ridge and on either side, before they are bound to the arm.
    const next = source.form.stations.find((station) =>
      station.place > edge.place && (!station.alone || station.alone === "side"));
    assert.ok(next);
    for (const turn of [-30, 0, 30, 150, 180, 210]) {
      const step = (next.place - edge.place) / 128;
      const at = (i: number) => source.tube.at(edge.place + i * step, turn);
      let a = at(-1);
      let b = at(0);
      let minimum = Infinity;
      let where = 0;
      for (let i = 0; i <= 64; ++i) {
        const c = at(i + 1);
        const first = AutoMovieGeometrySolidVector.sub(b, a);
        const last = AutoMovieGeometrySolidVector.sub(c, b);
        const twiceArea = AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.cross(first, last));
        const radius = AutoMovieGeometrySolidVector.dot(first, last) <= 0 ? 0
          : twiceArea === 0 ? Infinity
          : AutoMovieGeometrySolidVector.norm(first) * AutoMovieGeometrySolidVector.norm(last) * AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(c, a)) / (2 * twiceArea);
        assert.ok(radius >= 0);
        if (radius < minimum) {
          minimum = radius;
          where = edge.place + i * step;
        }
        a = b;
        b = c;
      }
      // Use the 4 mm skin round of the neck shaft here. The outer
      // silhouette over the muscle still has its own 12 mm bound.
      if (minimum < 4) faults.push({ turn, where, minimum });
    }
    const index = torso.places.indexOf(edge.place);
    // At 70% of the half breadth, take the rear bearing on each surface
    // separately. Their row spacing and circumferential sampling may differ.
    for (const sketch of [bare, torso]) {
      const level = sketch.places!.indexOf(edge.place);
      assert.ok(level > 0 && level + 2 < sketch.rows.length);
      const row = sketch.rows[level]!;
      const middle = source.tube.at(edge.place, 0)[2];
      const distance = ([x, , z]: AutoMovieVector3Tuple) => z >= middle ? Infinity : Math.abs(x - 0.7 * tip);
      const k = row.reduce((best, p, j) => distance(p) < distance(row[best]!) ? j : best, 0);
      assert.ok(Number.isFinite(distance(row[k]!)));
      const turn = normalTurn((i, j) => sketch.rows[level + i]![(k + j + row.length) % row.length]!);
      if (!(turn <= 15)) faults.push({ bare: sketch === bare, level, k, turn });
    }
    if (index < 0) faults.push({ missingAcromion: edge.place });
    else {
      // Each measured width has one ring, even in a reflected loft.
      assert.equal(torso.places.lastIndexOf(edge.place), index);
      checkShoulderStrips(torso.rows, index);
      const row = torso.rows[index]!;
      const point = joined.trunk.tube.at(edge.place, 0);
      assert.ok(row.some((p) => p.every((x, i) => Math.abs(x - point[i]!) < 1e-9)));
    }
    for (const diagonal of [false, true]) for (const view of ["top", 0, -35, 35] as const) {
      // Scan the cap on either side of the tip and the upper 30 mm of
      // the arm through the collar bone in the frontal and oblique views.
      const from = view === "top" ? Math.floor(tip - tube.girdle / 2) - 3 : Math.floor(base) - 30;
      const to = view === "top" ? Math.ceil(tip + tube.girdle / 2) + 3 : Math.ceil(base) + 15;
      const line = shoulderOutline(parts, from, to, diagonal, view);
      assert.ok(line.every(Number.isFinite));
      let least = Infinity;
      let where = 0;
      for (let i = 3; i < line.length - 3; ++i) {
        const radius = shoulderRound(line[i - 3]!, line[i]!, line[i + 3]!);
        if (radius < least) {
          least = radius;
          where = from + i;
        }
      }
      // ESTIMATE: over the acromion the muscle and its covering should
      // round over at least the 12 mm thickness of the clavicular shaft.
      if (least < 12) faults.push({ diagonal, view, where, least });
    }
    assert.deepEqual(faults, []);
  },
);
