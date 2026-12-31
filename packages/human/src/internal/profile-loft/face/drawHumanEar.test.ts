import assert from "node:assert/strict";

import { nclose } from "@automovie/config";
import { AutoMovieGeometryLoftAssembly, AutoMovieGeometryMath, AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic } from "@automovie/interface";
import { test } from "vitest";

import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { humanHeadAnatomyResolve } from "../../head/head-anatomy/humanHeadAnatomyResolve";
import { HUMAN_SKIN_ACCURACY } from "../../skin-rig/HUMAN_SKIN_ACCURACY";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { layHumanTestNeck } from "../../test/skin-rig/layHumanTestNeck";
import { HUMAN_SKIN_ASSEMBLY } from "../HUMAN_SKIN_ASSEMBLY";
import { composeHumanSkin } from "../composeHumanSkin";
import { keepHumanSkinParts } from "../keepHumanSkinParts";
import { HUMAN_EAR_FACTORIES } from "./HUMAN_EAR_FACTORIES";
import { HUMAN_EAR_FORM } from "./HUMAN_EAR_FORM";
import { drawHumanEar } from "./drawHumanEar";
import { drawHumanEarHollow } from "./drawHumanEarHollow";
import { humanSkinGenerator } from "./humanSkinGenerator";
import { layHumanFace } from "./layHumanFace";
import { roundHumanCourse } from "./roundHumanCourse";
import { shapeHumanEar } from "./shapeHumanEar";
import { traceHumanConchaJoin } from "./traceHumanConchaJoin";
import { traceHumanHelixJoin } from "./traceHumanHelixJoin";

/** Differences and quotients of places a few centimetres from the origin. */
const ROUND_OFF: number = 1e-9;

test("the turned ear follows the exposed helix and the oblique meatus across inserted plate knots", () => {
  const plate = shapeHumanEar({ tragion: [65, 1500, 0], side: () => 65 },
    { length: 64, breadth: 30, protrusion: 16 });
  const { ear, helix, concha, earCanal } = drawHumanEar(plate, 73);
  const columns = Float64Array.from(ear.rows[0]!, (_, i) => i);
  const left = traceHumanHelixJoin(ear, helix, columns, false);
  const right = traceHumanHelixJoin(ear, helix, columns, true);
  assert.ok(left.some(Boolean) && left.some((site) => !site));
  for (const [i, site] of left.entries()) {
    if (!site) {
      assert.equal(right[i], undefined);
      continue;
    }
    const [x, y, z] = site.point;
    assert.deepEqual(right[i]!.point, [-x, y, z]);
    assert.equal(site.share, 0.5);
    assert.equal(helix.helixTurns![Math.round(site.station)], i / columns.length);
    assert.ok(AutoMovieGeometrySolidVector.distance(site.point, helix.rows[Math.round(site.station)]![helix.rows[0]!.length / 2]!) < ROUND_OFF);
  }
  const entrance = traceHumanConchaJoin(concha, earCanal, columns, false);
  assert.deepEqual(entrance.notes, []);
  for (const site of entrance.bore[0]!) {
    const at = humanSkinGenerator(earCanal, site.share * earCanal.rows[0]!.length);
    assert.ok(AutoMovieGeometrySolidVector.distance(site.point, at(site.station)) < ROUND_OFF);
  }
});

