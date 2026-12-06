import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type {
  IAutoMovieHumanLimbGoal,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFoot,
  IAutoMovieMotionHumanPosture,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../tooling/test-runner/src/support/motions/humanFixtureBody";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareHumanLegPlacement } from "./prepareHumanLegPlacement";

/** Roundoff of unit-scale sums and one normalized quarter turn, metres. */
const ROUNDOFF: number = 32 * Number.EPSILON;

describe("prepareHumanLegPlacement", async () => {
  const fixture: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");
  // A body of its own, so editing its rest observations leaves the fixture alone.
  const body: IAutoMovieMotionHumanBody = {
    ...fixture,
    rest: fixture.rest.map((v: IAutoMovieVector3 | undefined) => (v === undefined ? v : { ...v })),
  };
  const knee: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.leftLowerLeg]!;
  const toes: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.leftToes]!;
  const ankle: IAutoMovieVector3 = body.rest[AutoMovieEngineBoneIndex.leftFoot]!;
  const original: IAutoMovieVector3 = { ...knee };
  const offset: IAutoMovieVector3 = { x: toes.x - ankle.x, y: toes.y - ankle.y, z: toes.z - ankle.z };
  const position: IAutoMovieMotionHumanFoot.IPlacement = {
    ankle: { x: 2, y: 0, z: 0 },
    rotation: { x: 0, y: 0, z: 0, w: 1 },
  };
  const posture: Pick<IAutoMovieMotionHumanPosture, "root" | "yaw"> = { root: { x: 1, y: 1, z: 1 }, yaw: 0 };
  const read = prepareHumanLegPlacement(body, "left", position.rotation);
  // Rest edits after preparation must not reach the prepared geometry.
  knee.x += 0.75;
  toes.z += 0.125;

  test("hints the knee a metre ahead of the prepared rest knee and contacts by the prepared ankle-to-toes offset", () => {
    const first: IAutoMovieHumanLimbGoal = read(posture, position, true);
    assert.equal(first.point, position.ankle);
    assert.ok(first.contact !== undefined && vclose(first.contact, offset, ROUNDOFF));
    assert.ok(vclose(first.bend, { x: 1 + original.x, y: 1 + original.y, z: 1 + original.z + 1 }, ROUNDOFF));
  });

  test("omits the contact on a free read and owns a fresh contact on every bearing read", () => {
    read(posture, position, true).contact!.z = -1;
    assert.equal(read(posture, position, false).contact, undefined);
    assert.equal(read(posture, position, true).contact?.z, offset.z);
  });

  test("reads the hint a metre along +X under a foot turned a quarter about +Y", () => {
    const turned: IAutoMovieHumanLimbGoal = read(
      posture,
      { ...position, rotation: { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 } },
      false,
    );
    assert.ok(vclose(turned.bend, { x: 1 + knee.x + 1, y: 1 + knee.y, z: 1 + knee.z }, ROUNDOFF));
  });
});
