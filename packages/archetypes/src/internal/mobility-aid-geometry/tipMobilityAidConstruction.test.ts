import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieAffordance } from "@automovie/interface";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { UP } from "../world-axes/UP";
import { tipMobilityAidConstruction } from "./tipMobilityAidConstruction";

describe("tipMobilityAidConstruction", (): void => {
  test("puts the ground contact at the origin facing down", (): void => {
    const builder: AutoMovieArchetypeBuilder<"tip", "mass"> = new AutoMovieArchetypeBuilder<
      "tip",
      "mass"
    >({
      material: "composite",
      name: "probe",
      draw: new AutoMovieArchetypeDrawSession<"mass">("probe", { mass: "kg" }, undefined, {}),
    });
    builder.box(
      "foot",
      AutoMovieEngineVector3.create(0.02, 0.02, 0.02),
      AutoMovieEngineVector3.create(0, 0.01, 0),
    );
    tipMobilityAidConstruction(builder);
    const tip: IAutoMovieAffordance = builder.build(0.1).affordance("tip");
    assert.equal(tip.kind, "surface");
    assert.ok(vclose(tip.frame.translation, { x: 0, y: 0, z: 0 }));
    assert.ok(
      vclose(AutoMovieEngineQuaternion.rotateVector(tip.frame.rotation, UP), {
        x: 0,
        y: -1,
        z: 0,
      }),
    );
  });
});