test("the helix and conchal backing add tissue and the external meatus enters the conchal floor", () => {
  const plate = shapeHumanEar({ tragion: [65, 1500, 0], side: () => 65 },
    { length: 64, breadth: 30, protrusion: 16 });
  const parts = drawHumanEar(plate);
  const sketches = { ...parts, ear: { ...parts.ear, half: 15 } };
  const read = (omit?: string) => {
    const keep = new Set(Object.keys(sketches).filter((key) => key !== omit));
    const { tree, mirror } = composeHumanSkin(keepHumanSkinParts(HUMAN_SKIN_ASSEMBLY, keep)!, sketches);
    return AutoMovieGeometryLoftAssembly.prepareDistance(tree, mirror);
  };
  const skin = read();
  for (const part of ["helix", "conchaBack"] as const) {
    const without = read(part);
    // A surface point on the added part has to be outside the other
    // solids. A buried duplicate cannot satisfy this test.
    const exposed = parts[part].rows.some((row) => row.some((point) =>
      without(point) > 0.1 && skin(point) < without(point) - 0.1));
    assert.ok(exposed, part);
  }
  const beforeBowl = read("concha");
  assert.ok(parts.concha.rows[2]!.some((floor, k) => {
    const roof = parts.ear.rows[2]![k]!;
    const inside = AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.add(roof, floor), 0.5);
    return beforeBowl(inside) < -0.1 && skin(inside) > 0.1;
  }), "a conchal cut must remove plate tissue outside the meatus");
  const solid = read("earCanal");
  for (const [index, row] of parts.earCanal.rows.entries()) {
    const middle = AutoMovieGeometrySolidVector.scale(AutoMovieGeometrySolidVector.add(row[0]!, row[row.length / 2]!), 0.5);
    for (const side of [-1, 1]) {
      const at: AutoMovieVector3Tuple = [middle[0] * side, middle[1], middle[2]];
      assert.ok(skin(at) > 0, `filled external meatus ${index}`);
      if (index === 2) assert.ok(solid(at) < 0);
    }
  }
});
/** A corner turns within half a helix, and its last point lies an eighth of the curve before its end. */
const ROUNDING: number = 0.5 / (8 * 8);

test("an inclined cheek supports the lobule without displacing the crown or tragion", () => {
  const tragion: AutoMovieVector3Tuple = [65, 1500, 0];
  const level = shapeHumanEar({ tragion, side: () => 65 }, { length: 64, breadth: 30, protrusion: 16 });
  const crown = level.place(level.edge(0.5));
  const side = (y: number): number => 65 + Math.min(0, y - 1500) / 3;
  for (const plateThickness of [4, 5]) {
    let cheekReads = 0;
    const ear = shapeHumanEar({
      tragion,
      side: (y) => {
        if (y < tragion[1]) ++cheekReads;
        return side(y);
      },
    }, { length: 64, breadth: 30, protrusion: 16, plateThickness });
    assert.deepEqual(ear.place([0, 0, 0]), tragion);
    assert.deepEqual(ear.place(ear.edge(0.5)), crown);
    // On the 16–30–34 plate the transverse component of its normal
    // is 30/34. The front half of the lobule runs from .90 to 1.
    const [x, y] = ear.place(ear.edge(0.95));
    assert.ok(nclose(x - side(y), plateThickness * 30 / 34, ROUND_OFF));
    assert.deepEqual(ear.edge(0.95), level.edge(0.95));
    for (const n of [12, 24]) {
      for (let i = 0; i < n; ++i) ear.place(ear.edge(0.9 + i / (10 * n)));
      assert.equal(cheekReads, 1);
    }
  }
});

test.each([12, 24])("Measure signed shape response on unfamiliar Human profiles with fixed calibration at %i ear rays", (count) => {
  const side = (y: number): number => 65 + Math.min(0, y - 1500) / 3;
  const tragion: AutoMovieVector3Tuple = [65, 1500, 0];
  const observe = (plateThickness: number) => {
    let lower = 0;
    const ear = shapeHumanEar({
      tragion, side: (y) => {
        if (y < 1500) ++lower;
        return side(y);
      },
    }, { length: 64, breadth: 30, protrusion: 16, plateThickness });
    const outline = Array.from({ length: count }, (_, i) => ear.place(ear.edge(i / count)));
    const [x, y] = ear.place(ear.edge(0.95));
    assert.equal(lower, 1);
    return { outline, offset: x - side(y) };
  };
  const rest = observe(4.5);
  for (const step of [0.5, 0.25, 0.125]) {
    const thick = observe(4.5 + step);
    const thin = observe(4.5 - step);
    for (const [value, sign] of [[thick, 1], [thin, -1]] as const) {
      assert.ok(nclose(value.offset - rest.offset, sign * step * 30 / 34, ROUND_OFF));
      assert.deepEqual(value.outline[count / 2], rest.outline[count / 2]);
    }
    assert.deepEqual(observe(4.5 - step), thin);
    assert.deepEqual(observe(4.5 + step), thick);
  }
  assert.deepEqual(observe(4.5), rest);
});

test("the natural plate meets a steep cheek along its own outward axis", () => {
  const side = (_y: number, z: number): number => 65 - 2.2 * z;
  const ear = shapeHumanEar({ tragion: [65, 1500, 0], side },
    { length: 64, breadth: 30, protrusion: 16 });
  for (const back of [2, 5, 9]) {
    const distance = ear.head(back, 0);
    const [x, y, z] = ear.place([back, 0, distance]);
    assert.ok(nclose(x, side(y, z), ROUND_OFF), JSON.stringify({ back, distance, x, y, z }));
  }
});

