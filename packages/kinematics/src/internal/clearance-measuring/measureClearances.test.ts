import type { IAutoMovieRig, IAutoMovieStagingMeeting } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import { createContext } from "../motion-measuring/createContext";
import { viewPieces } from "../motion-measuring/viewPieces";
import { stagedFinding } from "../staged-motion/stagedFinding";
import { collectPairFindings } from "../staging-reporting/collectPairFindings";
import { impactsAt } from "../strike-resolving/impactsAt";
import { strikesAt } from "../strike-resolving/strikesAt";
import { acceptStaged } from "../test/acceptStaged";
import { playStated } from "../test/playStated";
import { TRIAL_ORIGIN } from "../test/trial/TRIAL_ORIGIN";
import { atMoment } from "../test/trial/atMoment";
import { createBlockRig } from "../test/trial/createBlockRig";
import { meetAt } from "../test/trial/meetAt";
import { onBody } from "../test/trial/onBody";
import { spanOf } from "../test/trial/spanOf";
import { withTimed } from "../test/trial/withTimed";
import { measureClearances } from "./measureClearances";
import { openContext } from "./openContext";
import { pairLinks } from "./pairLinks";
import { prepareMovementGround } from "./prepareMovementGround";
import { preparePairTable } from "./preparePairTable";

/** The moving link has a site on its upper face. Its other links pass well clear of the target. */
function rigOf(id: string, count: number, y: number): IAutoMovieRig {
  const base = createBlockRig({
    id, half: { x: 0.1, y: 0.1, z: 0.1 }, mass: 2,
    sites: [{ id: "face", frame: { ...TRIAL_ORIGIN, position: { x: 0, y, z: 0 } } }],
  });
  const root = base.links[0]!;
  const links = Array.from({ length: count }, (_, i) => ({
    ...root, id: `side${i}`, solids: root.solids.map((solid) => ({ ...solid, id: `solid${i}` })),
  }));
  return {
    ...base, links: [root, ...links],
    joints: links.map((link, i) => ({
      id: `slide${i}`, parent: root.id, child: link.id,
      frame: { ...TRIAL_ORIGIN, position: { x: 2 + i, y: 0, z: 0 } },
      motion: { type: "axes", axes: [{
        id: "distance", motion: "slide", direction: { x: 1, y: 0, z: 0 }, range: { least: -1, most: 1 }, rest: 0,
      }] },
    })),
  };
}

function countStrike(count: number, named: boolean, type: "solid" | "pass") {
  const side = (body: string): IAutoMovieStagingMeeting["a"] => ({
    bodies: [body], ...(named ? { only: [{ body, part: `${body}Body` }] } : {}),
  });
  const { staging, schedule, motion } = playStated({
    end: 1, bodies: [
      { id: "one", rig: rigOf("one", count, 0.1), place: [0, [-1.2, 1], 0] },
      { id: "two", rig: rigOf("two", 0, -0.1) },
    ],
    statements: [{
      type: "meeting", id: "touch", during: spanOf(atMoment("start")), a: side("one"), b: side("two"), law: { type },
    }, {
      type: "goal", id: "arrives", when: { type: "moment", at: atMoment("last") },
      aim: { type: "frame", in: onBody("two", "face"), frame: onBody("one", "face") },
    }],
  });
  const pieces = viewPieces(staging, motion);
  const prepared = acceptStaged(AutoMovieKinematicsClearanceMeasuring.prepare({ rigs: staging.bodies.map(({ rig }) => rig) }));
  const placed: number[] = [];
  // Each law reads the common clearance once. Exclude the reads to prepare the same goal.
  let decisions = 0;
  const observed = { ...staging, staging: { ...staging.staging, get clearance() {
    ++decisions;
    return staging.staging.clearance;
  } } };
  preparePairTable(openContext({ staging: observed, schedule, pieces }), prepared.rules);
  const setup = decisions;
  // Check for common rules once, then for contact at the one goal.
  assert.equal(setup, 2);
  decisions = 0;
  let proven = 0;
  // The movement brings the shapes of its pairs along, and with them the proof that counts here.
  const ground = prepareMovementGround({ staging: observed, schedule, prepared });
  const { pairs } = ground;
  const shapes: typeof pairs.shapes = {
    ...pairs.shapes,
    proveOver: (bodies) => {
      const prove = pairs.shapes.proveOver(bodies);
      return (asked) => {
        proven += asked.pairs.length;
        return prove({
          ...asked,
          place: (at, out) => {
            placed.push(at[0]!);
            return asked.place(at, out);
          },
        });
      };
    },
  };
  const measured = acceptStaged(measureClearances({
    staging: observed, schedule, pieces, prepared, moving: [{ body: 0, interval: motion.interval }], later: [], last: null,
    ground: { staging: observed, schedule, open: ground.open, pairs: { ...pairs, shapes } },
  }));
  assert.equal(decisions, 2 + (type === "pass" ? 0 : named ? 1 : count + 1));
  const candidates = decisions - setup;
  // One continuous search must share the ends whenever it halves a span.
  assert.equal(new Set(placed).size, placed.length);
  if (type === "solid") assert.deepEqual(placed.slice(0, 2), [0, 1]);
  // An impact takes the rebound of each of its touches once.
  let impacts = 0;
  const hits = withTimed(staging.staging, (timed) => [...strikesAt(timed).values()].flatMap((at) =>
    acceptStaged(impactsAt(timed, pieces, at.map((strike) => ({
      ...strike, response: { ...strike.response, get restitution() {
        ++impacts;
        return strike.response.restitution;
      } },
    })))).met));
  assert.equal(hits.length, Number(type === "solid"));
  return [candidates, measured.length, proven, placed.length, impacts];
}

