import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieMotionHumanBody } from "@automovie/interface";

import { humanFixtureBody } from "../../../test/motions/humanFixtureBody";
import { motionActionContext } from "../../../test/motions/motionActionContext";
import { readMotionFinding } from "../../../test/motions/readMotionFinding";
import { measureFlightTether } from "./measureFlightTether";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");
const ID = { x: 0, y: 0, z: 0, w: 1 } as const;

describe("measureFlightTether", () => {
  test("refuses a negative cord length as a parameter finding", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const context = motionActionContext(body, {}, { at: { x: 0, y: 10, z: 0 } });
    const root = context.entry.posture.root;
    const anchor = {
      type: "world" as const,
      transform: { position: { x: root.x, y: root.y + 0.5, z: root.z }, rotation: ID },
    };
    const invalid: ReturnType<typeof measureFlightTether> = measureFlightTether(context, {
      anchor,
      length: -1,
      stiffness: 400,
    });
    assert.equal(invalid.value, null);
    assert.equal(readMotionFinding(invalid).kind, "parameter");
  });
});