test("a transformed ear keeps the skull crossing when a secant runs past it", () => {
  const ear = shapeHumanEar({ tragion: [65, 1500, 0], side: () => 65 },
    { length: 64, breadth: 30, protrusion: 0 });
  const samples: number[] = [];
  const out = ear.head(0, 0, ([, , x]) => {
    samples.push(x);
    // A steep far wall followed by a level shoulder leaves the
    // secant without a slope after it has bracketed the crossing.
    const gap = Math.min(2, 10 * (1 - x));
    return [65 - gap, 1500, 0];
  });
  assert.deepEqual(samples.slice(0, 2), [0, 2]);
  assert.ok(samples.slice(2).every((x) => x > 0 && x < 2));
  assert.ok(Math.abs(out - 1) < ROUND_OFF, samples.join(", "));
});

test("the conchal floor stays inside its measured rim as the lobule and bowl change", () => {
  const head: Parameters<typeof shapeHumanEar>[0] = { tragion: [65, 1500, 0], side: () => 65 };
  const own = { length: 66, breadth: 30, protrusion: 19 };
  const plain = shapeHumanEar(head, own);
  const turns = Array.from({ length: 120 }, (_, i) => i / 120);
  const lobule = Math.min(...turns.map((turn) => plain.edge(turn)[1]));
  for (const [conchaBreadth, conchaLength, lobuleLength] of [
    [11, 23, 18], [16, 25, 21], [18, 28, 16],
  ] as const) {
    const ear = shapeHumanEar(head, { ...own, conchaBreadth, conchaLength, lobuleLength });
    const rim = turns.map(ear.rim);
    const heights = rim.map(([, up]) => up);
    const notch = Math.min(...heights);
    assert.ok(nclose(notch - lobule, lobuleLength, ROUND_OFF));
    assert.ok(nclose(Math.max(...heights) - notch, conchaLength, ROUND_OFF));
    assert.ok(nclose(Math.max(...rim.map(([back]) => back)), conchaBreadth, ROUND_OFF));
    const [back, up] = ear.middle;
    for (const [i, turn] of turns.entries()) {
      assert.deepEqual(ear.edge(turn), plain.edge(turn));
      const [x, y] = rim[i]!;
      const [next, high] = rim[(i + 1) % rim.length]!;
      assert.ok((x - back) * (high - up) > (next - back) * (y - up));
      const [a, b] = ear.foot(turn);
      assert.ok((a - back) * (x - back) + (b - up) * (y - up) > 0);
    }
  }
});

