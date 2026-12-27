import assert from "node:assert/strict";

import { AutoMovieGeometryMath, AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic } from "@automovie/interface";
import { test } from "vitest";

import { HUMAN_CAST } from "../../../executable/capture/people/HUMAN_CAST";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { humanHeadAnatomyResolve } from "../../head/head-anatomy/humanHeadAnatomyResolve";
import { humanSuprasternaleForward } from "../../head/head-joints/humanSuprasternaleForward";
import { leanHumanNeckTape } from "../../measure-landmarks/leanHumanNeckTape";
import { placeHumanNeckTape } from "../../measure-landmarks/placeHumanNeckTape";
import { drawHumanHead } from "../face/drawHumanHead";
import { floorHumanChin } from "../face/floorHumanChin";
import { layHumanFace } from "../face/layHumanFace";
import { HUMAN_HEAD_REACH } from "./HUMAN_HEAD_REACH";
import { layHumanTrunk } from "./layHumanTrunk";
import { prepareHumanBodyDrawing } from "./prepareHumanBodyDrawing";
import { prepareHumanLimbTube } from "./prepareHumanLimbTube";
import { seatHumanHead } from "./seatHumanHead";
import { squareHumanNeckTape } from "./squareHumanNeckTape";
import { tapeHumanNeckBase } from "./tapeHumanNeckBase";
import { tapeHumanPlane } from "./tapeHumanPlane";
import { tapeHumanPoints } from "./tapeHumanPoints";

/** Radius of a neck, and the ways of the throat and the nape from its bones, of which the throat is the nearer one. */
const NECK: number = 40;
const DEEP: { readonly front: number; readonly back: number } = { front: 38, back: 62 };
/** Radius of the trunk where the neck ends, and the degrees by which the shoulders fall from there. */
const FOOT: number = 50;
const FALL: number = 20 * Math.PI / 180;
/** Millimetres between two joints of the upright bone. */
const BONE: number = 200;
const [FIRST, TIP]: readonly [number, number] = [2.83, 3.4];
const TURNS: readonly number[] = Array.from({ length: 36 }, (_, i) => 10 * i - 90);
/** The nearest point of the trunk is looked for on a net of points. */
const NET: number = 0.6;

/** Half breadth of the shoulders, which widen below the neck alone. The throat and the nape are upright. */
const wide = (place: number): number => FOOT + Math.max(0, BONE * (3 - place)) * AutoMovieGeometryMath.cos(FALL) / AutoMovieGeometryMath.sin(FALL);
function radiusOf(place: number, angle: number): number {
  const [cos, sin]: [number, number] = [AutoMovieGeometryMath.cos(angle), AutoMovieGeometryMath.sin(angle)];
  return 1 / AutoMovieGeometryMath.hypot(cos / wide(place), sin / (sin > 0 ? DEEP.front : DEEP.back));
}
const at = (place: number, turn: number): AutoMovieVector3Tuple => {
  const angle: number = turn * Math.PI / 180;
  const radius: number = radiusOf(place, angle);
  return [radius * AutoMovieGeometryMath.cos(angle), BONE * place, radius * AutoMovieGeometryMath.sin(angle)];
};
const TRUNK: Parameters<typeof seatHumanHead>[1] = {
  reach: { from: 0, root: 1, tip: TIP, to: 5, depth: 0 }, at,
  placeOf: ([, y]) => y / BONE,
  frame: (place) => ({ origin: [0, BONE * place, 0], front: [0, 0, 1], side: [1, 0, 0], along: [0, 1, 0] }),
  bearing: ([x, , z]) => ({ direction: AutoMovieGeometryMath.atan2(z, x) * 180 / Math.PI, out: V.unit([x, 0, z])! }),
  over: ([x, y, z]) => AutoMovieGeometryMath.hypot(x, z) - radiusOf(y / BONE, AutoMovieGeometryMath.atan2(z, x)),
};