test("a named strike proves only the pair within reach, whether four or eight links pass by", (): void => {
  const counts = [4, 8].flatMap((n) => [true, false].map((named) => {
    const [candidates, measured, proven, poses, impacts] = countStrike(n, named, "solid");
    // One pair is proven and struck. Only an unnamed strike has to bound the side links first.
    const asked = named ? 1 : n + 1;
    assert.deepEqual([candidates, measured, proven, impacts], [asked, asked, 1, 1]);
    assert.deepEqual(countStrike(n, named, "pass"), [0, 0, 0, 0, 0]);
    return poses!;
  }));
  // The links that pass by add no pose.
  assert.ok(counts[0]! > 0);
  assert.deepEqual(counts, counts.map(() => counts[0]));
  // The boxes close in on a straight way, so of the second only the half with the touch stays open.
  // It is halved down to the 1 ms that the staging tells apart, with a pose at each end of a half.
  const most = 2 * Math.ceil(Math.log2(1 / 0.001)) + 2;
  assert.ok(counts[0]! <= most, `${counts[0]} poses, at most ${most}`);
});

test("a share that touches zero at the midpoint carries the load on both sides", () => {
  const during = spanOf(atMoment("start"));
  const played = playStated({
    end: 1,
    bodies: ["carrier", "load", "target"].map((id) => ({ id, rig: rigOf(id, 0, 0.1) })),
    statements: [
      meetAt("joins", during, onBody("carrier", "face"), onBody("load", "face")),
      { type: "meeting", id: "apart", during, a: { bodies: ["carrier"], carried: true },
        b: { bodies: ["target"] }, law: { type: "clear", margin: 0.25, yields: "a" } },
    ],
  });
  const { motion } = played;
  const context = createContext({ ...played, motion: {
    ...motion,
    relations: motion.relations.map((one) => ({ ...one, lead: motion.curves.length })),
    curves: [...motion.curves, {
      kind: "scalar", width: 1, times: Float64Array.of(0, 1), coefficients: Float64Array.of(1, -4, 4, 0),
    }],
  } }, null);
  const table = preparePairTable(context, [[], [], []]);
  assert.deepEqual(table.times, [{ start: 0, end: 0.5 }, { start: 0.5, end: 1 }]);
  for (const interval of table.times) {
    const { units, lawOf } = table.during(interval);
    const law = lawOf(units[1]!, units[2]!);
    assert.ok(law && typeof law !== "string" && law.type === "clear" && law.gap === 0.25);
  }
});

