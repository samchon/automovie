import { AutoMovieCompiler } from "@automovie/compiler";
import {
  AutoMovieGeometryFilmToleranceOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMoviePerformanceReader,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { readPerformance } from "../takes/package/readPerformance";
import { checkPropGrips } from "./checkPropGrips";
import { checkSceneTakes } from "./checkSceneTakes";

/** The session every take and reading of this file shares. */
const compiler: AutoMovieCompiler = new AutoMovieCompiler();
afterAll((): void => compiler.close());

function play(id: string, index: number): checkSceneTakes.IPlayed {
  const job: checkSceneTakes.ITakeJob = checkSceneTakes.list([id])[index]!;
  const result: checkSceneTakes.IResult = checkSceneTakes.play(compiler, job, checkSceneTakes.compose(job));
  assert.ok(
    result.success,
    result.success ? undefined : result.errors.map((e) =>
      `${e.location?.subject ?? ""}@${e.location?.filmTime ?? ""} [${e.path}=${e.value ?? ""}]: ${e.reason}`).join("\n"),
  );
  assert.ok(result.value.performance);
  return { ...result.value, compiler, performance: result.value.performance };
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
    const { slips }: checkPropGrips.IReport = checkPropGrips.measure(played.performance);
    // The named action's grips are read, so the check is not vacuous.
    assert.ok(slips.some((slip) => slip.action === action), `${scene} grips in ${action}`);
    reader(scene).read(played);
  }, 600_000);

  test("rejects a cart that rolls ahead of the hands", () => {
    const played: checkSceneTakes.IPlayed = play("heavy-push", 0);
    const { performance } = played;
    const roll = readPerformance.instant(performance, "cart-first", "roll");
    // The same take with the cart and its handles read 2 cm further along
    // after the first push starts rolling.
    const ahead = (time: number): IAutoMovieRigidTransform["position"] =>
      ({ x: 0, y: 0, z: time > roll ? 0.02 : 0 });
    const moved: IAutoMoviePerformanceReader = {
      ...performance,
      prop(subject, instant, site) {
        const result = performance.prop(subject, instant, site);
        if (subject !== "cart" || !result.success) return result;
        return {
          ...result,
          value: {
            ...result.value,
            position: AutoMovieGeometryVector3.add(result.value.position, ahead(instant.filmSecond)),
          },
        };
      },
    };
    const { slips }: checkPropGrips.IReport = checkPropGrips.measure(moved);
    assert.ok(
      slips.some(({ action, slip }) => action === "pushCart" && slip > AutoMovieGeometryFilmToleranceOperations.FILM_SITE),
      "a 2 cm lead breaks the grip",
    );
    assert.throws(() => reader("heavy-push").read({ ...played, performance: moved }), /slips/);
  }, 600_000);
});