test("the antihelix and scapha have independent widths on the back of the plate", () => {
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const shape = (widths: { antihelixWidth?: number; scaphaWidth?: number }) => shapeHumanEar(
    { tragion: [65, 1500, 0], side: () => 65 },
    { length: 65, breadth: 40, protrusion: 0, helixWidth: 2, conchaBreadth: 20, ...widths },
    undefined, undefined, 0, (note) => { notes.push(note); },
  );
  const measure = (ear: ReturnType<typeof shape>) => {
    const rim = ear.rim(0.25)[0];
    const floor = ear.furrow(0.25)[0];
    const crest = ear.edge(0.25)[0] - ear.helix;
    const half: number = (crest - floor) * ear.scapha!;
    return [floor - rim - half, 2 * half];
  };
  assert.ok(nclose(measure(shape({ antihelixWidth: 4 }))[0]!, 4, ROUND_OFF));
  assert.ok(nclose(measure(shape({ scaphaWidth: 4 }))[1]!, 4, ROUND_OFF));
  // The 20 mm concha reaches its maximum behind the quarter-turn section.
  const plate = shape({});
  const edge: number = plate.edge(0.25)[0];
  const rim: number = plate.rim(0.25)[0];
  const span: number = edge - 20;
  const stated: number = span - 4;
  const ear = shape({ antihelixWidth: stated });
  const farthest: number = Math.max(...Array.from({ length: 120 }, (_, i) => ear.rim(i / 120)[0]));
  assert.ok(nclose(farthest, 20, ROUND_OFF));
  assert.ok(rim < farthest);
  const [ridge, wider] = measure(ear);
  assert.ok(nclose(ridge!, stated, ROUND_OFF));
  // With the groove centre 3.2 mm inside the edge, each half gains
  // the distance from the local rim to the maximum breadth.
  assert.ok(nclose(edge - ear.furrow(0.25)[0], 3.2, ROUND_OFF));
  assert.ok(nclose(wider!, 1.6 + 2 * (20 - rim), ROUND_OFF));
  // Leave exactly 4 mm at the measured section for the groove and helix.
  const local: number = edge - rim - 4;
  const [back, groove] = measure(shape({ antihelixWidth: local }));
  assert.ok(nclose(back!, local, ROUND_OFF));
  assert.ok(nclose(groove!, 1.6, ROUND_OFF));
  const first = shape({ antihelixWidth: 4, scaphaWidth: 4 });
  const second = shape({ antihelixWidth: 5, scaphaWidth: 2 });
  for (const [ear, ridge, groove] of [[first, 4, 4], [second, 5, 2]] as const) {
    const [a, b] = measure(ear);
    assert.ok(nclose(a!, ridge, ROUND_OFF) && nclose(b!, groove, ROUND_OFF));
  }
  assert.deepEqual<IAutoMovieConstructionDiagnostic[]>(notes, []);
  assert.notDeepEqual(drawHumanEar(first).ear.rows, drawHumanEar(second).ear.rows);
  shape({ antihelixWidth: 30, scaphaWidth: 20 });
  assert.deepEqual(notes.map((note) => note.contract), ["antihelix and scapha between concha and helix"]);
});

test("a displaced concha reports a folded strip and retains both measured contours", () => {
  const head = { tragion: [65, 1500, 0] as AutoMovieVector3Tuple, side: () => 65 };
  const own = { length: 66, breadth: 30, protrusion: 19 };
  const reference = shapeHumanEar(head, own);
  for (const lobuleLength of [18, 55]) {
    const ear = shapeHumanEar(head, { ...own, conchaLength: 23, conchaBreadth: 11, lobuleLength });
    const notes: IAutoMovieConstructionDiagnostic[] = [];
    const drawn = drawHumanEar({ ...ear, place: (point) => point }, 0, (note) => { notes.push(note); });
    const turns = Array.from({ length: 120 }, (_, i) => i / 120);
    const rim = turns.map(ear.rim);
    const edge = turns.map(reference.edge);
    const lowest = Math.min(...edge.map(([, y]) => y));
    assert.ok(nclose(Math.min(...rim.map(([, y]) => y)) - lowest, lobuleLength, ROUND_OFF));
    assert.deepEqual(turns.map(ear.edge), edge);
    assert.deepEqual(notes.map(({ contract }) => contract), lobuleLength === 55
      ? ["the strip between the concha and the helix stays oriented"] : []);
    if (lobuleLength === 55) {
      assert.ok(Math.max(...rim.map(([, y]) => y)) > Math.max(...edge.map(([, y]) => y)));
      continue;
    }
    // Intersect a horizontal ray with the actual plate outline. This also
    // covers the displaced bowl where the two profiles have different axes.
    for (const row of drawn.earHollow.rows) for (const [x, y] of row) {
      let inside = false;
      for (const [i, [a, b]] of edge.entries()) {
        const [c, d] = edge[(i + 1) % edge.length]!;
        if ((b > y) !== (d > y) && a + (c - a) * (y - b) / (d - b) > x) inside = !inside;
      }
      assert.ok(inside, `Hollow outside the plate at ${x}, ${y}`);
    }
  }
});

test("the hollow leaves the margin at the inward end of a flat return", () => {
  const plate = shapeHumanEar({ tragion: [0, 0, 0], side: () => 0 }, { length: 45, breadth: 20, protrusion: 0 });
  const { rows } = drawHumanEarHollow({ ...plate, middle: [0, 0, 0], place: (point) => point }, [{
    section: [[9, 0, 3], [8, 0, 0], [4, 0, 0], [8, 0, 0], [5, 0, -6]],
    low: -6, base: [6, 0, 0], rim: [7, 0, 2], edge: [9, 0, 3],
    outward: [1, 0, 0], across: [1, 0, 0], root: 0, middleHeight: 0,
  }], [1]);
  assert.ok(nclose(rows[2]![0]![0], 4 - 0.045 * 20, ROUND_OFF));
});

