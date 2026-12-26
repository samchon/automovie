import { AutoMovieGeometrySolidVector as V } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { sketchHumanFoot } from "./sketchHumanFoot";
import { sketchHumanHand } from "./sketchHumanHand";

/** Breadth of a tube between two places along a line across it. */
function span(tube: IHumanLimbTube, [from, to]: readonly [number, number], across: AutoMovieVector3Tuple): number {
  const along: number[] = Array.from({ length: 31 }, (_, i) => from + (to - from) * i / 30)
    .flatMap((place) => Array.from({ length: 120 }, (_, i) => V.dot(tube.at(place, 3 * i), across)));
  return Math.max(...along) - Math.min(...along);
}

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
