import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanBendEnclosureMiddle } from "../bend-enclosure/prepareHumanBendEnclosureMiddle";
import { prepareHumanBendEnclosureOuter } from "../bend-enclosure/prepareHumanBendEnclosureOuter";
import { humanBendStrainShare } from "../bend-strain/humanBendStrainShare";
import { prepareDistance } from "./prepareDistance";
import { prepareTerm } from "./prepareTerm";

describe("prepareTerm", () => {
  const middle = { type: "middle", sine: { a: 0.3, b: 0.2, c: 0 } } as const;
  const outer = { type: "outer", x: { a: 0.8, b: 0, c: 0.1 }, y: { a: 0.4, b: 0.1, c: 0 }, turn: 1 } as const;

  test("strains a middle read by its enclosed distance from neutral, as a share of the half range", () => {
    const enclosed = prepareHumanBendEnclosureMiddle(middle.sine)(0, 90)!;
    assert.equal(
      prepareTerm(5, undefined, 40)(middle)(0, 90),
      humanBendStrainShare(prepareDistance(5, undefined)(enclosed, true), 40),
    );
  });

  test("strains an outer read through its turned enclosure", () => {
    const enclosed = prepareHumanBendEnclosureOuter(outer.y, outer.x, outer.turn)(0, 90)!;
    assert.equal(
      prepareTerm(0, undefined, 60)(outer)(0, 90),
      humanBendStrainShare(prepareDistance(0, undefined)(enclosed, false), 60),
    );
  });

  test("costs nothing on an unlimited axis it can enclose", () => {
    assert.equal(prepareTerm(5, undefined, null)(middle)(0, 90), 0);
  });

  test("refuses an arc it cannot enclose, limited or not", () => {
    const pole = { type: "middle", sine: { a: 1, b: 0, c: 0 } } as const;
    assert.equal(prepareTerm(0, undefined, 40)(pole)(0, 90), null);
    assert.equal(prepareTerm(0, undefined, null)(pole)(0, 90), null);
  });
});
