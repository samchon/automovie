import { AutoMovieEngineQuaternion } from "@automovie/engine";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareSwung } from "./prepareSwung";

const DIRECTION: IAutoMovieVector3 = { x: 0, y: 1, z: 0 };
const ASKED: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(30);
const about = (axis: IAutoMovieVector3, degrees: number): IAutoMovieQuaternion =>
  AutoMovieEngineQuaternion.multiply(AutoMovieEngineQuaternion.prepareAxisAngle(axis)(degrees), ASKED);
const view = (q: IAutoMovieQuaternion): IAutoMovieVector3 => AutoMovieEngineQuaternion.rotateVector(q, DIRECTION);

test("brings the asked view of the direction onto the hand's within the bound, on the shortest arc", (): void => {
  const hand: IAutoMovieQuaternion = about({ x: 1, y: 0, z: 0 }, 20);
  const swung: IAutoMovieQuaternion = prepareSwung(DIRECTION, 35)(ASKED, hand);
  assert.ok(vclose(view(swung), view(hand), 1e-12));
  // The shortest arc adds no twist about the direction: the swung rotation
  // is the hand's own swing, the same tilt applied to the asked rotation.
  assert.ok(Math.abs(Math.abs(AutoMovieEngineQuaternion.dot(swung, hand)) - 1) < 1e-12);
});

test("stops on the bound's rim beyond it", (): void => {
  const swung: IAutoMovieQuaternion = prepareSwung(DIRECTION, 35)(ASKED, about({ x: 1, y: 0, z: 0 }, 80));
  assert.ok(vclose(view(swung), view(about({ x: 1, y: 0, z: 0 }, 35)), 1e-12));
});

test("returns the asked rotation itself when the hand twists about the direction only", (): void => {
  const swing = prepareSwung(DIRECTION, 35);
  assert.equal(swing(ASKED, about(DIRECTION, 50)), ASKED);
});
