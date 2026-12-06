import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createShowerArchetype } from "./createShowerArchetype";

test("turns the valve the pressure-balance cartridge's 150 degrees about its own +Y, in place", (): void => {
  const shower = createShowerArchetype({}, 6);
  const valve = shower.affordance("control");
  assert.equal(valve.travel, 150);
  const hot = shower.articulate({ control: 150 }).affordance("control").frame;
  const turn = AutoMovieEngineQuaternion.multiply(AutoMovieEngineQuaternion.inverse(valve.frame.rotation), hot.rotation);
  assert.ok(AutoMovieEngineQuaternion.angle(turn, AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(150)) <= 1e-9);
  assert.ok(AutoMovieEngineVector3.distance(hot.translation, valve.frame.translation) <= 1e-9);
});

test("refuses a turn past full hot", (): void => {
  assert.throws(() => createShowerArchetype({}, 6).articulate({ control: 151 }));
});
