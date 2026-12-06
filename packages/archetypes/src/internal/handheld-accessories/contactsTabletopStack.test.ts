import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import type { TabletopStackContact } from "./TabletopStackContact";
import { contactsTabletopStack } from "./contactsTabletopStack";

describe("contactsTabletopStack", (): void => {
  test("stacks a piece's base at the origin on another's top at its height, pinched from above there", (): void => {
    for (const [height, aperture] of [
      [0.016, 0.016],
      [0.0033, 0.039],
    ] satisfies [number, number][]) {
      const builder: AutoMovieArchetypeBuilder<TabletopStackContact, never> = new AutoMovieArchetypeBuilder<
        TabletopStackContact,
        never
      >({
        material: "plastic",
        name: "piece",
        draw: new AutoMovieArchetypeDrawSession<never>("piece", {}, undefined),
      });
      builder.box(
        "piece",
        AutoMovieEngineVector3.create(aperture, height, aperture),
        AutoMovieEngineVector3.create(0, height / 2, 0),
      );
      contactsTabletopStack(builder, height, aperture);
      const piece = builder.build(0.01);
      near(piece.affordance("base").frame.translation, { x: 0, y: 0, z: 0 });
      near(piece.affordance("top").frame.translation, { x: 0, y: height, z: 0 });
      assert.deepEqual(piece.affordance("top").frame.rotation, piece.affordance("base").frame.rotation, "stacks unturned");
      const grip = piece.affordance("grip");
      near(grip.frame.translation, { x: 0, y: height, z: 0 });
      near(AutoMovieEngineQuaternion.rotateVector(grip.frame.rotation, { x: 0, y: 1, z: 0 }), { x: 0, y: 1, z: 0 });
      assert.equal(grip.aperture, aperture);
      assert.equal(grip.grip, "precision");
    }
  });
});

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(vclose(actual, expected, 1e-12), `${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`);
}
