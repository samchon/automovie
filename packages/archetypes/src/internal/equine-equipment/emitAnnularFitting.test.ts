import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieModelPart } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { emitAnnularFitting } from "./emitAnnularFitting";
import { idsAnnularFitting } from "./idsAnnularFitting";
import { prepareAnnularFitting } from "./prepareAnnularFitting";

describe("emitAnnularFitting", (): void => {
  function emitted(from: { x: number; y: number; z: number }, to: { x: number; y: number; z: number }): readonly IAutoMovieModelPart[] {
    const builder = new AutoMovieArchetypeBuilder<never, never>({
      name: "annular fitting fixture",
      draw: new AutoMovieArchetypeDrawSession<never>("annular-fitting", {}, undefined),
      material: "leather",
    });
    emitAnnularFitting(builder, "cuff", prepareAnnularFitting(0.02, 0.03, 0.04), from, to, "#4a2f1b");
    return builder.build(1).parts;
  }

  test("emits one wall per segment under the fitting's ids", (): void => {
    const parts = emitted({ x: 1, y: 0, z: 0 }, { x: 1, y: 0, z: 0.04 });
    const ids: string[] = parts.map((part: IAutoMovieModelPart): string => part.id);
    for (const id of idsAnnularFitting("cuff")) assert.ok(ids.includes(id), id);
  });

  test("centres every wall between the ends and turns its axis from +Y onto the run", (): void => {
    const from = { x: 1, y: 0, z: 0 };
    const to = { x: 1, y: 0, z: 0.04 };
    const wanted = new Set<string>(idsAnnularFitting("cuff"));
    for (const part of emitted(from, to)) {
      if (!wanted.has(part.id)) continue;
      assert.ok(part.transform !== null);
      assert.ok(AutoMovieEngineVector3.distance(part.transform.translation, { x: 1, y: 0, z: 0.02 }) <= 1e-12, part.id);
      const axis = AutoMovieEngineQuaternion.rotateVector(part.transform.rotation, { x: 0, y: 1, z: 0 });
      assert.ok(AutoMovieEngineVector3.distance(axis, { x: 0, y: 0, z: 1 }) <= 1e-12, part.id);
    }
  });

  test("keeps a vertical run's walls unturned", (): void => {
    const wanted = new Set<string>(idsAnnularFitting("cuff"));
    for (const part of emitted({ x: 0, y: -0.02, z: 0 }, { x: 0, y: 0.02, z: 0 })) {
      if (!wanted.has(part.id)) continue;
      assert.ok(part.transform !== null);
      const axis = AutoMovieEngineQuaternion.rotateVector(part.transform.rotation, { x: 0, y: 1, z: 0 });
      assert.ok(AutoMovieEngineVector3.distance(axis, { x: 0, y: 1, z: 0 }) <= 1e-12, part.id);
    }
  });
});
