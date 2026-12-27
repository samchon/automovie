import assert from "node:assert/strict";

import { nclose } from "@automovie/config";
import { AutoMovieGeometryMath as M, AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieConstructionDiagnostic } from "@automovie/interface";
import { test } from "vitest";

import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { humanHeadAnatomyResolve } from "../../head/head-anatomy/humanHeadAnatomyResolve";
import { HUMAN_SKIN_ACCURACY } from "../../skin-rig/HUMAN_SKIN_ACCURACY";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { layHumanTestNeck } from "../../test/skin-rig/layHumanTestNeck";
import { HUMAN_EAR_FACTORIES } from "./HUMAN_EAR_FACTORIES";
import { drawHumanEar } from "./drawHumanEar";
import { layHumanFace } from "./layHumanFace";
import { shapeHumanEar } from "./shapeHumanEar";

/** Differences and quotients of places a few centimetres from the origin. */
const ROUND_OFF: number = 1e-9;
/** A corner turns within half a helix, and its last point lies an eighth of the curve before its end. */
const ROUNDING: number = 0.5 / (8 * 8);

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
    const drawn = drawHumanEar({
      ...ear, place: (point) => point,
      head: (back, up, place) => {
        if (back === ear.middle[0] && up === ear.middle[1]) ++centre;
        return ear.head(back, up, place);
      },
    }, reach.length, report);
    assert.equal(centre, 1);
    const turns: readonly number[] = [...new Set([72, reach.length].flatMap((n) =>
      Array.from({ length: n }, (_, i) => i / n)))].sort((a, b) => a - b);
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
      const out: AutoMovieVector3Tuple = V.unit(V.sub(edge, middle))!;
      const far = (point: AutoMovieVector3Tuple): number => V.dot(out, V.sub(flat(point), middle));
      // The outline leaves its authored place only as far as the helix needs beside the concha.
      const shift: number = V.norm(V.sub(edge, requested(turn)));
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
      assert.ok(nclose(V.norm(V.sub(flat(ear.edge(Number(at))), requested(Number(at)))), most, ROUND_OFF));
    }
    // Radius on each axis against the plain ray, so both scales of the ear cancel in a quotient.
    const radius = (turn: number): readonly [back: number, up: number] => {
      const [back, up] = V.sub(requested(turn), middle);
      return [back / M.sin(2 * Math.PI * turn), up / -M.cos(2 * Math.PI * turn)];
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
