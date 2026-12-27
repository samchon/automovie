import { AutoMovieGeometryPlainContentOperations as Plain } from "@automovie/geometry";
import { nclose } from "@automovie/config";
import type {
  IAutoMovieCompilerFilm,
  IAutoMovieHumanInput,
  IAutoMovieProductionReader,
  IAutoMovieSequence,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IAutoMovieCompilerExecution, IAutoMovieCompilerGenerator, IAutoMovieCompilerPin } from "../../session";
import { stillFilm } from "../test/stillFilm";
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
  return Plain.digestPlainContent([first, next, reader.batch([1, 0, 1, 0.25, -1]), events]);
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
    for (const props of [{}, { capacity: 0 }]) {
      const fresh: ISession = createSession(props, productionServices);
      try {
        assert.equal(samples(fresh.open("").film, prepare(fresh, source)), actual);
      } finally {
        fresh.database.close();
      }
    }
    return reader;
  }
  const first: IAutoMovieProductionReader = check(stillFilm(100, 0), ["film.exposure", "film.frame", "film.projection"]);
  const before: string = samples(film, first);
  const pin: IAutoMovieCompilerPin = session.pin("");
  const brighter: IAutoMovieProductionReader = check(stillFilm(200, 0), ["film.exposure"]);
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
  const shifted: IAutoMovieProductionReader = check(stillFilm(200, 1), ["film.projection"]);
  assert.notEqual(samples(film, brighter), samples(film, shifted));
  // One that only moved in its file is measured by nothing again.
  check({ ...stillFilm(200, 1), location: { file: "film.ts", line: 50, column: 1 } }, []);
  session.database.close();
  assert.equal(samples(film, first), before);
  assert.equal(samples(film, original.value), before);
  assert.deepEqual(calls, []);
});

test("a generator of the caller adds its kind of declaration and answers for its products", (): void => {
  const asked: string[] = [];
  // Its input would stand in `IAutoMovieGeneratorInputs`, which this package must not widen for itself.
  const orchard = { type: "orchard", id: "plums" } as unknown as IAutoMovieHumanInput;
  const generator: IAutoMovieCompilerGenerator = {
    products: { orchard: ["restExtent"] } as IAutoMovieCompilerGenerator["products"],
    install: () => () => ({
      product: ((_subject: unknown, { type }: { type: string }) => {
        asked.push(type);
        return { success: true, value: null };
      }) as never,
    }),
  };
  const session: ISession = createSession({ generators: [generator] }, productionServices);
  assert.ok(session.database.submit("", [orchard]).success);
  session.open("").model.product(orchard, { type: "restExtent" });
  assert.deepEqual(asked, ["restExtent"]);
  session.database.close();
  const plain: ISession = createSession({}, productionServices);
  assert.ok(!plain.database.submit("", [orchard]).success);
  plain.database.close();
});

test("a camera that stands inside of a body violates its clearance at every sample", (): void => {
  const session: ISession = createSession({}, productionServices);
  const film: IAutoMovieCompilerFilm = session.open("").film;
  const inspected: ReturnType<typeof film.inspect> = film.inspect({
    check: "clearance", target: "camera", interval: [0, 1],
    grid: { rate: { numerator: 2, denominator: 1 }, origin: 0 },
    subject: { type: "retained", entryId: "play", production: prepare(session, stillFilm(100, 0, 0)) },
  });
  assert.ok(inspected.success);
  assert.deepEqual(inspected.value.samples.map((sample) => sample.result), ["violated", "violated"]);
  session.database.close();
});
