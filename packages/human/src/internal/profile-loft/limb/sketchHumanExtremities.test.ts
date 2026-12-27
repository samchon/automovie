import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import { drawHumanTestBody } from "../../test/skin-rig/drawHumanTestBody";
import { HUMAN_FINGER_FORMS } from "./HUMAN_FINGER_FORMS";
import { HUMAN_TOE_FORMS } from "./HUMAN_TOE_FORMS";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { sketchHumanFoot } from "./sketchHumanFoot";
import { sketchHumanHand } from "./sketchHumanHand";

/** Breadth of a tube between two places along a line across it. */
function span(tube: IHumanLimbTube, [from, to]: readonly [number, number], across: AutoMovieVector3Tuple): number {
  const along: number[] = Array.from({ length: 31 }, (_, i) => from + (to - from) * i / 30)
    .flatMap((place) => Array.from({ length: 120 }, (_, i) => V.dot(tube.at(place, 3 * i), across)));
  return Math.max(...along) - Math.min(...along);
}

/** Middle of a section, and the way out of its plane as its points turn. */
function planeOf(row: readonly AutoMovieVector3Tuple[]): { readonly middle: AutoMovieVector3Tuple; readonly normal: AutoMovieVector3Tuple } {
  const middle: AutoMovieVector3Tuple = V.scale(row.reduce((sum, point) => V.add(sum, point)), 1 / row.length);
  return { middle, normal: V.unit(row.reduce<AutoMovieVector3Tuple>((sum, point, i) =>
    V.add(sum, V.cross(V.sub(point, middle), V.sub(row[(i + 1) % row.length]!, middle))), [0, 0, 0]))! };
}

test.each(["averageWoman", "averageMan", "smallWoman", "child"] as const)(
  "every section of a digit of %s goes on from the one before it", (name): void => {
    // The arm leads the palm, and so the roots that dive into it.
    const { sketches } = drawHumanTestBody(HUMAN_TEST_PEOPLE[name].params, undefined, "limbs");
    const folds: string[] = Object.keys({ ...HUMAN_FINGER_FORMS, ...HUMAN_TOE_FORMS }).flatMap((part) => {
      const { rows, places } = sketches[part]!;
      const planes: ReturnType<typeof planeOf>[] = rows.map(planeOf);
      // The points of the free end turn round the way in which a digit goes on.
      const way: number = Math.sign(V.dot(planes.at(-1)!.normal, V.sub(planes.at(-1)!.middle, planes[0]!.middle)));
      // Way out of the skin between a point, the next one round and the same one of the next section. Skin that runs back on itself turns it over.
      const outs: AutoMovieVector3Tuple[][] = rows.slice(1).map((next, i) => rows[i]!.map((point, j, row) =>
        V.cross(V.sub(row[(j + 1) % row.length]!, point), V.sub(next[j]!, point))));
      const over: string[] = outs.slice(1).flatMap((next, i) => {
        const turned: number = next.filter((out, j) => V.dot(out, outs[i]![j]!) < 0).length;
        return turned ? [`${part} at ${places?.[i + 1]?.toFixed(3) ?? i + 1}: ${turned} points turn over`] : [];
      });
      return [...over, ...planes.slice(1).flatMap(({ middle, normal }, i) => {
        const before: ReturnType<typeof planeOf> = planes[i]!;
        const [turn, ahead]: [number, number] = [V.dot(normal, before.normal), way * V.dot(V.sub(middle, before.middle), before.normal)];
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
    const palm: AutoMovieVector3Tuple = V.unit(V.sub(joints.leftMiddleProximal!, joints.leftHand!))!;
    const knuckles: AutoMovieVector3Tuple = V.sub(joints.leftIndexProximal!, joints.leftLittleProximal!);
    // The breadth is taken square to the long axis of the foot, along which the heads of the first two metatarsals stand level.
    const heads: AutoMovieVector3Tuple = V.sub(joints.leftToe2Proximal!, joints.leftHalluxProximal!);
    const sizes = [
      ["handBreadth", hands!.left.handBreadth!, span(hand, [0.7, 1.1], V.unit(V.sub(knuckles, V.scale(palm, V.dot(knuckles, palm))))!)],
      ["footBreadth", feet!.left.footBreadth!, span(sole, [0.7, 1.15], V.unit([heads[0], 0, heads[2]])!)],
    ] as const;
    assert.deepEqual(
      sizes.flatMap(([size, asked, drawn]) => (Math.abs(drawn - asked) > Math.max(2, 0.005 * asked) ? [`${size} ${asked.toFixed(1)}, drawn ${drawn.toFixed(1)}`] : [])), []);
  },
);
