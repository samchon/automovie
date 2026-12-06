import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieAffordance, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { contactsStickBuild } from "./contactsStickBuild";
import { drawStickBuild } from "./drawStickBuild";

/** A stick 1.2 m long whose head rises 0.2 m, faced at a point on its blade. */
const LENGTH: number = 1.2;
const HEAD: number = 0.2;
const FACE: IAutoMovieVector3 = { x: 0.1, y: 0.1, z: 0.02 };

function contacts(aperture?: number): { grip: IAutoMovieAffordance; blade: IAutoMovieAffordance } {
  const { builder } = drawStickBuild("iceHockey", {}, 1);
  builder.box("shaft", AutoMovieEngineVector3.create(0.03, LENGTH, 0.03), AutoMovieEngineVector3.create(0, LENGTH / 2, 0), {
    color: "#000000",
  });
  contactsStickBuild(builder, LENGTH, HEAD, FACE, 0.3, "half", aperture);
  const stick = builder.build(0.5);
  return { grip: stick.affordance("grip"), blade: stick.affordance("blade") };
}

function axis(affordance: IAutoMovieAffordance, local: IAutoMovieVector3): IAutoMovieVector3 {
  return AutoMovieEngineQuaternion.rotateVector(affordance.frame.rotation, local);
}

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  for (const k of ["x", "y", "z"] satisfies ("x" | "y" | "z")[]) assert(Math.abs(actual[k] - expected[k]) <= 1e-12, `${k}: ${actual[k]}`);
}

describe("contactsStickBuild", (): void => {
  test("grips the shaft above the head two-handed, centred on it and as long as it", (): void => {
    const { grip } = contacts(0.025);
    assert.equal(grip.kind, "handle");
    assert.equal(grip.grip, "two-hand");
    assert.equal(grip.symmetry, "half");
    near(grip.frame.translation, { x: 0, y: (LENGTH + HEAD) / 2, z: 0 });
    assert(grip.length !== undefined && Math.abs(grip.length - (LENGTH - HEAD)) <= 1e-12);
  });

  test("runs the grip's line up the shaft with its normal toward +Z", (): void => {
    const { grip } = contacts(0.025);
    near(axis(grip, { x: 1, y: 0, z: 0 }), { x: 0, y: 1, z: 0 });
    near(axis(grip, { x: 0, y: 1, z: 0 }), { x: 0, y: 0, z: 1 });
  });

  test("declares the grasp aperture only when the profile measures one", (): void => {
    assert.equal(contacts(0.025).grip.aperture, 0.025);
    assert.equal("aperture" in contacts().grip, false);
  });

  test("faces the blade at the given point, +Z out and +X along its width", (): void => {
    const { blade } = contacts();
    assert.equal(blade.kind, "surface");
    assert.equal(blade.direction, "normal");
    near(blade.frame.translation, FACE);
    near(axis(blade, { x: 0, y: 1, z: 0 }), { x: 0, y: 0, z: 1 });
    near(axis(blade, { x: 1, y: 0, z: 0 }), { x: 1, y: 0, z: 0 });
    assert.equal(blade.width, 0.3);
    assert.equal(blade.depth, HEAD);
  });
});
