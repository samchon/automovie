import { AutoMovieGeometryMath, AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_CAST } from "../../../executable/capture/people/HUMAN_CAST";
import { humanBodyAnatomyPrepare } from "../../body-anatomy/body-anatomy/humanBodyAnatomyPrepare";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { drawHumanTestBody } from "../../test/skin-rig/drawHumanTestBody";
import { humanApproximation } from "../../test/skin-rig/humanApproximation";
import { HUMAN_FINGER_FORMS } from "./HUMAN_FINGER_FORMS";
import { HUMAN_PALM_FORM } from "./HUMAN_PALM_FORM";
import { HUMAN_TOE_FORMS } from "./HUMAN_TOE_FORMS";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { sketchHumanFoot } from "./sketchHumanFoot";
import { sketchHumanHand } from "./sketchHumanHand";

/** Breadth of a tube between two places along a line across it. */
function span(tube: IHumanLimbTube, [from, to]: readonly [number, number], across: AutoMovieVector3Tuple): number {
  const along: number[] = Array.from({ length: 31 }, (_, i) => from + (to - from) * i / 30)
    .flatMap((place) => Array.from({ length: 120 }, (_, i) => AutoMovieGeometrySolidVector.dot(tube.at(place, 3 * i), across)));
  return Math.max(...along) - Math.min(...along);
}

test.each([
  ...Object.entries(HUMAN_CAST).map(([name, { parameters }]) => [name, parameters] as const),
  ...Object.entries(HUMAN_TEST_PEOPLE).map(([name, { params }]) => [name, params] as const),
])("the knuckle line of %s sets palm width at the stated girth", (_, parameters) => {
  const definition = humanBodyAnatomyPrepare(parameters);
  const joints = humanCanonicalJointsOf(parameters);
  const { palm } = sketchHumanHand(joints, definition.measures, [], {}, { fingers: {} });
  const axis = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(joints.leftMiddleProximal!, joints.leftHand!))!;
  const line = AutoMovieGeometrySolidVector.sub(joints.leftIndexProximal!, joints.leftLittleProximal!);
  const across = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.cross(axis, AutoMovieGeometrySolidVector.cross(line, axis)))!;
  const breadth = span(palm, [0.7, 1.1], across);
  const asked = definition.hand("left").breadth;
  assert.ok(humanApproximation.size(breadth, asked), `${breadth} for ${asked} mm`);
  const loop = Array.from({ length: 120 }, (_, i) => palm.at(0.874, 3 * i));
  // A taut tape spans hollows. Integrate the widths of the section over
  // a half-turn (Cauchy's perimeter formula), independently of the fitter.
  const { side, front } = palm.frame(0.874);
  let girth = 0;
  for (let i = 0; i < 180; ++i) {
    const angle = Math.PI * i / 180;
    const ray = AutoMovieGeometrySolidVector.add(AutoMovieGeometrySolidVector.scale(side, AutoMovieGeometryMath.cos(angle)), AutoMovieGeometrySolidVector.scale(front, AutoMovieGeometryMath.sin(angle)));
    const widths = loop.map((point) => AutoMovieGeometrySolidVector.dot(ray, point));
    girth += (Math.max(...widths) - Math.min(...widths)) * Math.PI / 180;
  }
  assert.ok(humanApproximation.size(girth, definition.measures.handCircumference),
    `${girth} for ${definition.measures.handCircumference} mm`);
});

test("an impossible hand width keeps the explicit form and reports the failed default fit", () => {
  const { params } = HUMAN_TEST_PEOPLE.averageMan;
  const joints = humanCanonicalJointsOf(params);
  const body = { ...humanBodyAnatomyResolve(params), handCircumference: 170 };
  const notes: Parameters<typeof sketchHumanHand>[2] = [];
  const { palm } = sketchHumanHand(joints, body, notes, {}, { fingers: {} });
  assert.ok(notes.some(({ node, detail }) => node === "palm" && detail.includes("knuckle pads")));
  const explicit: typeof notes = [];
  const { palm: other } = sketchHumanHand(joints, body, explicit, {}, {
    palm: HUMAN_PALM_FORM, fingers: {},
  });
  assert.ok(!explicit.some(({ detail }) => detail.includes("knuckle pads")));
  for (const place of [0.7, 0.874, 1])
    for (const turn of [15, 90, 195, 345])
      assert.deepEqual(palm.at(place, turn), other.at(place, turn));
});

/** Middle of a section, and the way out of its plane as its points turn. */
function planeOf(row: readonly AutoMovieVector3Tuple[]): { readonly middle: AutoMovieVector3Tuple; readonly normal: AutoMovieVector3Tuple } {
  const middle: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.scale(row.reduce((sum, point) => AutoMovieGeometrySolidVector.add(sum, point)), 1 / row.length);
  return { middle, normal: AutoMovieGeometrySolidVector.unit(row.reduce<AutoMovieVector3Tuple>((sum, point, i) =>
    AutoMovieGeometrySolidVector.add(sum, AutoMovieGeometrySolidVector.cross(AutoMovieGeometrySolidVector.sub(point, middle), AutoMovieGeometrySolidVector.sub(row[(i + 1) % row.length]!, middle))), [0, 0, 0]))! };
}

