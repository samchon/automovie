import type { IAutoMovieTransform } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { selectPracticalPropWorlds } from "./selectPracticalPropWorlds";

function at(x: number): IAutoMovieTransform {
  return {
    translation: { x, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
    scale: { x: 1, y: 1, z: 1 },
  };
}

describe("selectPracticalPropWorlds", (): void => {
  const seconds: number[] = [0, 0.25, 0.5, 0.75, 1];
  const worlds: IAutoMovieTransform[] = seconds.map(at);

  test("selects the very sampled world of each of a binding's seconds", (): void => {
    const selected: IAutoMovieTransform[] = selectPracticalPropWorlds(
      seconds,
      worlds,
      [0, 0.5, 1],
    );
    assert.equal(selected.length, 3);
    assert.equal(selected[0], worlds[0]);
    assert.equal(selected[1], worlds[2]);
    assert.equal(selected[2], worlds[4]);
  });

  test("a binding on every second selects every world in order", (): void => {
    assert.deepEqual(selectPracticalPropWorlds(seconds, worlds, seconds), worlds);
  });

  test("negative zero selects the world sampled at zero", (): void => {
    assert.equal(selectPracticalPropWorlds(seconds, worlds, [-0])[0], worlds[0]);
  });
});