/** Shortest way from a point to the trunk's skin. */
function wayTo(point: AutoMovieVector3Tuple): number {
  let least: number = Infinity;
  for (let place: number = 2.4; place <= 3.4; place += 0.01) for (let turn: number = -180; turn < 180; turn += 3)
    least = Math.min(least, V.norm(V.sub(at(place, turn), point)));
  return least;
}

test("the root of the head begins as deep under every skin of the trunk as the join asks", (): void => {
  // The head's own root is narrower than the shoulders, so it lies far inside them already.
  const { rows: [first], start } = seatHumanHead({ detail: 1, rows: [TURNS.map((turn): AutoMovieVector3Tuple => {
    // It leans over the sections of the trunk, too.
    const place: number = FIRST + 0.1 * AutoMovieGeometryMath.sin(turn * Math.PI / 180);
    const [x, y, z]: AutoMovieVector3Tuple = at(place, turn);
    return [x * FOOT / wide(place), y, z];
  })] }, TRUNK, NECK, NECK);
  const shallow: string[] = first!.map(wayTo).flatMap((way, i) => (way < HUMAN_HEAD_REACH.depth * NECK - NET ? [`${way.toFixed(2)} mm in the direction ${TURNS[i]}`] : []));
  assert.deepEqual(shallow, []);
  // The point that closes the root lies inside the ring, round which its faces go once.
  const turned: number[] = first!.map((point, i) => V.cross(V.sub(point, start!), V.sub(first![(i + 1) % first!.length]!, start!))[1]);
  assert.ok(turned.every((one) => one < 0), `${turned.map((one) => one.toFixed(2)).join(" ")}`);
});

test("the jaw and the floor under the chin stay where they stand off the neck", (): void => {
  // Half a neck's radius before the skin, both under and over the place at which the neck of the trunk ends.
  const stand = (place: number): AutoMovieVector3Tuple[] => TURNS.map((turn) => {
    const point: AutoMovieVector3Tuple = at(place, turn);
    return V.add(point, V.scale(TRUNK.bearing(point, place).out, NECK / 2));
  });
  const rows: AutoMovieVector3Tuple[][] = [TURNS.map((turn) => at(FIRST, turn)), stand(TIP - 0.2), stand(TIP + 0.05), stand(TIP + 0.3)];
  const { rows: [, ...seated] } = seatHumanHead({ detail: 1, rows }, TRUNK, NECK, NECK);
  // ESTIMATE: a tenth of a millimetre is not seen.
  for (const [i, row] of seated.entries()) for (const [k, point] of row.entries()) assert.ok(V.norm(V.sub(point, rows[i + 1]![k]!)) < 0.1, `row ${i}: ${point} for ${rows[i + 1]![k]}`);
});

test.each([0, 100])("a root straddling the end plane still closes entirely inside one neck section at offset %i", (offset) => {
  const root = TURNS.map((turn): AutoMovieVector3Tuple => {
    const angle = turn * Math.PI / 180;
    const place = TIP - 0.1 + 0.2 * AutoMovieGeometryMath.sin(angle);
    return [80 * AutoMovieGeometryMath.cos(angle), BONE * place, offset + 80 * AutoMovieGeometryMath.sin(angle)];
  });
  const trunk: typeof TRUNK = {
    ...TRUNK, reach: { ...TRUNK.reach, to: TIP + 0.05 },
    at(place, turn) {
      assert.ok(place >= 0 && place <= TIP + 0.05, String(place));
      return at(place, turn);
    },
    placeOf: (point) => point[1] > BONE * (TIP + 0.05) ? null : TRUNK.placeOf(point),
  };
  const seated = seatHumanHead({ detail: 1, rows: [root] }, trunk, NECK, NECK);
  const row = seated.rows[0]!;
  const centre = seated.start!;
  const place = centre[1] / BONE;
  assert.ok(place < TIP);
  for (const [i, point] of row.entries()) {
    assert.ok(Math.abs(point[1] - centre[1]) < 1e-9);
    assert.ok(wayTo(point) >= HUMAN_HEAD_REACH.depth * NECK - NET);
    const next = row[(i + 1) % row.length]!;
    assert.ok(V.cross(V.sub(point, centre), V.sub(next, centre))[1] < 0);
  }
});

