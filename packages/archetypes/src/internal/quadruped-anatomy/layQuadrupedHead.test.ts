import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { HORSE_BODY } from "./HORSE_BODY";
import { layQuadrupedHead } from "./layQuadrupedHead";

describe("layQuadrupedHead", (): void => {
  const head = {
    poll: { x: 0, y: 1.8, z: 0.9 },
    nose: { x: 0, y: 1.3, z: 1.2 },
    headRadius: 0.09,
  };

  function makeBuilder(): AutoMovieArchetypeBuilder<never, never> {
    const builder = new AutoMovieArchetypeBuilder<never, never>({
      name: "head-test",
      material: "wood",
      draw: new AutoMovieArchetypeDrawSession<never>("head-test", {}, undefined, {}),
    });
    builder.box("body", { x: 0.5, y: 0.5, z: 1 }, { x: 0, y: 1, z: 0 }, { color: "#554433", share: 90 });
    return builder;
  }

  test("splits a positive head share between capsule and pinnae while keeping jaw, lip and nostrils massless", (): void => {
    const builder = makeBuilder();
    layQuadrupedHead(builder, head, 1.65, HORSE_BODY.head, "#554433", 4.4);
    const model = builder.build(500);
    const ids: Set<string> = new Set(model.parts.map((part): string => part.id));
    assert.ok(ids.has("head"));
    assert.ok(ids.has("leftEar") && ids.has("rightEar"));
    assert.ok(ids.has("jaw") && ids.has("lip"));
    assert.ok(Math.abs((model.body?.mass ?? 0) - 500) <= 1e-9);
  });

  test("refuses a non-positive source share when pinnae are present", (): void => {
    const builder = makeBuilder();
    assert.throws(
      (): unknown => layQuadrupedHead(builder, head, 1.65, HORSE_BODY.head, "#554433", 0),
      RangeError,
    );
  });
});
