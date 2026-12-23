import { AutoMovieCompiler } from "@automovie/compiler";
import {
  AutoMovieGeometryBoneIndex,
  AutoMovieGeometryFilmToleranceOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { PlaygroundPerformance } from "../../playground/package/PlaygroundPerformance";
import { SceneTake } from "../../scenes/SceneTake";
import { SCENES_STAGE_FIGHT } from "../../scenes/data/SCENES_STAGE_FIGHT";
import { readPerformance } from "./readPerformance";

/** The session every take and reading of this file shares. */
const compiler: AutoMovieCompiler = new AutoMovieCompiler();
afterAll((): void => compiler.close());

function opening(take: number, count: number) {
  const scene = SCENES_STAGE_FIGHT.find(({ id }) => id === "chokehold")!;
  assert.ok(scene.composition);
  const cast = SceneTake.apply(scene.composition, scene.takes[take]!);
  const composition = {
    ...cast,
    performers: cast.performers.map((actor) => ({ ...actor, actions: actor.actions.slice(0, count) })),
  };
  const people = composition.performers.map(({ subject }) => subject);
  const built = PlaygroundPerformance.prepare(
    composition,
    undefined,
    undefined,
    false,
    { keypoints: people, shapes: people, mass: people },
  );
  assert.ok(built.success, built.success ? undefined : JSON.stringify(built.errors));
  return { ...built.value, composition };
}

test("settles the opening contact on the moving partner without burying a finger", () => {
  const { performance } = opening(0, 1);
  const poke = readPerformance.actions(performance, "xia", false)[0]!;
  const response = readPerformance.actions(performance, "yan", false)[0]!;
  assert.equal(poke.program, "poke");
  assert.equal(response.program, "leanBack");
  const fingertip = readPerformance.regionPoint(performance, "xia", "indexTipRight");
  const target = readPerformance.regionPoint(performance, "yan", "chestLeft");
  const at = (name: string): number => readPerformance.eventTime(poke, name);
  assert.equal(response.entry, at("ready"));
  for (const t of [at("relax"), at("ready"), at("strokeEnd"), at("ready")]) {
    const p = fingertip(t);
    const q = target(t);
    assert.ok(AutoMovieGeometryVector3.distance(p, q) <= AutoMovieGeometryFilmToleranceOperations.FILM_SITE);
  }
  // An earlier quarter-interval check missed a 10.046 mm penetration
  // at 215/120 s. Measure the displayed bodies in both directions.
  checkPartner(performance);
});

function checkPartner(performance: PlaygroundPerformance.IBuilt["performance"]): void {
  const checked = readPerformance.humanVerdicts(compiler, performance, 240);
  assert.ok(checked.success, checked.success ? undefined : JSON.stringify(checked.errors));
  const partnerFindings = checked.value.findings.filter(({ check }) => check === "partner");
  assert.deepEqual(partnerFindings, []);
}

for (const take of [0, 2])
  test(`keeps the pulled torso clear without losing the timed lean in take ${take}`, () => {
    const { performance, composition } = opening(take, 2);
    const response = readPerformance.actions(performance, "yan", false)[1]!;
    const contact = readPerformance.actions(performance, "xia", false)[1]!;
    assert.equal(response.program, "grabbed");
    assert.equal(response.entry, readPerformance.eventTime(contact, "ready"));
    const stroke = readPerformance.eventTime(response, "stroke");
    const read = readPerformance.bones(performance, "yan");
    function axis(t: number) {
      const bones = read(t);
      return AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.subtract(
        bones[AutoMovieGeometryBoneIndex.chest]!.worldPosition,
        bones[AutoMovieGeometryBoneIndex.hips]!.worldPosition,
      ));
    }
    const peak = axis(stroke);
    const start = axis(response.interval.start);
    const tilt = Math.acos(Math.min(1, Math.max(-1, AutoMovieGeometryVector3.dot(peak, start)))) * 180 / Math.PI;
    const authored = composition.performers.find(({ subject }) => subject === "yan")!.actions[1]!.params as {
      lean: number;
      shift: number;
    };
    const expectedLean = response.variations.find((use) => use.key === "give.lean")?.value ?? authored.lean;
    const expectedShift = response.variations.find((use) => use.key === "give.shift")?.value ?? authored.shift;
    assert.ok(Math.abs(tilt - expectedLean) <= AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT_ANGLE);
    assert.ok(peak.z < start.z);
    const hips = (t: number) => read(t)[AutoMovieGeometryBoneIndex.hips]!.worldPosition;
    const delta = AutoMovieGeometryVector3.subtract(hips(stroke), hips(response.interval.start));
    const distance = Math.hypot(delta.x, delta.z);
    assert.ok(delta.z < 0 && distance > AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT);
    assert.ok(Math.abs(distance - expectedShift) <= AutoMovieGeometryFilmToleranceOperations.FILM_REFINEMENT);
    assert.deepEqual(axis(stroke), peak);
    checkPartner(performance);
  });