test("a doubly wound projection still makes one closing fan", () => {
  const row = TURNS.map((turn) => at(FIRST, 2 * turn + 90));
  const { rows, start } = seatHumanHead({ detail: 1, rows: [row] }, TRUNK, NECK, NECK);
  const rays = rows[0]!.map((p) => V.sub(p, start!));
  let angle = 0;
  for (const [i, ray] of rays.entries()) {
    const next = rays[(i + 1) % rays.length]!;
    const sine = -V.cross(ray, next)[1];
    assert.ok(sine > 0);
    angle += AutoMovieGeometryMath.atan2(sine, V.dot(ray, next));
  }
  assert.ok(Math.abs(angle - 2 * Math.PI) < 1e-9);
});

test("the root of the head leaves the skin of the neck without a slope", (): void => {
  // At a tenth of its way down a root with a slope would already lie a tenth of its depth under the skin.
  const place: number = TIP - 0.1 * (TIP - FIRST);
  const { rows: [, row, on] } = seatHumanHead({ detail: 1, rows: [FIRST, place, TIP].map((one) => TURNS.map((turn) => at(one, turn))) }, TRUNK, NECK, NECK);
  for (const point of row!) {
    const off: number = TRUNK.over(point, place);
    assert.ok(off < 0 && off > -0.02 * DEEP.back, `${off.toFixed(2)} mm`);
  }
  for (const [i, point] of on!.entries()) assert.ok(V.norm(V.sub(point, at(TIP, TURNS[i]!))) < 1e-9);
});


test.each([12, 24])("a missing root stops after the first %s points and an exterior root seats inside", (n): void => {
  const ring: AutoMovieVector3Tuple[] = Array.from({ length: n }, (_, i) => {
    const turn: number = 2 * Math.PI * i / n;
    return [80 * AutoMovieGeometryMath.cos(turn), 600, 80 * AutoMovieGeometryMath.sin(turn)];
  });
  const head = { detail: 1, rows: [ring, ring.map(([x, , z]): AutoMovieVector3Tuple => [x, 700, z])] };
  let projections: number = 0;
  let reads: number = 0;
  const cylinder: typeof TRUNK = {
    ...TRUNK,
    at(place, turn) {
      ++reads;
      const angle: number = turn * Math.PI / 180;
      return [40 * AutoMovieGeometryMath.cos(angle), BONE * place, 40 * AutoMovieGeometryMath.sin(angle)];
    },
    over: ([x, , z]) => AutoMovieGeometryMath.hypot(x, z) - 40,
  };
  assert.equal(seatHumanHead(head, { ...cylinder, placeOf: () => { ++projections; return null; } }, 40, 40), head);
  assert.equal(projections, n);
  assert.equal(reads, 0);
  const { rows, start } = seatHumanHead(head, cylinder, 40, 40);
  assert.equal(reads, 25 * 13);
  for (const point of [...rows[0]!, start!]) assert.ok(cylinder.over(point, 3) < -28.552);
  assert.deepEqual(rows[1], head.rows[1]);
});

