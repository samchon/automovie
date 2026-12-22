import { nclose } from "@automovie/config";
import type {
  IAutoMovieCompilerFilm,
  IAutoMovieCompilerMotion,
  IAutoMovieProductionReader,
  IAutoMovieSequence,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IAutoMovieCompilerExecution, IAutoMovieCompilerPin } from "../../session";
import { digest } from "../content";
import { filmSequence } from "../test/filmSequence";
import type { ISession } from "./ISession";
import { createSession } from "./createSession";
import { productionServices } from "./productionServices";

function prepare(session: ISession, source: IAutoMovieSequence): IAutoMovieProductionReader {
  assert.ok(session.database.submit("", [source]).success);
  const result: ReturnType<IAutoMovieCompilerFilm["prepare"]> = session.open("").film.prepare("film");
  assert.ok(result.success);
  return result.value;
}

function samples(film: IAutoMovieCompilerFilm, reader: IAutoMovieProductionReader): string {
  const first: ReturnType<typeof reader.read> = reader.read(0);
  const next: ReturnType<typeof reader.frame> = reader.frame(1);
  const events: ReturnType<typeof film.events> = film.events(reader);
  assert.ok(first.success && next.success && events.success);
  return digest([first, next, reader.batch([1, 0, 1, 0.25, -1]), events]);
}

function exposure(reader: IAutoMovieProductionReader): number {
  const current: ReturnType<typeof reader.read> = reader.read(0);
  assert.ok(current.success && current.value.picture.type === "play");
  return current.value.picture.view.exposure;
}

test("reuse a fixed camera across exposure and gate edits while matching fresh and uncached reads", (): void => {
  const calls: string[] = [];
  const session: ISession = createSession({
    observe(event: IAutoMovieCompilerExecution): void {
      if (event.type === "service" && event.name.startsWith("film.")) calls.push(event.name);
    },
  }, productionServices);
  const film: IAutoMovieCompilerFilm = session.open("").film;
  function check(source: IAutoMovieSequence, expected: string[]): IAutoMovieProductionReader {
    const reader: IAutoMovieProductionReader = prepare(session, source);
    assert.deepEqual(calls.splice(0).sort(), expected);
    const actual: string = samples(film, reader);
    assert.equal(samples(film, prepare(session, structuredClone(source))), actual);
    assert.deepEqual(calls, []);
    for (const enabled of [true, false]) {
      const fresh: ISession = createSession({}, productionServices);
      fresh.database.store.enabled = enabled;
      try {
        assert.equal(samples(fresh.open("").film, prepare(fresh, source)), actual);
      } finally {
        fresh.database.close();
      }
    }
    return reader;
  }
  const first: IAutoMovieProductionReader = check(filmSequence(100, 0), ["film.exposure", "film.frame", "film.projection"]);
  const before: string = samples(film, first);
  const pin: IAutoMovieCompilerPin = session.pin("");
  const brighter: IAutoMovieProductionReader = check(filmSequence(200, 0), ["film.exposure"]);
  const original: ReturnType<IAutoMovieCompilerFilm["prepare"]> = pin.film.prepare("film");
  assert.ok(original.success);
  assert.equal(samples(pin.film, original.value), before);
  pin.release();
  const stale: ReturnType<IAutoMovieCompilerFilm["prepare"]> = pin.film.prepare("film");
  assert.ok(!stale.success);
  assert.equal(stale.errors[0].kind, "stale");
  assert.deepEqual(calls, []);
  // ISO doubles at a fixed aperture and shutter. Allow one binary64 step at two.
  assert.ok(nclose(exposure(brighter) / exposure(first), 2, 2 * Number.EPSILON));
  const shifted: IAutoMovieProductionReader = check(filmSequence(200, 1), ["film.projection"]);
  assert.notEqual(samples(film, brighter), samples(film, shifted));
  session.database.close();
  assert.equal(samples(film, first), before);
  assert.equal(samples(film, original.value), before);
  assert.deepEqual(calls, []);
});

test("retain an independent clip across pin release, caller edits and compiler closure", (): void => {
  const session: ISession = createSession({}, productionServices);
  const pin: IAutoMovieCompilerPin = session.pin("clip");
  const values: number[] = [0, 0, 0, 4, 0, 0];
  const prepared: ReturnType<IAutoMovieCompilerMotion["query"]["prepareClip"]> = pin.motion.query.prepareClip({
    id: "cross", name: null, loop: "none", duration: 2,
    tracks: [{
      channel: { kind: "node", node: "actor", path: "translation" },
      interpolation: "linear", times: [0, 2], values,
    }],
  });
  assert.ok(prepared.success);
  values.fill(0);
  const reader: IAutoMovieCompilerMotion.IClipReader = prepared.value;
  const middle: ReturnType<typeof reader.read> = reader.read(1);
  assert.ok(middle.success);
  middle.value[0]!.value.fill(-1);
  pin.release();
  const stale: ReturnType<IAutoMovieCompilerMotion["author"]["prepare"]> = pin.motion.author.prepare("missing");
  assert.ok(!stale.success);
  assert.equal(stale.errors[0].kind, "stale");
  session.database.close();
  const batch: ReturnType<typeof reader.batch> = reader.batch([2, 1, 0, 1]);
  assert.deepEqual(batch.map((sample) => sample.success), [true, true, true, true]);
  const expected: readonly number[] = [4, 2, 0, 2];
  for (const [i, sample] of batch.entries()) {
    if (!sample.success) continue;
    // The endpoints and midpoint are exact binary values for this linear track.
    assert.ok(nclose(sample.value[0]!.value[0]!, expected[i]!, Number.EPSILON));
  }
  assert.notEqual(batch[1]!.value![0]!.value, batch[3]!.value![0]!.value);
});

test("share equal push and clearance samples until a geometric input changes", (): void => {
  const calls: string[] = [];
  const session: ISession = createSession({
    observe(event: IAutoMovieCompilerExecution): void {
      if (event.type === "service" && (event.name === "film.push" || event.name === "film.check"))
        calls.push(event.name);
    },
  }, productionServices);
  const film: IAutoMovieCompilerFilm = session.open("").film;
  for (const radius of [0.1, 0.2]) {
    const source: IAutoMovieSequence = filmSequence(100, 0, 4, true, radius);
    const first: IAutoMovieProductionReader = prepare(session, source);
    assert.equal(samples(film, first), samples(film, prepare(session, source)));
    assert.deepEqual(calls.splice(0), ["film.push"]);
  }
  for (const radius of [0.1, 0.2]) {
    const production: IAutoMovieProductionReader = prepare(session, filmSequence(100, 0, 0, false, radius));
    const check: IAutoMovieCompilerFilm.ICheck = {
      check: "clearance", target: "camera", representation: "proxy", interval: [0, 1],
      grid: { rate: { numerator: 2, denominator: 1 }, origin: 0 },
      subject: { type: "retained", entryId: "play", production },
    };
    for (let i: number = 0; i < 2; ++i) {
      const inspected: ReturnType<typeof film.inspect> = film.inspect(check);
      assert.ok(inspected.success);
      assert.deepEqual(inspected.value.samples.map((sample) => sample.result), ["violated", "violated"]);
    }
    assert.deepEqual(calls.splice(0), ["film.check"]);
  }
  session.database.close();
});