test.each(["smallWoman", "largeMan"] as const)("an ear follows each knot of its authored outline on %s", (name) => {
  const { params } = HUMAN_TEST_PEOPLE[name];
  const body = humanBodyAnatomyResolve(params);
  const identity = humanHeadAnatomyResolve(params, body);
  const joints = humanCanonicalJointsOf(params);
  const { head } = layHumanFace(joints, body, identity, layHumanTestNeck(joints, body, identity), []);
  const measurements = identity.earPair.right;
  const draw = (reach: readonly number[]) => {
    const notes: IAutoMovieConstructionDiagnostic[] = [];
    const report = (note: IAutoMovieConstructionDiagnostic): void => void notes.push(note);
    const ear = HUMAN_EAR_FACTORIES.outline!.prepare({
      side: "right", measurements, selection: { factory: "outline", revision: "1", reach },
      accuracyMm: 1000 * HUMAN_SKIN_ACCURACY, tragion: head.tragion, skull: head.side,
      anatomical: (outline) => shapeHumanEar(head, measurements, undefined, outline, reach.length),
      report,
    });
    // On the axes of the plate a column of the drawing lies in one plane through the middle.
    let centre = 0;
    let edges = 0;
    let backs = 0;
    const drawn = drawHumanEar({
      ...ear, place: (point) => point,
      edge: (turn) => { ++edges; return ear.edge(turn); },
      behind: (turn) => { ++backs; return ear.behind(turn); },
      head: (back, up, place) => {
        if (back === ear.middle[0] && up === ear.middle[1]) ++centre;
        return ear.head(back, up, place);
      },
    }, reach.length, report);
    assert.equal(centre, 1);
    const turns: readonly number[] = [...new Set([72, reach.length].flatMap((n) =>
      Array.from({ length: n }, (_, i) => i / n)))].sort((a, b) => a - b);
    assert.equal(edges, turns.length);
    assert.equal(backs, turns.length);
    const requested = (turn: number): AutoMovieVector3Tuple => [...ear.requestedEdge!(turn), 0];
    const flat = ([back, up]: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [back, up, 0];
    const middle: AutoMovieVector3Tuple = flat(ear.middle);

    const heights: readonly number[] = turns.map((turn) => requested(turn)[1]);
    assert.ok(nclose(Math.max(...heights) - Math.min(...heights), measurements.length, ROUND_OFF));
    for (const { rows } of [drawn.ear, drawn.earHollow])
      for (const row of rows) assert.equal(row.length, turns.length);

    let most: number = 0;
    for (const [k, turn] of turns.entries()) {
      const edge: AutoMovieVector3Tuple = flat(ear.edge(turn));
      const out: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(edge, middle))!;
      const far = (point: AutoMovieVector3Tuple): number => AutoMovieGeometrySolidVector.dot(out, AutoMovieGeometrySolidVector.sub(flat(point), middle));
      // The outline leaves its authored place only as far as the helix needs beside the concha.
      const shift: number = AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(edge, requested(turn)));
      const room: number = far(requested(turn)) - far(ear.rim(turn));
      assert.ok(nclose(shift, Math.max(0, ear.helix - room), ROUND_OFF), `shift at ${turn}`);
      most = Math.max(most, shift);

      const outermost: number = Math.max(...drawn.ear.rows.map((row) => far(row[k]!)));
      if (ear.rooted(turn) === 0) {
        assert.ok(outermost <= far(edge) + ROUND_OFF, `outside the edge at ${turn}`);
        assert.ok(outermost >= far(edge) - ROUNDING * ear.helix - ROUND_OFF, `inside the edge at ${turn}`);
      }
      for (const row of drawn.earHollow.rows) assert.ok(far(row[k]!) < outermost, `hollow at ${turn}`);
    }
    assert.equal(notes.length, most > 0 ? 1 : 0);
    if (most > 0) {
      const [, moved, at] = /up to (\S+) mm at turn (\S+) /.exec(notes[0]!.detail)!;
      assert.equal(notes[0]!.contract, "outline outside the concha");
      assert.ok(nclose(Number(moved), most, ROUND_OFF));
      assert.ok(nclose(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(flat(ear.edge(Number(at))), requested(Number(at)))), most, ROUND_OFF));
    }
    // Radius on each axis against the plain ray, so both scales of the ear cancel in a quotient.
    const radius = (turn: number): readonly [back: number, up: number] => {
      const [back, up] = AutoMovieGeometrySolidVector.sub(requested(turn), middle);
      return [back / AutoMovieGeometryMath.sin(2 * Math.PI * turn), up / -AutoMovieGeometryMath.cos(2 * Math.PI * turn)];
    };
    return { notes, radius };
  };

  // A knot lies between the first two samples of the drawing.
  const knots: number = 241;
  for (const ratio of [1, 0.5, 2]) {
    const { radius } = draw(Array.from({ length: knots }, (_, i) => i === 1 ? ratio : 1));
    const whole = radius(3 / knots);
    for (const [place, expected] of [[1, ratio], [1.5, (1 + ratio) / 2], [2, 1], [knots - 1, 1]] as const)
      for (const axis of [0, 1] as const)
        assert.ok(nclose(radius(place / knots)[axis] / whole[axis], expected, ROUND_OFF), `knot ${place} of ratio ${ratio}`);
  }
  assert.equal(draw([1, 0.01, 1, 1]).notes.length, 1);
});

