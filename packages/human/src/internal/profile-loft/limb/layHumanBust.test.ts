import type { AutoMovieVector3Tuple } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { HUMAN_TRUNK_FORM } from "./HUMAN_TRUNK_FORM";
import { layHumanBust } from "./layHumanBust";
import { prepareHumanLimbTube } from "./prepareHumanLimbTube";

test("an impossible bust width reports the missing tape before looking for the neck", (): void => {
  const form = HUMAN_TRUNK_FORM;
  const way: AutoMovieVector3Tuple[] = [[0, 0, 0], [0, 100, 0]];
  const tube = prepareHumanLimbTube({
    reach: { root: 0, from: 0, tip: 4, to: 5, depth: 0 },
    stations: [0, 5].map((place) => ({ place, girth: { chestCircumference: 1 }, ratio: 1, square: 0, side: 0, front: 0 })),
    swellings: {},
  }, way, [0, 0, 1], { chestCircumference: 200 } as Parameters<typeof prepareHumanLimbTube>[3]);
  let reads: number = 0;
  const laid = { form, tube: { ...tube, at: (place: number, turn: number): AutoMovieVector3Tuple => {
    ++reads;
    return tube.at(place, turn);
  } } };
  const missing: string[] = [];
  for (const sideNeckToBustPoint of [undefined, 163]) {
    const result = layHumanBust(form, way, laid, {
      sex: "female", bustPointWidth: 200, sideNeckPointHeight: 400, sideNeckToBustPoint,
    }, undefined, (key, _, asked, reason) => missing.push(`${key} ${asked} ${reason}`));
    assert.equal(result, undefined);
    assert.equal(reads, sideNeckToBustPoint === undefined ? 0 : 2);
  }
  assert.equal(missing.length, 1);
  assert.match(missing[0]!, /sideNeckToBustPoint 163 .*200/u);
});
