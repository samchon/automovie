import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { prepareStuntFallBlendRoot } from "./prepareStuntFallBlendRoot";

const FROM: IAutoMovieVector3 = { x: 0, y: 1, z: 2 };
const TO: IAutoMovieVector3 = { x: 4, y: -1, z: 2 };

test("interpolates linearly between fixed ends", () => {
  const at = prepareStuntFallBlendRoot<undefined>(FROM, TO, {});
  assert.deepEqual(at(0, undefined), FROM);
  assert.deepEqual(at(1, undefined), TO);
  assert.deepEqual(at(0.25, undefined), { x: 1, y: 0.5, z: 2 });
});

test("reads each live end from the input and keeps the other fixed", () => {
  const live = (hips: IAutoMovieVector3): IAutoMovieVector3 => ({ x: hips.x, y: 0, z: hips.z });
  const toLive = prepareStuntFallBlendRoot<IAutoMovieVector3>(FROM, TO, { toRoot: live });
  assert.deepEqual(toLive(1, { x: 8, y: 5, z: -2 }), { x: 8, y: 0, z: -2 });
  assert.deepEqual(toLive(0, { x: 8, y: 5, z: -2 }), FROM);
  assert.deepEqual(toLive(0.5, { x: 8, y: 5, z: 4 }), { x: 4, y: 0.5, z: 3 });
  const fromLive = prepareStuntFallBlendRoot<IAutoMovieVector3>(FROM, TO, { fromRoot: live });
  assert.deepEqual(fromLive(0, { x: -2, y: 9, z: 6 }), { x: -2, y: 0, z: 6 });
  assert.deepEqual(fromLive(1, { x: -2, y: 9, z: 6 }), TO);
});
