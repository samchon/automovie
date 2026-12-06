import type { IAutoMovieTransform } from "@automovie/interface";

import { qclose } from "../../../../tooling/test-runner/src/support/numeric/qclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, test } from "../../../../tooling/test-runner/src/support/unit";
import { AutoMovieEngineBeat, AutoMovieEngineQuaternion } from "../index";

test("composes the sampled root with its staged placement", (): void => {
  const quarterTurn = AutoMovieEngineQuaternion.prepareAxisAngle({
    x: 0,
    y: 1,
    z: 0,
  })(90);
  const base: IAutoMovieTransform = {
    translation: { x: 3, y: 0, z: -2 },
    rotation: quarterTurn,
    scale: { x: 1, y: 1, z: 1 },
  };
  assert.equal(
    AutoMovieEngineBeat.foldRoot(base, null) === base,
    true,
    "null root",
  );
  const root: IAutoMovieTransform = {
    translation: { x: 1, y: 0, z: 0 },
    rotation: quarterTurn,
    scale: { x: 1, y: 1, z: 1 },
  };
  const folded: IAutoMovieTransform = AutoMovieEngineBeat.foldRoot(base, root);
  assert.equal(
    vclose(folded.translation, { x: 3, y: 0, z: -3 }, 1e-9),
    true,
    "travels in node space",
  );
  assert.equal(
    qclose(folded.rotation, { x: 0, y: 1, z: 0, w: 0 }, 1e-9),
    true,
    "yaw composes",
  );
  const scaled: IAutoMovieTransform = AutoMovieEngineBeat.foldRoot(base, {
    ...root,
    scale: { x: 2, y: 2, z: 2 },
  });
  assert.equal(vclose(scaled.scale, base.scale, 1e-9), true, "scale dropped");
  assert.equal(
    vclose(scaled.translation, folded.translation, 1e-9),
    true,
    "scale does not move",
  );
});
