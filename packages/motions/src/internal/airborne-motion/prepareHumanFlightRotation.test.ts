import { AutoMovieEngineFilmTolerance } from "@automovie/engine";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanAuthoring } from "../../authoring/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanFlight } from "../../authoring/AutoMovieMotionHumanFlight";
import { AutoMovieMotionHumanFoot } from "../../authoring/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanPhases } from "../../authoring/AutoMovieMotionHumanPhases";
import { floor as entryFloor } from "../carrier-support/human-support-frame/floor";
import { prepareHumanMaterialContactFloor } from "../material-contact/posture/prepareHumanMaterialContactFloor";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { oneFootSportContext } from "../test/motions/oneFootSportContext";
import { readMotionFinding } from "../test/motions/readMotionFinding";
import { requireMotionValue } from "../test/motions/requireMotionValue";
import type { IFlightRotationTurn } from "./IFlightRotationTurn";
import { prepareHumanFlightRotation } from "./prepareHumanFlightRotation";

test.each(["f-small", "m-tall"] as const)(
  "%s clears the ground until the pelvis arrives and refuses a hip turn without a landing plane",
  async (name: "f-small" | "m-tall"): Promise<void> => {
    const body: IAutoMovieMotionHumanBody = await humanFixtureBody(name);
    const entry: IAutoMovieMotionHumanActionContext = oneFootSportContext(body, {}, "right");
    const phases: IAutoMovieMotionHumanPhases<"start" | "push" | "release" | "end"> =
      requireMotionValue(AutoMovieMotionHumanPhases.sequenceResult<"push" | "release">(entry, {
        phases: [
          { name: "push", length: 0.25, fixed: true, event: false },
          { name: "release", length: 0.75, fixed: true, event: false },
        ],
      }));
    const turn: IAutoMovieMotionHumanFlight.IMeasureRotate = {
      release: 0.25, somersaults: "hipFirst", twists: 0.125, shape: "straight",
      velocity: { x: 0, y: 1, z: 2 }, landing: "body", landingPlacement: "height",
    };
    const context: IAutoMovieMotionHumanActionContext = AutoMovieMotionHumanAuthoring.over(entry, [
      requireMotionValue(AutoMovieMotionHumanFlight.takeoff(entry, {
        phases, start: "start", time: "release", feet: "right", velocity: turn.velocity,
      })),
    ]);
    assert.equal(readMotionFinding(prepareHumanFlightRotation(context, turn, "play")).axis, "somersaults");
    const flight: IFlightRotationTurn = requireMotionValue(prepareHumanFlightRotation(context, {
      ...turn, land: AutoMovieMotionHumanFoot.entryContact(entry, "right").target,
    }, "play"));
    const floor: ReturnType<typeof prepareHumanMaterialContactFloor> =
      prepareHumanMaterialContactFloor(body, [...body.colliders.bones]);
    const height: number = entryFloor(body, entry.entry);
    const departure: ReturnType<typeof floor> = floor(flight.read(0.25), height);
    assert.ok(departure !== undefined && departure.clearance >= -AutoMovieEngineFilmTolerance.RIGID,
      `the foot leaves the plane with ${departure?.clearance} m clearance`);
    const arrival: ReturnType<typeof floor> = floor(flight.read(flight.end), height);
    assert.ok(arrival !== undefined && arrival.bone === "hips");
    assert.ok(Math.abs(arrival.clearance) <= AutoMovieEngineFilmTolerance.SITE);
    for (let frame: number = 1; 0.25 + frame / 24 < flight.end; frame++) {
      const point: ReturnType<typeof floor> = floor(flight.read(0.25 + frame / 24), height);
      assert.ok(point !== undefined && point.clearance >= -AutoMovieEngineFilmTolerance.RIGID);
    }
    const replay: ReturnType<typeof floor> = floor(flight.read(flight.end), height);
    assert.equal(replay?.bone, arrival.bone);
    assert.equal(replay?.clearance, arrival.clearance);
  },
);
