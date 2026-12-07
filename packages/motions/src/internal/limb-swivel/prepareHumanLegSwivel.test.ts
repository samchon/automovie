import type {
  IAutoMovieHingedChainGeometry,
  IAutoMovieMotionHumanBody,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareHumanLegSwivel } from "./prepareHumanLegSwivel";

describe("prepareHumanLegSwivel", async () => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("m-average");

  const upper: IAutoMovieHingedChainGeometry["upper"] = {
    worldPosition: { x: 0.1, y: 0.9, z: 0 },
    worldRotation: { x: 0, y: 0, z: 0, w: 1 },
  };

  test("round-trips a hinged leg swivel angle through prepared.target().pose() and read()", () => {
    const { prepared, read } = prepareHumanLegSwivel(body, "left");
    const target: IAutoMovieVector3 = { x: 0.1, y: 0.35, z: 0.1 };
    const branches = prepared(upper).target(target).branches();
    assert.ok(branches !== null && branches.length > 0);
    const theta: number = branches[0]!.theta;
    const poseAt = prepared(upper).target(target).pose(theta);

    for (const swivel of [-40, 0, 35]) {
      const rot = poseAt(swivel).upper;
      const recovered: number = read(upper, target, rot, theta);
      assert.ok(nclose(recovered, swivel, 1e-9), `swivel ${swivel} -> ${recovered}`);
    }
  });

  test("throws when the body lacks the requested leg chain", () => {
    const missing = prepareHumanLegSwivel(
      { ...body, chains: { ...body.chains, leftLeg: undefined } },
      "left",
    );
    assert.throws(() => missing.prepared(upper), /no left leg chain/);
    assert.throws(
      () => missing.read(upper, { x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0, w: 1 }, 0),
      /no left leg chain/,
    );
  });
});
