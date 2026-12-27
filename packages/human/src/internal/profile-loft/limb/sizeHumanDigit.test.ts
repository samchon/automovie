import { AutoMovieGeometryMath } from "@automovie/geometry";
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

  test("is thicker by one share from its ring to its tip", (): void => {
    const usual: IHumanLimbTube = draw("ring");
    const [ring, joint]: [number, number] = [girthOf(usual, 1.55), girthOf(usual, 2.5)];
    const thick: IHumanLimbTube = draw("ring", 1.15 * ring);
    assert.ok(Math.abs(girthOf(thick, 2.5) - 1.15 * joint) < 0.1);
  });
});