test.each(["luiza", "karim"] as const)("the seated neck of %s keeps the tape in the same oblique plane", (name) => {
  const params = HUMAN_CAST[name]!.parameters;
  const body = humanBodyAnatomyResolve(params);
  const identity = humanHeadAnatomyResolve(params, body);
  const joints = humanCanonicalJointsOf(params);
  const notes: IAutoMovieConstructionDiagnostic[] = [];
  const chin = floorHumanChin(joints.leftEye!, body, identity);
  const trunk = layHumanTrunk(joints, body, notes, undefined, chin);
  const { form, way, tube, neck } = trunk;
  const draw = prepareHumanBodyDrawing(body);
  const { head, lids, mouth } = layHumanFace(joints, body, identity, neck, notes);
  const raw = drawHumanHead(head, lids, mouth);
  const seated = draw.head(tube, raw);
  const torso = draw.torso(trunk);
  const own = prepareHumanLimbTube({ ...form, reach: { ...form.reach, tipDepth: 0 } },
    way, [0, 0, 1], body, undefined, undefined, true);
  const tip = tube.reach.tip!;
  const base = tapeHumanNeckBase(own.at, {
    cervicale: form.stations.find((s) => s.level === "cervicale")!.place,
    sideNeck: body.sideNeckPointHeight,
    low: form.stations.find((s) => s.level === "suprasternale")!.place,
    high: tip,
  });
  const notch: AutoMovieVector3Tuple = [0, body.suprasternaleHeight, body.cervicaleForward + humanSuprasternaleForward(body)];
  const point = placeHumanNeckTape(chin, [notch, own.at(tip, 90)], [base.back, base.middle]);
  const limit = leanHumanNeckTape(point, joints.atlas!, body.neckCircumference);
  for (const flip of [false, true]) {
    const readings: { normal: AutoMovieVector3Tuple; own: number | null; trunk: number; raw: number | null; seated: number | null; joined: number }[] = [];
    const shortest = squareHumanNeckTape((normal) => {
      const front = V.cross([1, 0, 0], normal);
      const cut = ({ rows, start, end }: typeof raw): [number, number][] => {
        const points: [number, number][] = [];
        const above = (a: AutoMovieVector3Tuple) => V.dot(normal, V.sub(a, point));
        const edge = (a: AutoMovieVector3Tuple, b: AutoMovieVector3Tuple) => {
          const low = above(a);
          const high = above(b);
          if ((low < 0) === (high < 0)) return;
          const p = V.add(a, V.scale(V.sub(b, a), low / (low - high)));
          points.push([p[0], V.dot(p, front)]);
        };
        rows.forEach((row, i) => row.forEach((a, j) => {
          const k = (j + 1) % row.length;
          edge(a, row[k]!);
          if (i === 0 && start) edge(a, start);
          if (i === rows.length - 1 && end) edge(a, end);
          if (!i) return;
          edge(a, rows[i - 1]![j]!);
          if (flip) edge(a, rows[i - 1]![k]!);
          else edge(row[k]!, rows[i - 1]![j]!);
        }));
        // The tape can pass entirely below a short head root. Its
        // absence needs a separating plane for both caps and all rows.
        if (points.length === 0) {
          assert.ok(rows.every((row) => row.every((p) => above(p) > 0)));
          assert.ok(!start || above(start) > 0);
          assert.ok(!end || above(end) > 0);
        } else assert.ok(points.length >= 3);
        return points;
      };
      const bodyCut = cut(torso);
      assert.ok(bodyCut.length >= 3);
      const rawCut = cut(raw);
      const headCut = cut(seated);
      const joined = tapeHumanPoints([...bodyCut, ...headCut]);
      readings.push({ normal, own: tapeHumanPlane(own, { point, normal }, tip, 0.08),
        trunk: tapeHumanPoints(bodyCut), raw: rawCut.length ? tapeHumanPoints(rawCut) : null,
        seated: headCut.length ? tapeHumanPoints(headCut) : null, joined });
      return joined;
    }, limit);
    assert.ok(shortest !== null);
    assert.ok(readings.some((r) => r.raw !== null), JSON.stringify({ point, flip, readings }));
    assert.ok(readings.some((r) => r.seated !== null), JSON.stringify({ point, flip, readings }));
    const asked = body.neckCircumference;
    assert.ok(Math.abs(shortest - asked) <= Math.max(2, 0.005 * asked),
      JSON.stringify({ asked, point, flip, shortest, readings, notes }));
  }
});
