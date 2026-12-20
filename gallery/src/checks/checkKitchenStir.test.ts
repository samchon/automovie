import { AutoMovieGeometryBoneIndex, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { AutoMovieMotionHumanPerformance } from "@automovie/motions";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { PlaygroundPerformance } from "../playground/package/PlaygroundPerformance";
import { checkKitchenStir } from "./checkKitchenStir";
import { checkPickupTakes } from "./checkPickupTakes";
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

describe("checkKitchenStir", () => {
  test.each([0, 1, 2, 3])("the cook stirs inside the pan and lays the spoon down on take %i", (index: number) => {
    const played: checkSceneTakes.IPlayed = play("kitchen-prep-and-clear", index);
    checkKitchenStir.READERS[0]!.read(played);
  }, 600_000);

  test("rejects a working face moved out through the pan's wall", () => {
    const played: checkSceneTakes.IPlayed = play("kitchen-prep-and-clear", 0);
    const { performance } = played;
    // The same performance with the spoon's face read 0.3 m to the side.
    const moved: AutoMovieMotionHumanPerformance = Object.create(performance, {
      site: {
        value: (subject: string, point: string) => {
          const site = performance.site(subject, point);
          if (subject !== "spoon" || point !== "face") return site;
          return (time: number) => {
            const read = site(time);
            return read.success
              ? { ...read, value: { ...read.value, position: AutoMovieGeometryVector3.add(read.value.position, { x: 0.3, y: 0, z: 0 }) } }
              : read;
          };
        },
      },
    });
    assert.throws(() => checkKitchenStir.READERS[0]!.read({ ...played, performance: moved }), /pan's wall/);
  }, 600_000);

  test.each([0, 2])("the first two actions of kat stir as the whole kitchen-and-yard cast does on take %i", (index: number) => {
    // stir.test prepares kat's pickup and stir alone; its verdict stands for
    // the scene only if the whole cast performs the same stir.
    const played: checkSceneTakes.IPlayed = play("kitchen-and-yard", index);
    // The pickups of the same played take, read by the pickup owner's checks
    // rather than played again.
    const [caseR, caseL] = checkPickupTakes.clear(played.performance, "mak");
    checkPickupTakes.keep(played.performance, caseR!, "caseR");
    checkPickupTakes.keep(played.performance, caseL!, "caseL");
    const [apple] = checkPickupTakes.clear(played.performance, "nel");
    checkPickupTakes.keep(played.performance, apple!, "apple");
    const kat = played.composition.performers.find(({ subject }) => subject === "kat")!;
    const alone = PlaygroundPerformance.prepare({
      ...played.composition,
      performers: [{ ...kat, actions: kat.actions.slice(0, 2) }],
    });
    assert.ok(alone.success, alone.success ? undefined : JSON.stringify(alone.errors));
    const stir = played.performance.segments("kat")[1]!;
    assert.equal(stir.name, "useTool");
    const whole = played.performance.bones("kat");
    const cut = alone.value.performance.bones("kat");
    let worst: number = 0;
    let at: number = stir.offset;
    for (let time: number = stir.offset; time <= stir.end; time += 1 / 120)
      for (const bone of Object.values(AutoMovieGeometryBoneIndex)) {
        const a = whole(time)[bone];
        const b = cut(time)[bone];
        if (a === undefined || b === undefined) continue;
        const error: number = AutoMovieGeometryVector3.distance(a.worldPosition, b.worldPosition);
        if (error > worst) {
          worst = error;
          at = time;
        }
      }
    // The same inputs must give the same stir; only rounding may differ.
    assert.ok(worst <= 1e-9, `the cut cast moves a joint ${(worst * 1000).toFixed(3)} mm from the whole cast at ${at} s`);
  }, 600_000);
});
