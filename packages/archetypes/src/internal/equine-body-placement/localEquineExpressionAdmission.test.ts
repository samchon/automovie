import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeHorse } from "../../animals/AutoMovieArchetypeHorse";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { localEquineExpressionAdmission } from "./localEquineExpressionAdmission";

describe("localEquineExpressionAdmission", (): void => {
  const archetype = AutoMovieArchetypeHorse.create({}, 1);
  const placement = {
    translation: { x: 1, y: 0.2, z: -3 },
    rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90),
    scale: { x: 1, y: 1, z: 1 },
  };

  test("undoes the placement: a model point placed in the world reads back as itself", (): void => {
    for (const point of [
      { x: 0, y: 0, z: 0 },
      { x: 0.3, y: 1.4, z: 0.9 },
      { x: -2, y: 0.5, z: 4 },
    ]) {
      const world: IAutoMovieVector3 = AutoMovieArchetypeFrame.point(placement, point);
      assert.ok(AutoMovieEngineVector3.distance(localEquineExpressionAdmission({ archetype, placement }, world), point) <= 1e-12);
    }
  });

  test("reads a world point a metre along world +x as a metre ahead under a quarter turn", (): void => {
    // A right-handed quarter turn about +y carries model +z to world +x.
    const local = localEquineExpressionAdmission({ archetype, placement }, AutoMovieEngineVector3.add(placement.translation, { x: 1, y: 0, z: 0 }));
    assert.ok(AutoMovieEngineVector3.distance(local, { x: 0, y: 0, z: 1 }) <= 1e-12);
  });
});
