import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import { collectDeclaredIds } from "./collectDeclaredIds";

describe("collectDeclaredIds", (): void => {
  test("every id is collected and each repeat is reported at its own index", (): void => {
    const collector: AutoMovieEngineViolationCollector = new AutoMovieEngineViolationCollector();
    const ids: Set<string> = collectDeclaredIds(
      [{ id: "a" }, { id: "b" }, { id: "a" }, { id: "a" }],
      "$input.props",
      "prop",
      collector,
    );
    assert.deepEqual([...ids], ["a", "b"]);
    assert.deepEqual(
      collector.items.map(({ kind, path, expected }) => [kind, path, expected]),
      [
        ["type", "$input.props[2].id", "prop id \"a\" must be unique"],
        ["type", "$input.props[3].id", "prop id \"a\" must be unique"],
      ],
    );
  });

  test("an empty list collects nothing", (): void => {
    const collector: AutoMovieEngineViolationCollector = new AutoMovieEngineViolationCollector();
    assert.equal(collectDeclaredIds([], "$x", "x", collector).size, 0);
    assert.deepEqual(collector.items, []);
  });
});
