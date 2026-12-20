import { AutoMovieCoreFilmTolerance } from "@automovie/core";
import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieRigidTransform } from "@automovie/interface";
import type { AutoMovieMotionHumanPerformance } from "@automovie/motions";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { checkPropGrips } from "./checkPropGrips";
import { checkSceneTakes } from "./checkSceneTakes";

function play(id: string, index: number): checkSceneTakes.IPlayed {
  const job: checkSceneTakes.ITakeJob = checkSceneTakes.list([id])[index]!;
  const result: checkSceneTakes.IResult = checkSceneTakes.play(job, checkSceneTakes.compose(job));
  assert.ok(
    result.success,
    result.success ? undefined : result.errors.map(({ reason }) => reason).join("\n"),
  );
  assert.ok(result.value.performance);
  return { ...result.value, performance: result.value.performance };
}

function reader(scene: string) {
  const found = checkPropGrips.READERS.find((candidate) => candidate.scene === scene);
  assert.ok(found, `${scene} is read`);
  return found;
}

describe("checkPropGrips", () => {
  // The original takes the profile refused for a handle, a held tool, a hinge
  // or a seated grip, each with its whole cast, bodies and earlier actions.
  test.each([
    ["heavy-push", 0, "pushCart"],
    ["heavy-push", 1, "pushCart"],
    ["heavy-push", 2, "pushCart"],
    ["heavy-push", 3, "pushCart"],
    ["workshop", 0, "pushCart"],
    ["workshop", 1, "pushCart"],
    ["workshop", 2, "pushCart"],
    ["workshop", 3, "pushCart"],
    ["load-the-washer", 0, "operate"],
    ["load-the-washer", 1, "operate"],
    ["load-the-washer", 3, "operate"],
    ["driving-a-screw", 0, "useTool"],
    ["driving-a-screw", 1, "useTool"],
    ["driving-a-screw", 2, "useTool"],
    ["driving-a-screw", 3, "useTool"],
    ["car-trip", 2, "rideSeated"],
    ["rowing", 2, "rideSeated"],
  ] as const)("every hand keeps its grip in %s take %i", (scene: string, index: number, action: string) => {
    const played: checkSceneTakes.IPlayed = play(scene, index);
    const slips = checkPropGrips.measure(
      played.performance,
      played.composition.performers.map(({ subject }) => subject),
    );
    // The named action's grips are read, so the check is not vacuous.
    assert.ok(slips.some((slip) => slip.action === action), `${scene} grips in ${action}`);
    reader(scene).read(played);
  }, 600_000);

  test("rejects a cart that rolls ahead of the hands", () => {
    const played: checkSceneTakes.IPlayed = play("heavy-push", 0);
    const { performance } = played;
    const roll = performance.time({ of: "cart-first", event: "roll" });
    assert.ok(roll.success);
    // The same take with the cart and its handles read 2 cm further along
    // after the first push starts rolling.
    const ahead = (time: number): IAutoMovieRigidTransform["position"] =>
      ({ x: 0, y: 0, z: time > roll.value ? 0.02 : 0 });
    const moved: AutoMovieMotionHumanPerformance = Object.create(performance, {
      prop: {
        value: (subject: string) => {
          const frame = performance.prop(subject);
          if (subject !== "cart") return frame;
          return (time: number) => {
            const read = frame(time);
            return { ...read, position: AutoMovieGeometryVector3.add(read.position, ahead(time)) };
          };
        },
      },
      site: {
        value: (subject: string, point: string) => {
          const site = performance.site(subject, point);
          if (subject !== "cart") return site;
          return (time: number) => {
            const read = site(time);
            return read.success
              ? { ...read, value: { ...read.value, position: AutoMovieGeometryVector3.add(read.value.position, ahead(time)) } }
              : read;
          };
        },
      },
    });
    const slips = checkPropGrips.measure(moved, ["ivy"]);
    assert.ok(
      slips.some(({ action, slip }) => action === "pushCart" && slip > AutoMovieCoreFilmTolerance.SITE),
      "a 2 cm lead breaks the grip",
    );
    assert.throws(() => reader("heavy-push").read({ ...played, performance: moved }), /slips/);
  }, 600_000);
});