test("the meeting index and every pair agree on ordered laws, carried links and changes of scope", (): void => {
  const base = rigOf("carrier", 2, 0.1);
  const rig = { ...base, links: base.links.map((link, i) => i === 0 ? {
    ...link, solids: [...link.solids, { ...link.solids[0]!, id: "extra" }],
  } : link) };
  const interval = spanOf(atMoment("start"));
  const first = spanOf(atMoment("start"), atMoment("switch"));
  const side = { bodies: ["carrier"], only: [{ body: "carrier", part: "extra" }] };
  const other = { bodies: ["target"] };
  const declarations: IAutoMovieStagingMeeting[] = [
    { type: "meeting", id: "all", a: other, b: side, law: { type: "clear", margin: 0.25, yields: "a" }, during: interval },
    { type: "meeting", id: "also", a: side, b: other, law: { type: "solid" }, during: first },
    { type: "meeting", id: "except", a: other, b: { ...side, carried: false }, law: { type: "pass" }, during: first },
  ];
  const bodies = [
    { id: "carrier", rig }, { id: "load", rig: rigOf("load", 0, 0.1) }, { id: "target", rig: rigOf("target", 0, -0.1) },
  ];
  for (const order of [bodies, [...bodies].reverse()]) {
    const { staging, motion, schedule } = playStated({
      bodies: order, end: 1, instants: { switch: 0.5 },
      statements: [meetAt("joins", first, onBody("load", "face"), onBody("carrier", "face")), ...declarations],
    });
    const table = preparePairTable(openContext({ staging, schedule, pieces: viewPieces(staging, motion) }), order.map(() => []));
    assert.equal(table.times.length, 2);
    for (const interval of table.times) {
      const { units, candidates, lawOf } = table.during(interval);
      assert.ok(candidates);
      const partners = candidates();
      const read = (indices: (i: number) => readonly number[]) => units.flatMap((a, i) =>
        indices(i).flatMap((j) => {
          if (j <= i) return [];
          const law = lawOf(a, units[j]!);
          return law === null || typeof law === "string" ? [] : [{ i, j, law }];
        }));
      const expected = read(() => [...units.keys()]);
      assert.deepEqual(read(partners), expected);
      assert.deepEqual(expected.map(({ law }) => law.type), [interval.start === 0 ? "solid" : "clear"]);
    }
  }
});

test("mixed rig and meeting candidates preserve exhaustive laws, passages and uncovered pairs", (): void => {
  for (const count of [4, 8]) {
    const base: IAutoMovieRig = rigOf("arm", count, 0.1);
    const root = base.links[0]!;
    const arm: IAutoMovieRig = {
      ...base,
      links: [{ ...root, solids: [...root.solids, { ...root.solids[0]!, id: "extra" }] }, ...base.links.slice(1)],
      relations: [
        { type: "apart", id: "partial", a: ["side0"], b: ["extra"], gap: 0.125 },
        { type: "apart", id: "whole", a: ["side2"], b: ["side1"], gap: 0.25 },
      ],
    };
    const bodies: playStated.IBody[] = [
      { id: "arm", rig: arm, place: [[0, 1], 0, 0] },
      { id: "wall", rig: rigOf("wall", 0, -0.1), fixed: true, place: [20, 0, 0] },
    ];
    const a: IAutoMovieStagingMeeting["a"] = { bodies: ["arm"], only: [{ body: "arm", part: "extra" }] };
    const b: IAutoMovieStagingMeeting["b"] = { bodies: ["wall"] };
    const during = spanOf(atMoment("start"));
    for (const order of [bodies, [...bodies].reverse()]) {
      const played: playStated.IPlayed = playStated({
        bodies: order, end: 1, instants: { switch: 0.5 },
        statements: [
          { type: "meeting", id: "first", a, b, during, law: { type: "solid" } },
          { type: "meeting", id: "reverse", a: b, b: a, during, law: { type: "clear", margin: 0.5 } },
          { type: "meeting", id: "pass", a, b, during: spanOf(atMoment("switch")), law: { type: "pass" } },
        ],
      });
      const prepared = acceptStaged(AutoMovieKinematicsClearanceMeasuring.prepare({
        rigs: played.staging.bodies.map(({ rig }) => rig),
      }));
      const context = createContext(played, null);
      const table = preparePairTable(context, prepared.rules);
      assert.equal(table.times.length, 2);
      for (const interval of table.times) {
        const current = table.during(interval);
        const { units, present, lawOf, candidates } = current;
        assert.ok(candidates);
        const partners = candidates();
        const all: number[] = [...units.keys()];
        let visits: number = 0;
        const read = (row: (i: number) => readonly number[]) => units.flatMap((one, i) =>
          row(i).flatMap((j: number) => {
            if (j <= i) return [];
            ++visits;
            const law = lawOf(one, units[j]!);
            return law === null || typeof law === "string" ? [] : [{ i, j, law }];
          }));
        const indexed = read(partners);
        // Two rig pairs and one duplicated meeting. The later passage still needs its law decision.
        assert.equal(visits, 3);
        visits = 0;
        const dense = read(() => all);
        assert.equal(visits, units.length * (units.length - 1) / 2);
        assert.deepEqual(indexed, dense);
        assert.deepEqual(dense.map(({ law }) => law.gap).sort((x, y) => x - y),
          interval.start === 0 ? [0.125, 0.25, 0.5] : [0.125, 0.25]);
        const links = pairLinks(current, table.moves, prepared.first);
        assert.deepEqual(links, pairLinks({ units, present, lawOf }, table.moves, prepared.first));
        assert.deepEqual(links.map(({ pair }) => pair.gap), [0.25]);
      }
      const { findings, passages } = collectPairFindings(context, false, []);
      assert.deepEqual(findings.filter(({ outcome }) => outcome.type === "untested").map(
        ({ a, b, interval, outcome }) => [a, b, interval, outcome],
      ), table.times.map((interval) => [0, 1, interval, { type: "untested", missing: "clearance" }]));
      assert.deepEqual(passages.map(({ interval }) => interval), [{ start: 0.5, end: 1 }]);
    }
  }
});

