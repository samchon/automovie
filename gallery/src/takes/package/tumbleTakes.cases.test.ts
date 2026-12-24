import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryBoneIndex } from "@automovie/geometry";
import type { IAutoMoviePerformanceReader, IAutoMovieResolvedBones } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { checkSceneTakes } from "../../checks/checkSceneTakes";
import { SceneTrack } from "../../scenes/SceneTrack";
import { readPerformance } from "./readPerformance";

/** The session every take and reading of this file shares. */
const compiler: AutoMovieCompiler = new AutoMovieCompiler();
afterAll((): void => compiler.close());

/** Samples a second searched for the inverted phase. */
const RATE: number = 120;

/** The scenes whose gymnasts tumble, and every published take of each. */
const JOBS: readonly checkSceneTakes.ITakeJob[] = checkSceneTakes.list([
  "gymnastics-floor",
  "gymnastics-hall",
  "vault-hall",
]);

/** Both feet above the hips. */
function inverted(height: (bone: "leftFoot" | "rightFoot" | "hips") => number): boolean {
  return Math.min(height("leftFoot"), height("rightFoot")) > height("hips");
}

/**
 * Every tumble of every gymnast on every published take, not only the first
 * take's first cartwheel: a seed, body or skill take prepares its own curves.
 *
 * Each tumble starts and ends planted, passes through an inverted phase in the
 * performance, and shows that phase in the baked track a page plays.
 */
describe("tumbles on every take", () => {
  test.each(JOBS.map((job) => [`${job.id}:${job.index}`, job] as const))(
    "%s plays every tumble through its inverted phase",
    (_name: string, job: checkSceneTakes.ITakeJob) => {
      const result: checkSceneTakes.IResult = checkSceneTakes.play(compiler, job, checkSceneTakes.compose(job));
      assert.ok(
        result.success,
        result.success ? undefined : result.errors.map(({ reason }) => reason).join("\n"),
      );
      const { performance, baked } = result.value;
      assert.ok(performance);
      const track: SceneTrack.IPrepared = SceneTrack.prepare(baked.track);
      let tumbles: number = 0;
      for (const [group, { subject }] of baked.timeline.tracks.entries()) {
        const bones: (t: number) => IAutoMovieResolvedBones = readPerformance.bones(performance, subject);
        const performed = (time: number) => (bone: "leftFoot" | "rightFoot" | "hips"): number =>
          bones(time)[AutoMovieGeometryBoneIndex[bone]]!.worldPosition.y;
        const decoded = (time: number) => {
          const placements: SceneTrack.IPlacement[] = track.sample(time)[group]!;
          return (bone: "leftFoot" | "rightFoot" | "hips"): number =>
            placements.find((placement) => placement.bone === bone)!.position.y;
        };
        for (const action of readPerformance.actions(performance, subject, false)) {
          if (action.program !== "tumble") continue;
          ++tumbles;
          const label: string = `${job.id}:${job.index} ${subject} tumble at ${action.interval.start} s`;
          const { start: offset, end }: IAutoMoviePerformanceReader.IAction["interval"] = action.interval;
          assert.ok(!inverted(performed(offset)), `${label} starts planted`);
          assert.ok(!inverted(performed(end)), `${label} ends planted`);
          let shown: boolean = false;
          let done: boolean = false;
          for (let i: number = 0; offset + i / RATE < end; ++i) {
            const time: number = offset + i / RATE;
            done ||= inverted(performed(time));
            shown ||= inverted(decoded(time));
          }
          assert.ok(done, `${label} carries both feet above the hips`);
          assert.ok(shown, `${label} shows both feet above the hips in the baked track`);
        }
      }
      assert.ok(tumbles > 0, `${job.id}:${job.index} tumbles`);
    },
    600_000,
  );
});
