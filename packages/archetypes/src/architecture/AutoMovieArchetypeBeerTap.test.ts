import type { IAutoMovieVector3 } from "@automovie/interface";

import {
  archetypeExtent,
} from "../../../../test/src/features/internal/archetypeExtent";
import { assert, test } from "../../../../test/src/support/unit";
import { AutoMovieArchetypeBeerTap, AutoMovieArchetypeUnits } from "../index";

test("A beer tower stands at Perlick's sizes with Micro Matic's faucets", (): void => {
  /** A millimetre, the tolerance of #3368 for a placed contact. */
  const MM: number = 1e-3;

  const findings: string[] = [];
  function near(what: string, got: number, wanted: number): void {
    if (!(Math.abs(got - wanted) <= MM))
      findings.push(`${what}: ${got}, ${wanted} expected`);
  }
  const inch: number = AutoMovieArchetypeUnits.INCH;
  const mm: number = AutoMovieArchetypeUnits.MILLIMETRE;
  const tower: ReturnType<typeof AutoMovieArchetypeBeerTap.create> =
    AutoMovieArchetypeBeerTap.create({}, 2);
  near(
    "the tower's height",
    archetypeExtent(tower, "y").high,
    (12 + 15 / 16) * inch,
  );
  near("its base across", archetypeExtent(tower, "x", ["base"]).size, 6 * inch);
  near(
    "its column across",
    archetypeExtent(tower, "z", ["column"]).size,
    (4 + 5 / 8) * inch,
  );
  near(
    "its head's depth",
    archetypeExtent(tower, "z", ["head"]).size,
    (6 + 7 / 16) * inch,
  );
  const middle: number = (12 + 15 / 16 - (6 + 7 / 16) / 2) * inch;
  const face: number = ((6 + 7 / 16) / 2) * inch;
  const left: IAutoMovieVector3 =
    tower.affordance("leftSpout").frame.translation;
  const right: IAutoMovieVector3 =
    tower.affordance("rightSpout").frame.translation;
  near("the faucets apart", left.x - right.x, 5.5 * inch);
  for (const [side, spout, tap] of [
    ["left", left, tower.affordance("leftTap").frame.translation],
    ["right", right, tower.affordance("rightTap").frame.translation],
  ] as const) {
    near(`the ${side} spout's drop`, middle - spout.y, 42.15 * mm);
    near(`the ${side} spout's reach`, spout.z - face, 44.03 * mm);
    near(`the ${side} stud's top`, tap.y - spout.y, 97.64 * mm);
  }
  assert.deepEqual(findings, [], "a beer tower is its makers'");
});
