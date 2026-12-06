import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { readContinuityTolerances } from "./readContinuityTolerances";

function read(position: number | undefined, facing: number | undefined) {
  const collector = new AutoMovieEngineViolationCollector();
  return { result: readContinuityTolerances(position, facing, "$i", collector), items: collector.items };
}

describe("readContinuityTolerances", (): void => {
  test("omitted tolerances default to 5 cm and 5 degrees", (): void => {
    assert.deepEqual(read(undefined, undefined), {
      result: { position: 0.05, facingDeg: 5 },
      items: [],
    });
  });

  test("zero and 180 degrees are the inclusive bounds", (): void => {
    assert.deepEqual(read(0, 180).result, { position: 0, facingDeg: 180 });
    assert.deepEqual(read(0, 0).result, { position: 0, facingDeg: 0 });
  });

  test("each bad tolerance is reported at its own field and refuses the pair", (): void => {
    const { result, items } = read(-0.1, 181);
    assert.equal(result, null);
    assert.deepEqual(
      items.map((v) => [v.kind, v.path, v.value]),
      [
        ["range", "$i.positionTolerance", -0.1],
        ["range", "$i.facingToleranceDeg", 181],
      ],
    );
    assert.deepEqual(read(1, -1).items.map((v) => v.path), ["$i.facingToleranceDeg"]);
  });
});
