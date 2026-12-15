import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import type {
  IAutoMovieMotionHumanActionContext,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanFlight,
  IAutoMovieMotionHumanPhases,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieMotionHumanAuthoring } from "../../primitives/human/authoring/pose/AutoMovieMotionHumanAuthoring";
import { AutoMovieMotionHumanFlight } from "../../primitives/human/authoring/locomotion/AutoMovieMotionHumanFlight";
import { AutoMovieMotionHumanFoot } from "../../primitives/human/authoring/foot/AutoMovieMotionHumanFoot";
import { AutoMovieMotionHumanPhases } from "../../primitives/human/authoring/timing/AutoMovieMotionHumanPhases";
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
    assert.ok(departure !== undefined && departure.clearance >= -AutoMovieCoreFilmTolerance.RIGID,
      `the foot leaves the plane with ${departure?.clearance} m clearance`);
    const arrival: ReturnType<typeof floor> = floor(flight.read(flight.end), height);
    assert.ok(arrival !== undefined && arrival.bone === "hips");
    assert.ok(Math.abs(arrival.clearance) <= AutoMovieCoreFilmTolerance.SITE);
    for (let frame: number = 1; 0.25 + frame / 24 < flight.end; frame++) {
      const point: ReturnType<typeof floor> = floor(flight.read(0.25 + frame / 24), height);
      assert.ok(point !== undefined && point.clearance >= -AutoMovieCoreFilmTolerance.RIGID);
    }
    const replay: ReturnType<typeof floor> = floor(flight.read(flight.end), height);
    assert.equal(replay?.bone, arrival.bone);
    assert.equal(replay?.clearance, arrival.clearance);
  },
);

test("lifts a trailing running leg clear on hip-first and back-landing flights", async (): Promise<void> => {
  const body: IAutoMovieMotionHumanBody = await humanFixtureBody("f-average");
  const entry: IAutoMovieMotionHumanActionContext = oneFootSportContext(body, {}, "left");
  const strideJoints: IAutoMovieMotionHumanActionContext["entry"]["posture"]["joints"] = {
    ...entry.entry.posture.joints,
    rightUpperLeg: [-20, 2, -2],
    rightLowerLeg: [54, 0, 0],
    rightFoot: [18, 0, 0],
  };
  const runningEntry: IAutoMovieMotionHumanActionContext = {
    ...entry,
    entry: {
      ...entry.entry,
      posture: { ...entry.entry.posture, joints: strideJoints },
    },
  };
  const phases: IAutoMovieMotionHumanPhases<"start" | "push" | "release" | "end"> =
    requireMotionValue(AutoMovieMotionHumanPhases.sequenceResult<"push" | "release">(runningEntry, {
      phases: [
        { name: "push", length: 0.14, fixed: true, event: false },
        { name: "release", length: 0.75, fixed: true, event: false },
      ],
    }));
  const launched: IAutoMovieMotionHumanActionContext = AutoMovieMotionHumanAuthoring.over(runningEntry, [
    requireMotionValue(AutoMovieMotionHumanFlight.takeoff(runningEntry, {
      phases, start: "start", time: "release", feet: "left", arms: true, velocity: { x: 0, y: 0.6, z: 3 },
    })),
  ]);
  const floor: ReturnType<typeof prepareHumanMaterialContactFloor> =
    prepareHumanMaterialContactFloor(body, [...body.colliders.bones]);
  const height: number = entryFloor(body, runningEntry.entry);
  const landTarget: IAutoMovieMotionHumanFlight.IMeasureRotate["land"] =
    AutoMovieMotionHumanFoot.entryContact(runningEntry, "left").target;
  const hipTurn: IFlightRotationTurn = requireMotionValue(prepareHumanFlightRotation(launched, {
    release: 0.14,
    somersaults: "hipFirst",
    twists: -0.12,
    shape: "straight",
    velocity: { x: 0, y: 0.6, z: 3 },
    land: landTarget,
    landing: "body",
    landingPlacement: "height",
  }, "play"));
  const hipArrival: ReturnType<typeof floor> = floor(hipTurn.read(hipTurn.end), height);
  assert.ok(hipArrival !== undefined && hipArrival.bone === "hips");
  assert.ok(Math.abs(hipArrival.clearance) <= AutoMovieCoreFilmTolerance.SITE);

  const archTurn: IFlightRotationTurn = requireMotionValue(prepareHumanFlightRotation(launched, {
    release: 0.14,
    somersaults: 0.25,
    twists: 0.5,
    shape: "arch",
    velocity: { x: 0, y: 3.6, z: 3 },
    land: landTarget,
    landing: "body",
    landingPlacement: "height",
  }, "play"));
  const archArrival: ReturnType<typeof floor> = floor(archTurn.read(archTurn.end), height);
  assert.ok(
    archArrival !== undefined &&
    ["hips", "spine", "chest", "upperChest"].includes(archArrival.bone),
    `expected back bone on arch landing, got ${archArrival?.bone}`,
  );
  assert.ok(archArrival.clearance <= 0 && Math.abs(archArrival.clearance) <= AutoMovieCoreFilmTolerance.SITE);
});
