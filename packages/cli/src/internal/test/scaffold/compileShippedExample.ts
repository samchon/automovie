import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieSequence,
  IAutoMovieStaging,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";

import type * as dialogueShot from "../../../../scaffold/production/src/examples/dialogueShot";
import type * as stage from "../../../../scaffold/production/src/examples/stage";

/**
 * Verify one shipped scaffold example through an isolated compiler session.
 *
 * Checks:
 * - `compiler.replace(made.declarations)` and plain-data JSON round-trip on the
 *   unmodified example;
 * - `compiler.staging.compile({ staging, demand: { horizon: 0, report: false } })`
 *   for real rig admission, body/site/coordinate/moment reachability, path
 *   laying, and the initial schedule (does NOT execute full-horizon trajectory
 *   solving or post-opening motion reports);
 * - for sequence examples with numeric shot times and an absolute staging end,
 *   `compiler.film.prepare` with the unmodified `shot.source`, the staging's
 *   own declared instants and `end`, and all inline staging bodies held
 *   `fixed: true` at their declared opening poses (validates real source
 *   bounds against the real staging span, lens, optics, edit layout, and
 *   opening-pose framing/clearance, NOT moving-subject framing or camera
 *   collisions caused by later gestures).
 */
export function compileShippedExample(
  name: string,
  module: Readonly<Record<string, unknown>>,
): void {
  const file: string = `${name}.ts`;
  const example: unknown = module[name];
  assert.ok(typeof example === "function", `${file} exports ${name}`);
  assert.equal(example.length, 0, `${file} must declare a scene without arguments`);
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
      const errors = [
        ...(compiled.success ? [] : compiled.errors),
        ...(compiled.warnings ?? []).filter(
          (finding): boolean => finding.severity === "error",
        ),
      ];
      if (!compiled.success || errors.length > 0)
        assert.fail(errors.map(AutoMovieCompiler.describe).join("\n"));
    }
    if ("sequence" in made) {
      const film = compiler.film.prepare(restWindowSequence(made.sequence));
      const filmErrors = [
        ...(film.success ? [] : film.errors),
        ...(film.warnings ?? []).filter(
          (finding): boolean => finding.severity === "error",
        ),
      ];
      assert.equal(
        filmErrors.length,
        0,
        filmErrors.map(AutoMovieCompiler.describe).join("\n"),
      );
    }
  } finally {
    compiler.close();
  }
}

/**
 * Keep every `shot.source` untouched and preserve each inline staging's own
 * absolute `instant` statements and `end` while holding bodies `fixed: true`
 * at their declared opening poses.
 *
 * Because neither `shot.source` nor `staging.end` is synthesized from the shot,
 * `compiler.film.prepare` still rejects any source bound that overruns the
 * staging's real end or names a missing instant, while avoiding full-horizon
 * motion solving. Named shot times can depend on nested acts and cycle passes.
 * Bounds on an absolute instant can also name a discarded statement. In either
 * case prepare the original scene with all those dependencies intact.
 */
function restWindowSequence(sequence: IAutoMovieSequence): IAutoMovieSequence {
  return {
    ...sequence,
    entries: sequence.entries.map((entry) => {
      if (entry.type !== "play" || entry.shot.type !== "shot") return entry;
      const { scene, source, events } = entry.shot;
      if (
        scene.type !== "scene" ||
        !("staging" in scene) ||
        scene.staging.type !== "staging" ||
        source.start.type === "moment" ||
        source.end.type === "moment" ||
        events?.some(({ at }): boolean => at.type === "moment")
      )
        return entry;
      const instants: readonly IAutoMovieStagingStatement[] =
        scene.staging.statements.filter(
          (statement): boolean =>
            statement.type === "instant" &&
            statement.at !== undefined &&
            statement.at.type === "second",
        );
      if (
        !endUsesDeclaredInstants(scene.staging.end, instants) ||
        instants.some(
          (statement): boolean =>
            statement.type === "instant" && (statement.bounds?.length ?? 0) > 0,
        )
      )
        return entry;
      const staging: IAutoMovieStaging = {
        ...scene.staging,
        id: `${scene.staging.id}RestWindow`,
        bodies: scene.staging.bodies.map((body) => ({ ...body, fixed: true })),
        statements: instants,
      };
      return {
        ...entry,
        shot: {
          ...entry.shot,
          scene: {
            ...scene,
            staging,
          },
        },
      };
    }),
  };
}

/** Whether `end` resolves solely from the retained top-level `instant` list. */
function endUsesDeclaredInstants(
  end: IAutoMovieStaging["end"],
  instants: readonly IAutoMovieStagingStatement[],
): boolean {
  if (end === undefined || end.type !== "instant") return false;
  return instants.some(
    (statement): boolean => statement.type === "instant" && statement.id === end.id,
  );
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
