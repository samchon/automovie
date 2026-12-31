import type { IAutoMovieHumanParameters } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { humanApproximation } from "../../test/skin-rig/humanApproximation";
import { HUMAN_CAST } from "../../../executable/capture/people/HUMAN_CAST";
import { HUMAN_MEASURE_PLANES } from "../../measure-landmarks/HUMAN_MEASURE_PLANES";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import type { IHumanTestBody } from "../../test/skin-rig/IHumanTestBody";
import type { IHumanTestLeg } from "../../test/skin-rig/IHumanTestLeg";
import { drawHumanTestBody } from "../../test/skin-rig/drawHumanTestBody";
import { readHumanOutlineSupport } from "../../test/skin-rig/readHumanOutlineSupport";
import { readHumanTestLeg } from "../../test/skin-rig/readHumanTestLeg";
import { tellHumanTestLeg } from "../../test/skin-rig/tellHumanTestLeg";

const PEOPLE: readonly (readonly [string, IAutoMovieHumanParameters])[] = [
  ...(["averageWoman", "averageMan", "largeMan", "heavyMan"] as const).map((name) => [name, HUMAN_TEST_PEOPLE[name].params] as const),
  // A slight and a heavy woman of one stature, and the young of 8, 10, 14 and 16 years.
  ...["hana", "imani", "eli", "mai", "alex", "ada"].map((name) => [name, HUMAN_CAST[name]!.parameters] as const),
];

/** Change of the slope over 10 mm that a skin with a radius of 30 mm has. A sharper turn shows as an edge. */
const EDGE: number = 10 / 30;

function checkSizes(sizes: readonly IHumanTestLeg.ISize[], detail: () => string): void {
  const wrong: string[] = sizes.flatMap(({ name, asked, drawn }) =>
    (!humanApproximation.size(drawn, asked) ? [`${name} ${(drawn - asked).toFixed(1)}`] : []));
  assert.deepEqual(wrong, [], wrong.length ? detail() : undefined);
}

test.each([4, 8])("the %d matching surveys need no table of sections", (count): void => {
  let called = 0;
  const table = (): string => {
    ++called;
    return "level: girth outside inside front back";
  };
  for (let i = 0; i < count; ++i)
    checkSizes([{ name: "knee", asked: 380 + i, drawn: 381.875 + i }], table);
  const passed = called;
  assert.throws(() => checkSizes([{ name: "thigh", asked: 600, drawn: 603.01 }], table), /level: girth/);
  assert.deepEqual([passed, called - passed], [0, 1]);
});

test("the survey rejects a two millimetre knee miss and missing widths", () => {
  for (let i = 0; i < 8; ++i)
    assert.throws(() => checkSizes([{ name: "knee", asked: 380 + i, drawn: 382 + i }], () => "outside"), /outside/);
  for (const [asked, drawn] of [[80, 81], [200, 201.001], [200, 198.999], [200, NaN]] as const)
    assert.throws(() => checkSizes([{ name: "width", asked, drawn }], () => "outside"), /outside/);
  for (const drawn of [199, 199.001, 200.999, 201])
    checkSizes([{ name: "width", asked: 200, drawn }], () => "inside");
});

describe.each(PEOPLE)("the leg of %s", (_, params): void => {
  // Both cases read the same drawing.
  let drawn: readonly [IHumanTestBody, IHumanTestLeg] | undefined;
  afterAll((): void => {
    drawn = undefined;
  });
  const drawOnce = (): readonly [IHumanTestBody, IHumanTestLeg] => {
    if (drawn) return drawn;
    const body: IHumanTestBody = drawHumanTestBody(params, undefined, "leg");
    drawn = [body, readHumanTestLeg(body)];
    return drawn;
  };

  test("has every stated size at its own landmark", (): void => {
    const [body, leg] = drawOnce();
    checkSizes(leg.sizes, () => tellHumanTestLeg(body, leg));
  });

  test("runs from the fold of the buttock to the ankle without an edge", (): void => {
    const [body, leg] = drawOnce();
    const edges: string[] = Object.entries(leg.turns).flatMap(([line, turns]) => turns
      .flatMap(({ level, change }) => (Math.abs(change) > EDGE ? [`${line} ${change.toFixed(3)} at ${level.toFixed(0)}`] : [])));
    const detail = (): string => {
      const tape: number = HUMAN_MEASURE_PLANES.thighCircumference(body, body.body).point[1];
      const support = (["front", "back", "outside", "inside"] as const).flatMap((line) => {
        const turn = { front: 90, back: -90, outside: 0, inside: 180 }[line];
        return leg.turns[line].filter(({ change }) => Math.abs(change) > EDGE).map(({ level }) =>
          [line, ...[level - 10, level, level + 10].map((y) =>
            [y, readHumanOutlineSupport({ leg: body.sketches.leg! }, y, turn)])]);
      });
      return `Thigh tape ${tape}, furrow ${body.body.glutealFurrowHeight}, outline ${JSON.stringify(support)}\n${tellHumanTestLeg(body, leg)}`;
    };
    assert.deepEqual(edges, [], edges.length ? detail() : undefined);
  });
});
