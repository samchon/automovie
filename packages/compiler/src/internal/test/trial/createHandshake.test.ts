import type { IAutoMovieResolvedClearance, IAutoMovieStaging } from "@automovie/interface";
import {
  type AutoMovieKinematicsClearanceMeasuring,
  AutoMovieKinematicsMovementWriting,
  AutoMovieKinematicsStagingOpening,
  AutoMovieKinematicsTimeSetting,
} from "@automovie/kinematics";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieCompilerRecording } from "../../../services/AutoMovieCompilerRecording";
import { createDatabase } from "../../records/createDatabase";
import { registerPasses } from "../../staging-compilation/registerPasses";
import { read } from "../read";
import { createHandshake } from "./createHandshake";
import { createLacedHands } from "./createLacedHands";

/** Inspect the gap laws on the initial placement, before any pose or distance solve. */
function inspect(source: IAutoMovieStaging) {
  const db = createDatabase();
  try {
    const register = registerPasses(AutoMovieCompilerRecording.create({ registry: db }));
    return read(db, (context) => {
      const passes = register(context);
      const opened = AutoMovieKinematicsStagingOpening.read({
        passes, staging: source, rig: () => assert.fail("The rigs are declared in place."),
      });
      assert.ok(opened.success);
      const timed = AutoMovieKinematicsTimeSetting.set({
        passes, ...opened.value, ways: [], state: { durations: [], limits: new Map(), wanted: [] },
      });
      assert.ok(timed.success);
      const { staging, schedule } = timed.value;
      const base = passes.layBase(source.id, { staging, schedule, carried: [] });
      const preparation = passes.prepareClearance(source.id, { rigs: staging.bodies.map(({ rig }) => rig) });
      assert.ok(base.success && preparation.success);
      const prepared = preparation.value;
      const pieces = AutoMovieKinematicsMovementWriting.stand({
        ...passes, tell: (finding) => assert.fail(finding.reason),
      }, staging, schedule.seconds);
      const reader = passes.readClearances({ staging, schedule, pieces, prepared });
      const goals = staging.statements.filter(({ statement }) => statement.type === "goal" &&
        statement.aim.type === "measure" && statement.aim.measure.type === "clearance");
      const start = Math.max(...goals.map(({ from }) => schedule.seconds[from]!));
      const end = Math.min(...goals.map(({ to }) => schedule.seconds[to]!));
      assert.ok(start < end);
      const second = (start + end) / 2;
      // A base without a root curve needs its placement before a distance
      // reader can see it. Omitting those placements must still be reported.
      const missing = passes.readClearances({ staging, schedule, pieces: base.value, prepared })
        .at({ second, side: "right", named: [] });
      assert.deepEqual(missing.findings.map(({ producer, kind, value }) => ({ producer, kind, value })),
        staging.bodies.map(({ from, to }) => ({
          producer: "AutoMovieKinematicsLinkTravel.prepare", kind: "missing",
          value: [schedule.seconds[from], schedule.seconds[to]],
        })));
      const links = (set: (typeof goals)[number]["sets"][number]) =>
        set.parts.flatMap(({ body, links, solids }) => {
          assert.equal(solids.length, 0);
          return Array.from(links, (link) => ({ body, link }));
        });
      // Each direction is a distinct closing wish. The meeting itself binds
      // the same unordered pair just once, regardless of the order of requests.
      const named = goals.flatMap(({ sets }) => links(sets[0]!).flatMap((a) =>
        links(sets[1]!).map((b) => ({ a, b, gap: -Infinity }))));
      const key = (a: number, b: number) => a < b ? `${a}/${b}` : `${b}/${a}`;
      const index = ({ body, link }: IAutoMovieResolvedClearance.ILink) => prepared.first[body]! + link;
      const wanted = new Map(named.map(({ a, b, gap }) => [key(index(a), index(b)), { a, b, gap }]));
      const ask = (pairs: readonly AutoMovieKinematicsClearanceMeasuring.INamed[]) =>
        reader.at({ second, side: "right", named: pairs });
      const unforced = ask([]);
      const full = ask(named);
      const once = ask([...wanted.values()].reverse());
      assert.deepEqual(full.findings, []);
      assert.deepEqual(once, full);
      const observed = new Set(full.pairs.map(({ pair }) => key(pair.a, pair.b)));
      assert.equal(observed.size, full.pairs.length);
      for (const pair of wanted.keys()) assert.ok(observed.has(pair), pair);
      for (const { pair } of unforced.pairs) assert.ok(observed.has(key(pair.a, pair.b)));
      assert.ok(full.pairs.every(({ pair }) => pair.gap === -0.003));
      return { goals: goals.length, requests: named.length, bindings: wanted.size };
    });
  } finally {
    db.close();
  }
}

test("reciprocal and one-way closing requests retain all partner gap laws in either order", (): void => {
  const results = [
    createHandshake([1.75, 1.75], 0.9),
    createHandshake([1.75, 1.2], 0.9),
    createHandshake([1.75, 1.75], 0.9, true),
    createHandshake([1.75, 1.75], 2.5),
    createLacedHands(1.75, "a"),
    createLacedHands(1.75, "b"),
  ].map(inspect);
  // Each of fifteen segments asks for sixteen opposing links. The two
  // directions share the 15 by 15 segment pairs but have distinct palms.
  const mutual = { goals: 30, requests: 30 * 16, bindings: 15 * 15 + 30 };
  const palm = { goals: 24, requests: 24, bindings: 24 };
  assert.deepEqual(results, [mutual, mutual, mutual, mutual, palm, palm]);
});