test.each(["averageWoman", "averageMan", "smallWoman", "child"] as const)(
  "every section of a digit of %s goes on from the one before it", (name): void => {
    // The arm leads the palm, and so the roots that dive into it.
    const { sketches } = drawHumanTestBody(HUMAN_TEST_PEOPLE[name].params, undefined, "limbs");
    const folds: string[] = Object.keys({ ...HUMAN_FINGER_FORMS, ...HUMAN_TOE_FORMS }).flatMap((part) => {
      const { rows, places } = sketches[part]!;
      const planes: ReturnType<typeof planeOf>[] = rows.map(planeOf);
      // The points of the free end turn round the way in which a digit goes on.
      const way: number = Math.sign(AutoMovieGeometrySolidVector.dot(planes.at(-1)!.normal, AutoMovieGeometrySolidVector.sub(planes.at(-1)!.middle, planes[0]!.middle)));
      // Way out of the skin between a point, the next one round and the same one of the next section. Skin that runs back on itself turns it over.
      const outs: AutoMovieVector3Tuple[][] = rows.slice(1).map((next, i) => rows[i]!.map((point, j, row) =>
        AutoMovieGeometrySolidVector.cross(AutoMovieGeometrySolidVector.sub(row[(j + 1) % row.length]!, point), AutoMovieGeometrySolidVector.sub(next[j]!, point))));
      const over: string[] = outs.slice(1).flatMap((next, i) => {
        const turned: number = next.filter((out, j) => AutoMovieGeometrySolidVector.dot(out, outs[i]![j]!) < 0).length;
        return turned ? [`${part} at ${places?.[i + 1]?.toFixed(3) ?? i + 1}: ${turned} points turn over`] : [];
      });
      return [...over, ...planes.slice(1).flatMap(({ middle, normal }, i) => {
        const before: ReturnType<typeof planeOf> = planes[i]!;
        const [turn, ahead]: [number, number] = [AutoMovieGeometrySolidVector.dot(normal, before.normal), way * AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(middle, before.middle), before.normal)];
        return turn > 0 && ahead > 0 ? [] : [`${part} at ${places?.[i + 1]?.toFixed(3) ?? i + 1}: turn ${turn.toFixed(2)}, ahead ${ahead.toFixed(2)}`];
      })];
    });
    assert.deepEqual(folds, []);
  },
);

test.each(["averageWoman", "averageMan", "smallWoman", "child"] as const)(
  "the back of the toes of %s goes on from that of the foot", (name): void => {
    const { params } = HUMAN_TEST_PEOPLE[name];
    const [joints, body] = [humanCanonicalJointsOf(params), humanBodyAnatomyResolve(params)];
    const { sole, parts } = sketchHumanFoot(joints, body, { girdle: body.ankleCircumference / (2 * Math.PI) }, []);
    // Where the foot begins to close, both skins still lie beside each other.
    const end: number = sole.reach.round!.find(({ from, to }) => to > from)!.from;
    const steps: string[] = Object.keys(HUMAN_TOE_FORMS).flatMap((toe) => {
      const ridge: AutoMovieVector3Tuple[] = parts[toe]!.rows.map((row) => row.reduce((top, point) => (point[1] > top[1] ? point : top)));
      const way = (point: AutoMovieVector3Tuple): number => Math.abs((sole.placeOf(point) ?? sole.reach.to) - end);
      const top: AutoMovieVector3Tuple = ridge.reduce((best, point) => (way(point) < way(best) ? point : best));
      const under: number = -sole.over(top, end);
      // Own: 4 mm, less than half of the step of 9 mm that showed across the foot. The join rounds what is left.
      return Math.abs(under) <= 4 ? [] : [`${toe} ${under.toFixed(1)} under the back of the foot`];
    });
    assert.deepEqual(steps, []);
  },
);

test.each(["averageWoman", "averageMan", "smallWoman", "largeMan", "child"] as const)(
  "the hand and the foot of %s are as broad as stated", (name): void => {
    const { params } = HUMAN_TEST_PEOPLE[name];
    const [joints, body] = [humanCanonicalJointsOf(params), humanBodyAnatomyResolve(params)];
    const { hands, feet } = params.extremities!;
    const { palm: hand } = sketchHumanHand(joints, body, []);
    const { sole } = sketchHumanFoot(joints, body, { girdle: body.ankleCircumference / (2 * Math.PI) }, []);
    const palm: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(joints.leftMiddleProximal!, joints.leftHand!))!;
    const knuckles: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(joints.leftIndexProximal!, joints.leftLittleProximal!);
    // The breadth is taken square to the long axis of the foot, along which the heads of the first two metatarsals stand level.
    const heads: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.sub(joints.leftToe2Proximal!, joints.leftHalluxProximal!);
    const sizes = [
      ["handBreadth", hands!.left.handBreadth!, span(hand, [0.7, 1.1], AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.sub(knuckles, AutoMovieGeometrySolidVector.scale(palm, AutoMovieGeometrySolidVector.dot(knuckles, palm))))!)],
      ["footBreadth", feet!.left.footBreadth!, span(sole, [0.7, 1.15], AutoMovieGeometrySolidVector.unit([heads[0], 0, heads[2]])!)],
    ] as const;
    assert.deepEqual(
      sizes.flatMap(([size, asked, drawn]) => (!humanApproximation.size(drawn, asked) ? [`${size} ${asked.toFixed(1)}, drawn ${drawn.toFixed(1)}`] : [])), []);
  },
);
