import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareStandStance } from "../foot-support/prepareStandStance";
import { prepareHumanDrinkingSwivelRanged } from "./prepareHumanDrinkingSwivelRanged";

describe("prepareHumanDrinkingSwivelRanged", async () => {
  const body = await humanFixtureBody("m-average");
  const stance = prepareStandStance(body);
  const ranged = prepareHumanDrinkingSwivelRanged(body, "right");
  const turn = (point: IAutoMovieVector3): IAutoMovieVector3 =>
    AutoMovieEngineQuaternion.rotateVector(AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(90), point);
  const ahead = ranged(stance({ x: 0, y: 0, z: 0 }, 0, {}));
  const turned = ranged(stance({ x: 0, y: 0, z: 0 }, 90, {}));
  const wrists: IAutoMovieVector3[] = [
    { x: -0.1, y: 1.45, z: 0.15 },
    { x: -0.25, y: 1.2, z: 0.3 },
    { x: -0.2, y: 1.0, z: -0.3 },
  ];

  test("admits the same wrist places in the body's frame whatever its heading", () => {
    for (const wrist of wrists) assert.equal(turned.admits(turn(wrist)), ahead.admits(wrist));
  });

  test("turns its hint with the heading", () => {
    const hint: IAutoMovieVector3 = { x: -0.4, y: 1.1, z: 0 };
    for (const wrist of wrists)
      assert.ok(vclose(turned.hint(turn(wrist), turn(hint)), turn(ahead.hint(wrist, hint)), 1e-9));
  });
});
