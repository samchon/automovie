import { AutoMovieGeometryMath, AutoMovieGeometrySolidVector } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieHumanBodyMeasures } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { F1_PARAMETERS } from "../../../executable/F1_PARAMETERS";
import { M_AVERAGE_PARAMETERS } from "../../../executable/M_AVERAGE_PARAMETERS";
import { humanBodyAnatomyResolve } from "../../body-anatomy/body-anatomy/humanBodyAnatomyResolve";
import { humanCanonicalJointsOf } from "../../canonical-body/canonical-bind/humanCanonicalJointsOf";
import { HUMAN_FINGER_FORMS } from "./HUMAN_FINGER_FORMS";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { layHumanDigit } from "./layHumanDigit";
import { prepareHumanLimbTube } from "./prepareHumanLimbTube";
import { sizeHumanDigit } from "./sizeHumanDigit";

const BACK: AutoMovieVector3Tuple = [0, 1, 0];

/** Way round the skin of a digit at a place, read at every degree. */
function girthOf(tube: IHumanLimbTube, place: number): number {
  const points: AutoMovieVector3Tuple[] = Array.from({ length: 360 }, (_, direction) => tube.at(place, direction));
  return points.reduce((sum, [x, y, z], i) => {
    const [a, b, c] = points[(i + 1) % points.length]!;
    return sum + AutoMovieGeometryMath.hypot(a - x, b - y, c - z);
  }, 0);
}

describe.each(Object.entries({ F1: F1_PARAMETERS, "average man": M_AVERAGE_PARAMETERS }))("a finger of %s with a girth of its own", (_, parameters): void => {
  const body: IAutoMovieHumanBodyMeasures = humanBodyAnatomyResolve(parameters);
  const joints: Readonly<Record<string, AutoMovieVector3Tuple>> = humanCanonicalJointsOf(parameters);
  const draw = (name: string, own?: number): IHumanLimbTube => {
    const form = sizeHumanDigit(HUMAN_FINGER_FORMS[name]!, body, own);
    return prepareHumanLimbTube(form.skin, ...layHumanDigit(form, joints, BACK), body);
  };

  test.each(Object.keys(HUMAN_FINGER_FORMS))("has it where a ring sits: %s", (name): void => {
    const { ring, skin } = HUMAN_FINGER_FORMS[name]!;
    const { place } = skin.stations[ring!]!;
    for (const own of [48, 54, 62]) {
      const drawn: number = girthOf(draw(name, own), place);
      assert.ok(Math.abs(drawn - own) < 0.5, `${drawn} is not ${own}`);
    }
  });

  test("the two joints follow the ring girth without changing the bone path", () => {
    const usual = draw("middle");
    for (const own of [48, 62]) {
      const sized = draw("middle", own);
      // The two joint stations share the same measured hand circumference.
      for (const [place, share] of [[2, 0.3275], [3, 0.272]] as const) {
        assert.ok(Math.abs(girthOf(sized, place) - own * share / 0.3285) < 0.5);
        assert.deepEqual(sized.frame(place).origin, usual.frame(place).origin);
      }
      assert.deepEqual(sized.frame(sized.reach.to).origin, usual.frame(usual.reach.to).origin);
    }
  });

  test("the thumb calliper spans the joint across the local bone", () => {
    const thumb = HUMAN_FINGER_FORMS.thumb!;
    const bones = layHumanDigit(thumb, joints, BACK);
    const [[, proximal, distal, tip]] = bones;
    const usual = prepareHumanLimbTube(thumb.skin, ...bones, body);
    // At a bend the quadratic centre line joins the two bone midpoints.
    // The distal joint controls it, while the skin ends on the tip itself.
    const centre = AutoMovieGeometrySolidVector.combine([[1 / 8, proximal!], [3 / 4, distal!], [1 / 8, tip!]]);
    for (const share of [0.95, 1.05]) {
      const thumbBreadth = body.thumbBreadth * share;
      const tube = prepareHumanLimbTube(thumb.skin, ...bones, { ...body, thumbBreadth });
      const { side, origin } = tube.frame(2);
      const across = Array.from({ length: 360 }, (_, turn) => AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(tube.at(2, turn), origin), side));
      assert.ok(Math.abs(Math.max(...across) - Math.min(...across) - thumbBreadth) <= 0.1);
      assert.ok(Math.abs(girthOf(tube, 2) - 0.338 * body.handCircumference) < 0.5);
      assert.deepEqual(distal, joints.leftThumbDistal);
      assert.deepEqual(proximal, joints.leftThumbProximal);
      assert.deepEqual(origin, centre);
      assert.deepEqual(tube.frame(2), usual.frame(2));
      assert.deepEqual(tube.frame(3).origin, tip);
      assert.deepEqual(tube.frame(tube.reach.to), usual.frame(usual.reach.to));
    }
  });

  test("is thicker by one share from its ring to its tip", (): void => {
    const usual: IHumanLimbTube = draw("ring");
    const [ring, joint]: [number, number] = [girthOf(usual, 1.55), girthOf(usual, 2.5)];
    const thick: IHumanLimbTube = draw("ring", 1.15 * ring);
    assert.ok(Math.abs(girthOf(thick, 2.5) - 1.15 * joint) < 0.1);
  });
});
