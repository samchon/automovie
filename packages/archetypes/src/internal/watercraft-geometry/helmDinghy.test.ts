import type { IAutoMovieAffordance, IAutoMovieModelPart, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeDinghy } from "../../vehicles/AutoMovieArchetypeDinghy";
import type { DinghyBuilder } from "./DinghyBuilder";
import { helmDinghy } from "./helmDinghy";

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

/** The helm of a 4 m dinghy. */
function helm(): Dinghy {
  const b: DinghyBuilder = builder();
  helmDinghy(b, 4);
  return b.build(10);
}

describe("helmDinghy", (): void => {
  test("pivots the rudder and tiller 40 degrees each way at the transom", (): void => {
    const dinghy: Dinghy = helm();
    const rudder: IAutoMovieAffordance = dinghy.affordance("rudder");
    assert.equal(rudder.kind, "hinge");
    nearVector(rudder.frame.translation, 0, 0.32, -2);
    assert.equal(rudder.travel, 40);
    assert.equal(rudder.reverse, 40);
    assert.deepEqual(rudder.parts, ["rudder-blade", "tiller"]);
    nearVector(dinghy.affordance("tillerEnd").frame.translation, 0, 0.42, -0.95);
  });

  test("joins the extension at the tiller's end, swinging on the rudder and lifting on the swing", (): void => {
    const dinghy: Dinghy = helm();
    const swing: IAutoMovieAffordance = dinghy.affordance("extensionSwing");
    assert.equal(swing.rides, "rudder");
    assert.equal(swing.travel, 120);
    const lift: IAutoMovieAffordance = dinghy.affordance("extensionLift");
    assert.equal(lift.rides, "extensionSwing");
    assert.deepEqual(lift.parts, ["tiller-extension"]);
    nearVector(swing.frame.translation, 0, 0.42, -0.95);
  });

  test("puts the hand 60 percent along the 0.75 m extension", (): void => {
    const grip: IAutoMovieAffordance = helm().affordance("tiller");
    nearVector(grip.frame.translation, 0, 0.42, -0.95 + 0.45);
    assert.equal(grip.rides, "extensionLift");
    near(grip.length, 0.5);
  });
});