test.each([72, 144])("Limit ear ray comparison and hollow construction to requested outlines — an ear with %i authored rays compares the requested contour only for findings", (knots) => {
  const ear = shapeHumanEar(
    { tragion: [65, 1500, 0], side: () => 65 },
    { length: 64, breadth: 30, protrusion: 16 },
  );
  let requests = 0;
  const measured = {
    ...ear,
    requestedEdge(turn: number): readonly [number, number] {
      ++requests;
      const [back, up] = ear.edge(turn);
      return [back - 2, up];
    },
  };
  const drawn = drawHumanEar(measured, knots);
  const unused = requests;
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const checked = drawHumanEar(measured, knots, (note) => { notes.push(note); });
  assert.deepEqual(checked, drawn);
  assert.ok(notes.some(({ contract }) => contract === "outline outside the concha"));
  assert.ok(requests > unused && requests - unused <= knots);
  assert.equal(unused, 0);
});

test.each([24, 48])("Limit ear ray comparison and hollow construction to requested outlines — the %i authored rays and the reference ear use each shared direction once", (knots) => {
  const tragion: AutoMovieVector3Tuple = [65, 1500, 0];
  const measures = { length: 64, breadth: 30, protrusion: 16 };
  const turns: number[] = [];
  let upper = 0;
  const reach = (turn: number) => 1 + 0.1 * AutoMovieGeometryMath.cos(2 * Math.PI * turn);
  const ear = shapeHumanEar({
    tragion,
    side: (up) => {
      if (up > tragion[1]) ++upper;
      return 110;
    },
  }, measures, undefined, (turn) => {
    turns.push(turn);
    return reach(turn);
  }, knots);
  const uses = turns.length;
  const control = shapeHumanEar({ tragion, side: () => 110 }, measures, undefined, reach, knots);
  const directions = new Set<number>();
  for (const size of [120, knots]) for (let i = 0; i < size; ++i) directions.add(i / size);
  for (const turn of directions) {
    assert.deepEqual(ear.edge(turn), control.edge(turn));
    assert.deepEqual(ear.place(ear.edge(turn)), control.place(control.edge(turn)));
  }
  // Outside the survey the crown, lobule support, bottom and rear may
  // each ask once. The broad temple already exhausts the outward stop.
  assert.ok(upper <= 1 && uses <= directions.size + 4, JSON.stringify({ upper, uses, unique: directions.size }));
});

test.each([12, 24])("the hollow shares the foot and rim radii through %i sections", (count) => {
  const plate = shapeHumanEar({ tragion: [0, 0, 0], side: () => 0 }, { length: 45, breadth: 20, protrusion: 0 });
  const ear = { ...plate, middle: [0, 0, 0] as AutoMovieVector3Tuple, place: (p: AutoMovieVector3Tuple) => p };
  let reads = 0;
  const draw = (observe: boolean) => drawHumanEarHollow(ear, Array.from({ length: count }, (_, i) => {
    const point = (radius: number, up: number): AutoMovieVector3Tuple => {
      const p: AutoMovieVector3Tuple = [radius + i / count, 0, up];
      return !observe ? p : new Proxy(p, {
        get: (own, key) => {
          if (key === "0") ++reads;
          return Reflect.get(own, key);
        },
      });
    };
    return {
      section: [[9, 0, 3], [8, 0, 0], [4, 0, 0], [8, 0, 0], [5, 0, -6]],
      low: -6, base: point(6, 0), rim: point(7, 2), edge: [9, 0, 3],
      outward: [1, 0, 0], across: [1, 0, 0], root: 0, middleHeight: 0,
    };
  }), Array.from({ length: count }, () => 1 / count));
  const measured = draw(true);
  assert.deepEqual(measured, draw(false));
  // One head contact, one radius of the foot and one of the rim.
  assert.ok(reads > 0 && reads <= 3 * count, String(reads));
});