test("measureClearances forwards proof errors and undecided warnings while keeping valid pair witnesses", (): void => {
  const { staging, schedule, motion } = playStated({
    end: 1,
    bodies: [
      { id: "a", rig: rigOf("a", 0, 0.1), place: [0, 0, 0] },
      { id: "b", rig: rigOf("b", 0, -0.1), place: [0.15, 0, 0] },
      { id: "c", rig: rigOf("c", 0, -0.1), place: [0.25, 0, 0] },
    ],
    statements: [
      { type: "meeting", id: "ab", during: spanOf(atMoment("start")), a: { bodies: ["a"] }, b: { bodies: ["b"] }, law: { type: "clear", margin: 0.05 } },
      { type: "meeting", id: "ac", during: spanOf(atMoment("start")), a: { bodies: ["a"] }, b: { bodies: ["c"] }, law: { type: "clear", margin: 0.05 } },
    ],
  });
  const pieces = viewPieces(staging, motion);
  const prepared = acceptStaged(AutoMovieKinematicsClearanceMeasuring.prepare({ rigs: staging.bodies.map(({ rig }) => rig) }));
  const ground = prepareMovementGround({ staging, schedule, prepared });
  const runWith = (mode: "warning" | "error") => {
    const shapes: typeof ground.pairs.shapes = {
      ...ground.pairs.shapes,
      proveOver: (bodies) => {
        const real = ground.pairs.shapes.proveOver(bodies);
        return (asked) => {
          const base = real(asked);
          if (mode === "warning") {
            return {
              success: true,
              value: base.value,
              warnings: [stagedFinding("AutoMoviePhysicsClearanceProof.prove", {
                kind: "undecided",
                severity: "warning",
                segments: ["pairs", 0],
                value: 0,
                expected: "Exact proof",
                reason: "Pair 0 inexact refinement warning.",
                fix: "Check budget.",
              })],
            };
          }
          return {
            success: false,
            value: base.value.map((one, i) =>
              i === 1 ? { ...one, type: "untested" as const, least: -Infinity, reason: "Pair 1 unreadable.", spans: [] } : one),
            errors: [stagedFinding("AutoMoviePhysicsClearanceProof.prove", {
              kind: "range",
              segments: ["pairs", 1],
              value: 1,
              expected: "Valid pair",
              reason: "Pair 1 unreadable pose.",
              fix: "Provide finite pose.",
            })],
          };
        };
      },
    };
    return measureClearances({
      staging,
      schedule,
      pieces,
      prepared,
      moving: [{ body: 0, interval: motion.interval }],
      later: [],
      last: null,
      ground: { staging, schedule, open: ground.open, pairs: { ...ground.pairs, shapes } },
    });
  };
  const warned = runWith("warning");
  assert.equal(warned.success, true);
  assert.ok(warned.value.some(({ clearance }) => clearance.answer === "below"));
  assert.deepEqual(warned.warnings?.map((w) => [w.kind, w.severity]), [["undecided", "warning"]]);

  const failed = runWith("error");
  assert.equal(failed.success, false);
  assert.ok(failed.value.some(({ clearance }) => clearance.answer === "below"), "valid overlapping witness preserved");
  assert.ok(failed.value.some(({ clearance }) => clearance.answer === "untested"), "unreadable pair marked untested");
  assert.deepEqual(failed.errors.map((e) => [e.kind, e.segments]), [["range", ["pairs", 1]]]);
});
