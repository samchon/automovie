import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieCompilerReader,
  IAutoMovieRigidTransform,
  IAutoMovieStagedBody,
  IAutoMovieStagedMotion,
  IAutoMovieStagedSample,
  IAutoMovieStagedSamplePresent,
  IAutoMovieStaging,
} from "@automovie/interface";
import { AutoMovieKinematicsMotionPlaying } from "@automovie/kinematics";
import assert from "node:assert/strict";

import { AutoMovieCompilerRecording } from "../../../services/AutoMovieCompilerRecording";
import { AutoMovieCompilerStagingCompilation } from "../../../services/AutoMovieCompilerStagingCompilation";
import { createDatabase } from "../../records/createDatabase";
import { read } from "../read";
import type { ITrialReader } from "./ITrialReader";
import { listStatements } from "./listStatements";
import { listWeights } from "./listWeights";
import { TRIAL_ORIGIN } from "./TRIAL_ORIGIN";

/** Write what was found, one finding to a line, with everything it states. */
const linesOf = (findings: readonly object[]): string => findings.map((finding) => JSON.stringify(finding)).join("\n");

/**
 * Compile a staging of the trial in a session of its own and open what it gives.
 *
 * A staging with a fault is drawn all the same, and `findings` names the fault. Only one that
 * gives no motion at all cannot be opened.
 */
export function createTrialReader(
  staging: IAutoMovieStaging,
  onSample?: (second: number, side: AutoMovieCompilerSide) => void,
): ITrialReader {
  const db = createDatabase();
  const run = AutoMovieCompilerStagingCompilation.install({
    records: AutoMovieCompilerRecording.create({ registry: db }),
    rig: () => { throw new Error("Every body states its rig in place."); },
  });
  const compiled = read(db, (context) => run(context, { staging }));
  db.close();
  const findings: readonly object[] = compiled.success ? [] : compiled.errors;
  const { value } = compiled;
  if (value === null) assert.fail(`${staging.id} gives no motion:\n${linesOf(findings)}`);
  const motion: IAutoMovieStagedMotion = value.motion;
  const prepared = AutoMovieKinematicsMotionPlaying.prepare({ motion });
  if (!prepared.success) assert.fail(`${staging.id} cannot be played:\n${linesOf(prepared.errors)}`);
  const player: IAutoMovieCompilerReader<AutoMovieKinematicsMotionPlaying.IRead, IAutoMovieStagedSample> = prepared.value;

  // Several names are read at one second, so the newest sample stays.
  const playSample = (second: number, side: AutoMovieCompilerSide): IAutoMovieStagedSample => {
    onSample?.(second, side);
    return player.read({ second, side, rates: true });
  };
  let newest: IAutoMovieStagedSample = playSample(motion.interval.start, "right");
  const sampleAt = (second: number, side: AutoMovieCompilerSide): IAutoMovieStagedSample => {
    if (newest.second !== second || newest.side !== side) newest = playSample(second, side);
    return newest;
  };
  const bodyOf = (id: string): readonly [index: number, body: IAutoMovieStagedBody] => {
    const index: number = motion.bodies.findIndex((body) => body.id === id);
    const body: IAutoMovieStagedBody | undefined = motion.bodies[index];
    assert.ok(body !== undefined, `no body ${id}`);
    return [index, body];
  };
  const present = (id: string, index: number, second: number, side: AutoMovieCompilerSide): IAutoMovieStagedSamplePresent => {
    const sample = sampleAt(second, side).bodies[index];
    assert.ok(sample?.type === "present", `${id} is absent at ${second}`);
    return sample;
  };
  const frame = (id: string, part: string | null, second: number, side: AutoMovieCompilerSide = "right"): IAutoMovieRigidTransform => {
    const [index, { rig }] = bodyOf(id);
    const site = rig.rig.sites?.find((one) => one.id === part);
    const on: { readonly id: string; readonly frame: IAutoMovieRigidTransform } | null =
      site === undefined ? null : site.on.type === "link" ? site.on : assert.fail(`${part} lies on a loose part`);
    const link: number = part === null ? 0 : rig.links.findIndex((one) => one.id === (on?.id ?? part));
    assert.ok(link >= 0, `${id} has no ${part}`);
    const [x = 0, y = 0, z = 0, qx = 0, qy = 0, qz = 0, qw = 1] = present(id, index, second, side).frames.subarray(7 * link, 7 * link + 7);
    return AutoMovieGeometryRigidTransform.prepareCompose({ position: { x, y, z }, rotation: { x: qx, y: qy, z: qz, w: qw } })(on?.frame ?? TRIAL_ORIGIN);
  };
  const coordinate = (id: string, name: string): readonly [index: number, place: number] => {
    const [index, { rig }] = bodyOf(id);
    const place: number = rig.coordinates.findIndex(({ of, axis }) => `${of}.${axis}` === name);
    assert.ok(place >= 0, `${id} has no ${name}`);
    return [index, place];
  };
  const spans: ITrialReader["spans"] = (relation) => motion.relations
    .filter(({ statement }) => statement.path.at(-1) === relation)
    .map(({ interval }) => interval)
    .sort((one, two) => one.start - two.start);

  return {
    staging, compiled: value, findings: findings.map((finding) => JSON.stringify(finding)),
    warnings: (compiled.warnings ?? []).map((finding) => JSON.stringify(finding)), end: motion.interval.end, spans, frame,
    statements: new Map(listStatements(staging.statements).map((statement) => [statement.id, statement])),
    moment: (id, pass) => {
      const second = motion.instants.find(({ statement }) =>
        statement.path.at(-1) === id && (pass === undefined || statement.passes.at(-1) === pass))?.second;
      assert.ok(typeof second === "number", `${id} has no second`);
      return second;
    },
    relations: (second) => Array.from(sampleAt(second, "right").relations, (index) => motion.relations[index]?.statement.path.at(-1) ?? ""),
    value: (id, name, second) => {
      const [index, place] = coordinate(id, name);
      return present(id, index, second, "right").values[place] ?? assert.fail(name);
    },
    rate: (id, name, second, side = "right") => {
      const [index, place] = coordinate(id, name);
      return present(id, index, second, side).rates?.[place] ?? assert.fail(name);
    },
    mass: (bodies, second) => {
      const weights = listWeights(staging, bodies, (body, link) => frame(body, link, second));
      const sum = (read: (weight: (typeof weights)[number]) => number): number => weights.reduce((total, weight) => total + read(weight), 0);
      const whole: number = sum(({ mass }) => mass);
      return {
        x: sum(({ mass, centre }) => mass * centre.x) / whole,
        y: sum(({ mass, centre }) => mass * centre.y) / whole,
        z: sum(({ mass, centre }) => mass * centre.z) / whole,
      };
    },
  };
}
