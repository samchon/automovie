import { AutoMovieCompiler } from "@automovie/compiler";
import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryFilmToleranceOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { PlaygroundPerformance } from "../playground/package/PlaygroundPerformance";
import { readPerformance } from "../takes/package/readPerformance";
import { checkParkourCourse } from "./checkParkourCourse";
import { checkSceneTakes } from "./checkSceneTakes";

/** The session every take and reading of this file shares. */
const compiler: AutoMovieCompiler = new AutoMovieCompiler();
afterAll((): void => compiler.close());

/** One played take of the parkour scene, as the scene checks play it. */
function play(index: number): checkSceneTakes.IPlayed {
  const job: checkSceneTakes.ITakeJob = checkSceneTakes.list(["parkour"])[index]!;
  const result: checkSceneTakes.IResult = checkSceneTakes.play(compiler, job, checkSceneTakes.compose(job));
  assert.ok(
    result.success,
    result.success ? undefined : result.errors.map(({ reason }) => reason).join("\n"),
  );
  assert.ok(result.value.performance, "parkour has human performers");
  return { ...result.value, compiler, performance: result.value.performance };
}

/** The earliest start and latest end of a runner's named action. */
function span(played: checkSceneTakes.IPlayed, subject: string, name: string): [number, number] {
  const action = readPerformance.actions(played.performance, subject, false).find(
    (segment) => segment.program === name,
  );
  assert.ok(action, `${subject} performs ${name}`);
  return [action.interval.start, action.interval.end];
}

describe("checkParkourCourse", () => {
  test.each([0, 1, 2, 3])("both runners keep out of every fixed prop on take %i", (index: number) => {
    const played: checkSceneTakes.IPlayed = play(index);
    const [reader] = checkParkourCourse.READERS;
    assert.ok(reader!.takes.includes(index));
    // The vault, its walk and the scramble for ren; the floor work, walk and
    // climb for sol: no action is cut from either chain.
    assert.deepEqual(
      readPerformance.actions(played.performance, "ren", false).map(({ program }) => program),
      ["parkourVault", "walk", "scramble"],
    );
    assert.deepEqual(
      readPerformance.actions(played.performance, "sol", false).map(({ program }) => program),
      ["lieDown", "getUp", "walk", "climbLadder"],
    );
    reader!.read(played);
  }, 600_000);

  test.each([0, 2])("the toes at 2.375 s read the same table gap performed and decoded on take %i", (index: number) => {
    const played: checkSceneTakes.IPlayed = play(index);
    const [start, end] = span(played, "ren", "parkourVault");
    assert.ok(start <= 2.375 && 2.375 <= end, "2.375 s falls in the vault");
    const read = checkParkourCourse.sideBySide(played, "ren", "leftToes", "vault", 2.375);
    // Same world frame and the same shapes: the performed toes clear the top,
    // and the page must draw what was performed.
    assert.ok(
      read.performed >= -AutoMovieGeometryFilmToleranceOperations.FILM_RIGID,
      `performed leftToes enter the vault by ${(-read.performed * 1000).toFixed(3)} mm`,
    );
    assert.ok(
      read.decoded >= -AutoMovieGeometryFilmToleranceOperations.FILM_RIGID,
      `decoded leftToes enter the vault by ${(-read.decoded * 1000).toFixed(3)} mm where the performed ` +
        `toes keep ${(read.performed * 1000).toFixed(3)} mm, ${(read.joint * 1000).toFixed(3)} mm from the decoded joint`,
    );
  }, 600_000);

  test("detects a table raised into the vault", () => {
    const played: checkSceneTakes.IPlayed = play(0);
    const lifted = checkParkourCourse.measure(played, { lift: 0.05 });
    const ren = lifted.find(({ subject }) => subject === "ren")!;
    // A runner who clears the top by less than the lift cuts into the raised
    // table, in the performance and in the decoded track alike.
    assert.ok(ren.performed !== null && ren.performed.value < -AutoMovieGeometryFilmToleranceOperations.FILM_RIGID);
    assert.equal(ren.performed.other, "vault");
    assert.ok(ren.decoded.penetrations.some(({ subject }) => subject === "vault"));
  }, 600_000);

  test("the first-action cast of take 2 vaults as the whole cast does", () => {
    // checkParkourVault prepares ren's vault alone; its verdict stands for the
    // scene only if the whole cast performs the same vault.
    const played: checkSceneTakes.IPlayed = play(2);
    const composition = played.composition;
    const ren = composition.performers.find(({ subject }) => subject === "ren")!;
    const alone = PlaygroundPerformance.prepare({
      ...composition,
      performers: [{ ...ren, actions: ren.actions.slice(0, 1) }],
    });
    assert.ok(alone.success, alone.success ? undefined : JSON.stringify(alone.errors));
    const [start, end] = span(played, "ren", "parkourVault");
    const whole = readPerformance.bones(played.performance, "ren");
    const cut = readPerformance.bones(alone.value.performance, "ren");
    let worst: number = 0;
    let at: number = start;
    for (let time: number = start; time <= end; time += 1 / checkParkourCourse.RATE)
      for (const index of Object.values(AutoMovieGeometryBoneIndex)) {
        const a = whole(time)[index];
        const b = cut(time)[index];
        if (a === undefined || b === undefined) continue;
        const error: number = AutoMovieGeometryVector3.distance(a.worldPosition, b.worldPosition);
        if (error > worst) {
          worst = error;
          at = time;
        }
      }
    // The same inputs must give the same vault; only rounding may differ.
    assert.ok(
      worst <= 1e-9,
      `the cut cast moves a joint ${(worst * 1000).toFixed(3)} mm from the whole cast at ${at} s`,
    );
  }, 600_000);
});
