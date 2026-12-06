import type { IAutoMovieAffordance, IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeDinghy } from "../../vehicles/AutoMovieArchetypeDinghy";
import type { DinghyBuilder } from "./DinghyBuilder";
import { rigDinghy } from "./rigDinghy";

type Dinghy = ReturnType<DinghyBuilder["build"]>;

function near(actual: number | undefined, expected: number): void {
  assert.ok(actual !== undefined, `${expected} is stated`);
  assert.ok(Math.abs(actual - expected) < 1e-12, `${actual} is not ${expected}`);
}

function nearVector(actual: IAutoMovieVector3, x: number, y: number, z: number): void {
  near(actual.x, x);
  near(actual.y, y);
  near(actual.z, z);
}

function part(dinghy: Dinghy, id: string): IAutoMovieModelPart {
  const found: IAutoMovieModelPart | undefined = dinghy.parts.find(
    (candidate: IAutoMovieModelPart): boolean => candidate.id === id,
  );
  assert.ok(found !== undefined, `${id} is built`);
  return found;
}

function builder(): DinghyBuilder {
  return new AutoMovieArchetypeBuilder({
    id: "dinghy",
    name: "two-person sailing dinghy",
    material: "composite",
    draw: new AutoMovieArchetypeDrawSession("dinghy", AutoMovieArchetypeDinghy.UNITS, undefined),
  });
}

/** The rig of a 4 m dinghy. */
function rig(): Dinghy {
  const b: DinghyBuilder = builder();
  rigDinghy(b, 4);
  return b.build(10);
}

describe("rigDinghy", (): void => {
  test("hangs a 5.5 square metre mainsail between the boom and the masthead", (): void => {
    const dinghy: Dinghy = rig();
    const tack: IAutoMovieVector3 = dinghy.affordance("boom").frame.translation;
    const clew: IAutoMovieVector3 = dinghy.affordance("clew").frame.translation;
    nearVector(tack, 0, 1.18, 1);
    nearVector(clew, 0, 1.18, 1 - 2.56);
    const mast: IAutoMovieModelPart = part(dinghy, "mast");
    assert.ok(mast.transform !== null, "the mast is placed");
    // The mast runs from the 0.02 m floor to 0.08 m over the head.
    const head: number = 2 * mast.transform.translation.y - 0.02 - 0.08;
    near(((tack.z - clew.z) * (head - tack.y)) / 2, 5.5);
  });

  test("swings the boom and both sail panels 65 degrees each way about the mast, the clew riding it", (): void => {
    const dinghy: Dinghy = rig();
    const boom: IAutoMovieAffordance = dinghy.affordance("boom");
    assert.equal(boom.kind, "hinge");
    assert.equal(boom.travel, 65);
    assert.equal(boom.reverse, 65);
    assert.deepEqual(boom.parts, ["boom-beam", "sail-lower", "sail-upper"]);
    assert.equal(dinghy.affordance("clew").rides, "boom");
  });

  test("leads the sheet from the clew to the floor block and its tail to the hand", (): void => {
    const dinghy: Dinghy = rig();
    nearVector(dinghy.affordance("sheetBlock").frame.translation, 0, 0.13, -0.05);
    assert.equal(dinghy.affordance("sheetLift").rides, "sheetSwing");
    const sheet: IAutoMovieAffordance = dinghy.affordance("mainSheet");
    nearVector(sheet.frame.translation, 0, 0.7, 0.45);
    assert.equal(sheet.rides, "sheetLift");
    assert.deepEqual(
      dinghy.spans.map((span): string => span.id),
      ["main-sheet-return", "main-sheet-tail"],
    );
  });
});
