import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeEquine } from "../../animals/AutoMovieArchetypeEquine";
import { AutoMovieArchetypeHorse } from "../../animals/AutoMovieArchetypeHorse";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { EQUINE_MANE_HANDFUL } from "./EQUINE_MANE_HANDFUL";
import { EQUINE_MANE_RUN } from "./EQUINE_MANE_RUN";
import { EquineMane } from "./EquineMane";

describe("EquineMane", (): void => {
  test("lays a massless mane rod on the crest along the neck axis with an orthogonal outward normal", (): void => {
    const rig = AutoMovieArchetypeEquine.rig({
      withersHeight: 1.65,
      girth: AutoMovieArchetypeHorse.PROFILE.girth(1.65),
    });
    const builder = new AutoMovieArchetypeBuilder<
      AutoMovieArchetypeEquine.Affordance,
      AutoMovieArchetypeEquine.Dimension
    >({
      name: "mane-test",
      material: "leather",
      draw: new AutoMovieArchetypeDrawSession<AutoMovieArchetypeEquine.Dimension>(
        "mane-test",
        AutoMovieArchetypeEquine.UNITS,
        undefined,
        {},
      ),
    });
    builder.box("body", { x: 0.4, y: 0.4, z: 1 }, { x: 0, y: 1, z: 0 }, { color: "#664422" });
    EquineMane(builder, rig);
    const model = builder.build(500);

    const mane = model.affordance("mane");
    assert.equal(mane.kind, "bar");
    assert.equal(mane.aperture, EQUINE_MANE_HANDFUL);
    assert.equal(mane.length, EQUINE_MANE_RUN);
    assert.ok(AutoMovieEngineVector3.distance(mane.frame.translation, rig.crest) <= 1e-12);

    const neckAxis: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.subtract(rig.poll, rig.neck),
    );
    const localX: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(mane.frame.rotation, { x: 1, y: 0, z: 0 });
    const localY: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(mane.frame.rotation, { x: 0, y: 1, z: 0 });
    assert.ok(AutoMovieEngineVector3.distance(localX, neckAxis) <= 1e-12);
    assert.ok(Math.abs(AutoMovieEngineVector3.dot(localX, localY)) <= 1e-12);
    assert.ok(localY.y > 0);
  });
});
