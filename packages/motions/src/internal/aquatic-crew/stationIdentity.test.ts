import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieMotionHumanAquaticCrew,
  IAutoMovieMotionHumanBody,
} from "@automovie/interface";

import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { stationIdentity } from "./stationIdentity";

const BODY: Promise<IAutoMovieMotionHumanBody> = humanFixtureBody("m-average");

describe("stationIdentity", () => {
  test("copies only the eight station identity fields and strips the body reference", async () => {
    const body: IAutoMovieMotionHumanBody = await BODY;
    const station: IAutoMovieMotionHumanAquaticCrew.IStation = {
      performer: "bowRower",
      body,
      seat: "bowSeat",
      leftFoot: "bowFootL",
      rightFoot: "bowFootR",
      leftGrip: "bowGripL",
      rightGrip: "bowGripR",
      leftBlade: "bowBladeL",
      rightBlade: "bowBladeR",
    };
    const identity: IAutoMovieMotionHumanAquaticCrew.IStationIdentity =
      stationIdentity(station);
    assert.deepEqual(identity, {
      performer: "bowRower",
      seat: "bowSeat",
      leftFoot: "bowFootL",
      rightFoot: "bowFootR",
      leftGrip: "bowGripL",
      rightGrip: "bowGripR",
      leftBlade: "bowBladeL",
      rightBlade: "bowBladeR",
    });
    assert.equal("body" in identity, false);
  });
});
