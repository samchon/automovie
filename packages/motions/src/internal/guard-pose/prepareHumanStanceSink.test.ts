import { AutoMovieEngineBoneIndex } from "@automovie/engine";
import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../../../test/src/support/motions/humanFixtureBody";
import { nclose } from "../../../../../test/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../test/src/support/unit";
import { prepareHumanStanceSink } from "./prepareHumanStanceSink";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("prepareHumanStanceSink", () => {
  test("computes root height by law of cosines for 32-degree knee flexion and picks the lower of both legs", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const sink = prepareHumanStanceSink(body);
    const t: number = body.measure.thigh;
    const k: number = body.measure.shank;
    const span: number = Math.sqrt(
      t * t + k * k + 2 * t * k * Math.cos((32 * Math.PI) / 180),
    );
    const leftHip = body.rest[AutoMovieEngineBoneIndex.leftUpperLeg]!;
    const rightHip = body.rest[AutoMovieEngineBoneIndex.rightUpperLeg]!;
    const root = { x: 0, y: 0, z: 0 };

    // Ankles directly below hips (zero horizontal offset): rootY = ankleY + span - hipLocalY.
    const ankleY: number = body.measure.ankleHeight;
    const hSym: number = sink(root, 0, {
      left: { x: leftHip.x, y: ankleY, z: leftHip.z },
      right: { x: rightHip.x, y: ankleY, z: rightHip.z },
    });
    const expectedSym: number = ankleY + span - leftHip.y;
    assert.ok(nclose(hSym, expectedSym, 1e-12));

    // Stepping the right foot farther away horizontally lowers the required root height.
    const hWide: number = sink(root, 0, {
      left: { x: leftHip.x, y: ankleY, z: leftHip.z },
      right: { x: rightHip.x, y: ankleY, z: rightHip.z + 0.3 },
    });
    const expectedWide: number =
      ankleY + Math.sqrt(span * span - 0.3 * 0.3) - rightHip.y;
    assert.ok(hWide < hSym);
    assert.ok(nclose(hWide, expectedWide, 1e-12));
  });
});