test.each([72, 144])("the ear prepares the ring reliefs once for %i measured rays", (knots) => {
  const head = { tragion: [65, 1500, 0] as AutoMovieVector3Tuple, side: () => 65 };
  const measures = { length: 64, breadth: 30, protrusion: 16 };
  const { rim } = HUMAN_EAR_FORM;
  let lists = 0;
  const swellings = new Proxy(rim.reach.swellings, {
    ownKeys: (target) => {
      ++lists;
      return Reflect.ownKeys(target);
    },
  });
  const form = { ...HUMAN_EAR_FORM, rim: { ...rim, reach: { ...rim.reach, swellings } } };
  let calls = 0;
  const outline = (turn: number) => 1 + 0.2 * AutoMovieGeometryMath.sin(2 * Math.PI * turn);
  const ear = shapeHumanEar(head, measures, form, (turn) => {
    ++calls;
    return outline(turn);
  }, knots);
  const before = calls;
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const actual = drawHumanEar(ear, knots, (note) => { notes.push(note); });
  const expected: typeof notes = [];
  const control = shapeHumanEar(head, measures, HUMAN_EAR_FORM, outline, knots);
  assert.deepEqual(actual, drawHumanEar(control, knots, (note) => { expected.push(note); }));
  assert.deepEqual(notes, expected);
  // The neighbours require a first pass for the back rays. The
  // profile and outline comparison share the second pass.
  assert.ok(lists <= 1 && calls - before <= 2 * knots, JSON.stringify({ lists, calls: calls - before }));
});

test.each([4, 8])("the attachment on %i ears reuses both ends of the first crossing", (count) => {
  const head = { tragion: [65, 1500, 0] as AutoMovieVector3Tuple, side: () => 65 };
  let extra = 0;
  for (let i = 0; i < count; ++i) {
    const lengths = { length: 60 + i, breadth: 30, protrusion: 16 };
    const turns: number[] = [];
    const outline = (turn: number) => {
      turns.push(turn);
      return 1;
    };
    const free = shapeHumanEar(head, lengths, undefined, outline);
    const start = turns.length;
    turns.length = 0;
    const attachmentDrop = 16 + i;
    const ear = shapeHumanEar(head, { ...lengths, attachmentDrop }, undefined, outline);
    const measured = turns.slice(start);
    assert.ok(measured.length > 1);
    extra += measured.length - new Set(measured).size;
    const joint = AutoMovieGeometryMath.bracketedRoot((turn) => ear.rooted(turn) - 0.5, 0.5, 0.8, 1e-8);
    const height = (1 + HUMAN_EAR_FORM.from) * lengths.length - attachmentDrop;
    assert.ok(Math.abs(ear.edge(joint)[1] - height) < 0.03);
    assert.deepEqual(ear.edge(joint), free.edge(joint));
  }
  assert.equal(extra, 0);
});

