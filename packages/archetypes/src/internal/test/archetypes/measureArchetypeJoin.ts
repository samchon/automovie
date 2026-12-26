import { AutoMovieGeometryProductionModelOperations } from "@automovie/geometry";
import type {
  IAutoMovieModelContact,
  IAutoMovieModelPoseSample,
  IAutoMovieModelPublication,
} from "@automovie/interface";
import assert from "node:assert/strict";

import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireArchetypeFixture } from "./requireArchetypeFixture";

/**
 * Measure the two drawn surfaces in the given pose. A solid gap is also zero
 * for overlap and cannot detect a drawing detached from its collider.
 */
export function measureArchetypeJoin(publication: IAutoMovieModelPublication) {
  const scene = requireArchetypeFixture(
    archetypeFamilyCompiler.model.product(publication, { type: "scene" }),
  );
  return (pose: IAutoMovieModelPoseSample, first: string, second: string): IAutoMovieModelContact => {
    const parts = [first, second].map((id) => {
      const part = pose.parts.find((p) => p.id === id);
      assert.ok(part, id);
      return part;
    });
    const [join] = AutoMovieGeometryProductionModelOperations.measureModelContacts(
      { ...scene, parts }, { contact: 1e-10 },
    );
    assert.ok(join);
    return join;
  };
}
