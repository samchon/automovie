import type { IAutoMovieHumanParameters } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { HUMAN_CAST } from "../../../executable/capture/people/HUMAN_CAST";
import { HUMAN_TEST_PEOPLE } from "../../test/people/HUMAN_TEST_PEOPLE";
import type { IHumanTestBody } from "../../test/skin-rig/IHumanTestBody";
import type { IHumanTestLeg } from "../../test/skin-rig/IHumanTestLeg";
import { drawHumanTestBody } from "../../test/skin-rig/drawHumanTestBody";
import { readHumanTestLeg } from "../../test/skin-rig/readHumanTestLeg";
import { tellHumanTestLeg } from "../../test/skin-rig/tellHumanTestLeg";

const PEOPLE: readonly (readonly [string, IAutoMovieHumanParameters])[] = [
  ...(["averageWoman", "averageMan", "largeMan", "heavyMan"] as const).map((name) => [name, HUMAN_TEST_PEOPLE[name].params] as const),
  // A slight and a heavy woman of one stature, and the young of 8, 10, 14 and 16 years.
  ...["hana", "imani", "eli", "mai", "alex", "ada"].map((name) => [name, HUMAN_CAST[name]!.parameters] as const),
];

/** Change of the slope over 10 mm that a skin with a radius of 30 mm has. A sharper turn shows as an edge. */
const EDGE: number = 10 / 30;

describe.each(PEOPLE)("the leg of %s", (_, params): void => {
  // Both cases read the same drawing.
  let drawn: readonly [IHumanTestBody, IHumanTestLeg] | undefined;
  const drawOnce = (): readonly [IHumanTestBody, IHumanTestLeg] => {
    if (drawn) return drawn;
    const body: IHumanTestBody = drawHumanTestBody(params, undefined, "leg");
    return (drawn = [body, readHumanTestLeg(body)]);
  };

  test("has every stated size at its own landmark", (): void => {
    const [body, leg] = drawOnce();
    const wrong: string[] = leg.sizes.flatMap(({ name, asked, drawn: size }) =>
      (Math.abs(size - asked) > Math.max(2, 0.005 * asked) ? [`${name} ${(size - asked).toFixed(1)}`] : []));
    assert.deepEqual(wrong, [], tellHumanTestLeg(body, leg));
  });

  test("runs from the fold of the buttock to the ankle without an edge", (): void => {
    const [body, leg] = drawOnce();
    const edges: string[] = Object.entries(leg.turns).flatMap(([line, turns]) => turns
      .flatMap(({ level, change }) => (Math.abs(change) > EDGE ? [`${line} ${change.toFixed(3)} at ${level.toFixed(0)}`] : [])));
    assert.deepEqual(edges, [], tellHumanTestLeg(body, leg));
  });
});
