import type { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";
import type { IAutoMovieStagingBody, IAutoMovieStagingValue } from "@automovie/interface";
import assert from "node:assert/strict";

/** Play keys one second apart on a mounted opening. A blocked key still yields a motion. */
export function playOpening(
  compiler: AutoMovieCompiler,
  rig: IAutoMovieStagingBody["rig"],
  rows: readonly (readonly IAutoMovieStagingValue[])[],
  label: string,
) {
  const result = compiler.staging.compile({ staging: {
    type: "staging", id: "swing", end: { type: "instant", id: "t" + (rows.length - 1) },
    tolerance: { distance: 0.001, angle: 0.1, time: 0.001 },
    gravity: { x: 0, y: -9.80665, z: 0 }, clearance: null,
    bodies: [{
      id: "fixture", rig, fixed: true,
      start: {
        in: { type: "world" }, values: rows[0]!,
        place: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      },
    }],
    statements: [
      ...rows.map((_, second) => ({
        type: "instant" as const, id: "t" + second, at: { type: "second" as const, second },
      })),
      {
        type: "keys", id: "open", body: "fixture", pace: { type: "keyed" },
        keys: rows.map((values, i) => ({ at: { type: "instant" as const, id: "t" + i }, values })),
      },
    ],
  } });
  const errors = result.success ? [] : result.errors;
  const message = label + " " + JSON.stringify(errors.map(({ kind, reason }) => [kind, reason]));
  assert.ok(result.value, message);
  const { motion, report } = result.value;
  const open = report.statements.find(({ statement }) => statement.path[0] === "open");
  assert.ok(open && open.answers.length > 0, message);
  assert.deepEqual(open.unread, []);
  const body = motion.bodies[0]!;
  const read = (of: string, second: number): number => {
    const i = body.rig.coordinates.findIndex((axis) => axis.of.endsWith(of));
    assert.ok(i >= 0, of);
    const curve = body.coordinates[i]!;
    if (curve === -1) return body.still[i]!;
    const sample = new Float64Array(1);
    AutoMovieGeometryCubicPieceOperations.readStagedCurve(motion.curves[curve]!, second, "left", sample);
    return sample[0]!;
  };
  return { read, errors, message, met: open.answers.every(({ outcome }) => outcome.type === "met") };
}