test.each([72, 144])("Reuse the conchal center and skip free strip work on fully rooted ear rays — the rooted margin and the centre of %i rays skip the unused free edge and repeated crus", (knots) => {
  const ear = shapeHumanEar(
    { tragion: [65, 1500, 0], side: () => 65 },
    { length: 64, breadth: 30, protrusion: 16 },
  );
  const [x, y] = ear.middle;
  let centres = 0;
  let offsets = 0;
  let free = 0;
  let buried = 0;
  let full = 0;
  let blending = 0;
  for (let i = 0; i < knots; ++i) {
    const root = ear.rooted(i / knots);
    if (root === 1) ++full;
    else if (root > 0) ++blending;
  }
  assert.ok(full > 0 && blending > 0 && full + blending < knots);
  const measured = drawHumanEar({
    ...ear,
    get narrow() {
      ++offsets;
      return ear.narrow;
    },
    crus(back, up) {
      if (back === x && up === y) ++centres;
      return ear.crus(back, up);
    },
    furrow(turn) {
      if (ear.rooted(turn) === 1) ++buried;
      else ++free;
      return ear.furrow(turn);
    },
  }, knots);
  const control = drawHumanEar(ear, knots);
  assert.deepEqual(measured, control);
  assert.equal(measured.ear.rows[0]!.length, knots);
  // A supplied contour must see every section once in order. It
  // still shares the same shell and hollow and skips buried offsets.
  const sections: [curve: string, turn: number][] = [];
  let suppliedOffsets = 0;
  const supplied = drawHumanEar({
    ...ear,
    get narrow() {
      ++suppliedOffsets;
      return ear.narrow;
    },
    foot(turn) {
      sections.push(["foot", turn]);
      return ear.foot(turn);
    },
    rim(turn) {
      sections.push(["rim", turn]);
      return ear.rim(turn);
    },
    furrow(turn) {
      sections.push(["furrow", turn]);
      return ear.furrow(turn);
    },
  }, knots, undefined, true);
  assert.deepEqual(supplied, control);
  assert.deepEqual(sections, Array.from({ length: knots }, (_, i) => [
    ["foot", i / knots], ["rim", i / knots], ["furrow", i / knots],
  ]).flat());
  assert.equal(suppliedOffsets, knots - full);
  // At this neighbour of one both cubic weights round to one. Force
  // the mixed branch, which still constructs both strips. The hollow
  // uses the unrounded root separately when it limits its own wall.
  const blended = drawHumanEar({
    ...ear,
    rooted: (turn) => Math.min(1 - Number.EPSILON, ear.rooted(turn)),
  }, knots);
  assert.deepEqual(blended.ear, control.ear);
  for (const [i, row] of blended.earHollow.rows.entries())
    for (const [j, point] of row.entries())
      assert.ok(AutoMovieGeometrySolidVector.norm(AutoMovieGeometrySolidVector.sub(point, control.earHollow.rows[i]![j]!)) < ROUND_OFF);
  assert.ok(centres === 1 && buried === 0 && free <= knots - full && offsets <= knots - full,
    JSON.stringify({ centres, free, offsets, buried, full }));
});

test.each([8, 16])("Reuse the conchal center and skip free strip work on fully rooted ear rays — rounding the %i corners of an ear section reads its points once", (count) => {
  // The middle pair coincides. Long corners bind on the 46% limit,
  // while short ones on the same edge turn through their own distance.
  const points = Array.from({ length: count + 2 }, (_, k): AutoMovieVector3Tuple => {
    const i = k > count / 2 ? k - 1 : k;
    return [i, i % 2, i % 3];
  });
  const ways = Array.from({ length: count }, (_, k) => k % 2 ? 2 : 0.25);
  let reads = 0;
  const course = roundHumanCourse(new Proxy(points, {
    get(target, key, receiver) {
      if (typeof key === "string" && /^\d+$/.test(key)) ++reads;
      return Reflect.get(target, key, receiver);
    },
  }), ways);
  assert.equal(course.length, 4 * count);
  for (let i = 0; i < count; ++i) {
    const corner = points[i + 1]!;
    const reach = (point: AutoMovieVector3Tuple): AutoMovieVector3Tuple => {
      const edge = AutoMovieGeometrySolidVector.sub(point, corner);
      const length = AutoMovieGeometrySolidVector.norm(edge);
      return AutoMovieGeometrySolidVector.scale(edge, length ? Math.min(0.46, ways[i]! / length) : 0);
    };
    const a = reach(points[i]!);
    const b = reach(points[i + 2]!);
    for (let j = 0; j < 4; ++j) {
      const t = (2 * j + 1) / 8;
      const offset = AutoMovieGeometrySolidVector.add(AutoMovieGeometrySolidVector.scale(a, (1 - t) * (1 - t)), AutoMovieGeometrySolidVector.scale(b, t * t));
      const miss = AutoMovieGeometrySolidVector.sub(course[4 * i + j]!, AutoMovieGeometrySolidVector.add(corner, offset));
      assert.ok(AutoMovieGeometrySolidVector.norm(miss) < ROUND_OFF);
    }
  }
  assert.ok(reads <= points.length, String(reads));
});
