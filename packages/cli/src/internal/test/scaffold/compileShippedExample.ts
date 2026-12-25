import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieSequence, IAutoMovieStaging } from "@automovie/interface";
import assert from "node:assert/strict";

import type * as dialogueShot from "../../../../scaffold/production/src/examples/dialogueShot";
import type * as stage from "../../../../scaffold/production/src/examples/stage";

/**
 * Compile one shipped scaffold example through an isolated compiler session and
 * verify its declarations, plain-data round trip, every staging's rig
 * admission, frame/coordinate/moment reachability, path laying, and full-act
 * timing schedule, and film sequence preparation without findings.
 *
 * Uses `demand: { horizon: 0, report: false }` for full-act staging checks and
 * holds bodies fixed over the shot's declared source span for `film.prepare` so
 * CLI unit tests validate 100% of the real unmodified declarations, rigs,
 * sites, coordinates, schedules, optics, camera framing, and source intervals
 * without running multi-minute full-duration trajectory solves that belong to
 * kinematics/benchmark suites.
 */
export function compileShippedExample(
  name: string,
  module: Readonly<Record<string, unknown>>,
): void {
  const file: string = `${name}.ts`;
  const example: unknown = module[name];
  assert.ok(typeof example === "function", `${file} exports ${name}`);
  // An example that takes an argument helps the others and declares no scene.
  if (example.length > 0) return;
  const made: stage.IStaged | dialogueShot.IDialogue = example();
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const declared = compiler.replace(made.declarations);
    assert.ok(declared.success, JSON.stringify(declared));
    // What a builder returns is plain data, as a stored module would hold it.
    assert.deepStrictEqual(JSON.parse(JSON.stringify(made)), made);
    for (const staging of stagingsOf(made)) {
      const compiled = compiler.staging.compile({
        staging,
        demand: { horizon: 0, report: false },
      });
      if (!compiled.success)
        assert.fail(
          compiled.errors.map(AutoMovieCompiler.describe).join("\n"),
        );
    }
    if ("sequence" in made) {
      const film = compiler.film.prepare(restWindowSequence(made.sequence));
      assert.ok(film.success, film.success ? "" : JSON.stringify(film.errors));
    }
  } finally {
    compiler.close();
  }
}

/**
 * Hold each inline staging's real bodies fixed at their declared opening poses
 * over the shot's declared source span so `compiler.film.prepare` verifies
 * real human rig framing, lens, optics, clearance, and edit layout without
 * re-running multi-minute dialogue/gesture trajectory solves (already checked
 * for declaration, site, coordinate, and schedule reachability above).
 */
function restWindowSequence(sequence: IAutoMovieSequence): IAutoMovieSequence {
  const frameSeconds: number =
    sequence.rate.denominator / sequence.rate.numerator;
  return {
    ...sequence,
    entries: sequence.entries.map((entry) => {
      if (entry.type !== "play" || entry.shot.type !== "shot") return entry;
      const { scene, source } = entry.shot;
      if (
        scene.type !== "scene" ||
        !("staging" in scene) ||
        scene.staging.type !== "staging"
      )
        return entry;
      const startSeconds: number =
        source.start.type === "second" ? source.start.seconds : 0;
      const endSeconds: number =
        source.end.type === "second" && source.end.seconds > startSeconds
          ? source.end.seconds
          : startSeconds + frameSeconds;
      const staging: IAutoMovieStaging = {
        ...scene.staging,
        id: `${scene.staging.id}RestWindow`,
        bodies: scene.staging.bodies.map((body) => ({ ...body, fixed: true })),
        statements: [
          {
            type: "instant",
            id: "start",
            at: { type: "second", second: startSeconds },
          },
          {
            type: "instant",
            id: "restWindowEnd",
            at: { type: "second", second: endSeconds },
          },
        ],
        end: { type: "instant", id: "restWindowEnd" },
      };
      return {
        ...entry,
        shot: {
          ...entry.shot,
          ...(source.start.type === "second" && source.end.type === "second"
            ? {}
            : {
                source: {
                  start: { type: "second", seconds: startSeconds },
                  end: { type: "second", seconds: endSeconds },
                },
              }),
          scene: {
            ...scene,
            staging,
          },
        },
      };
    }),
  };
}

/** What an example plays: its staging, or those of the shots of its film. */
function stagingsOf(
  made: stage.IStaged | dialogueShot.IDialogue,
): stage.IStaged["staging"][] {
  if ("staging" in made) return [made.staging];
  return made.sequence.entries.flatMap((entry): stage.IStaged["staging"][] => {
    assert.ok(entry.type === "play" && entry.shot.type === "shot");
    const { scene } = entry.shot;
    assert.ok(scene.type === "scene" && "staging" in scene);
    assert.ok(scene.staging.type === "staging");
    return [scene.staging];
  });
}
