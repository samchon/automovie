import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeMachine } from "../../architecture/AutoMovieArchetypeMachine";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { facesServiceCabinet } from "./facesServiceCabinet";
import type { ServiceCabinetFacesContact } from "./ServiceCabinetFacesContact";

describe("facesServiceCabinet", (): void => {
  test("puts the front contact on the +Z face and the side contact on the +X face, each the face's size", (): void => {
    const draw: AutoMovieArchetypeDrawSession<AutoMovieArchetypeMachine.Dimension> = new AutoMovieArchetypeDrawSession(
      "machine",
      AutoMovieArchetypeMachine.UNITS,
      1,
      {},
    );
    const builder: AutoMovieArchetypeBuilder<ServiceCabinetFacesContact, AutoMovieArchetypeMachine.Dimension> = new AutoMovieArchetypeBuilder({
      material: "steel",
      name: "cabinet",
      draw,
    });
    builder.box("cabinet", AutoMovieEngineVector3.create(0.8, 1.6, 0.6), AutoMovieEngineVector3.create(0, 0.8, 0));
    facesServiceCabinet({ builder, width: 0.8, height: 1.6, depth: 0.6 });
    const cabinet = builder.build(200);
    const front = cabinet.affordance("front");
    near(front.frame.translation, { x: 0, y: 0.8, z: 0.3 });
    near(AutoMovieArchetypeFrame.axis(front.frame, "y"), { x: 0, y: 0, z: 1 });
    assert.deepEqual([front.width, front.depth], [0.8, 1.6]);
    const side = cabinet.affordance("side");
    near(side.frame.translation, { x: 0.4, y: 0.8, z: 0 });
    near(AutoMovieArchetypeFrame.axis(side.frame, "y"), { x: 1, y: 0, z: 0 });
    assert.deepEqual([side.width, side.depth], [0.6, 1.6]);
  });
});

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3): void {
  assert.ok(vclose(actual, expected, 1e-12), `Expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
}
