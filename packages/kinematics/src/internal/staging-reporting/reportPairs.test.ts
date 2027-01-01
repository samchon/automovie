import { ulps } from "@automovie/config";
import type {
  IAutoMovieRig,
  IAutoMovieRigLink,
  IAutoMovieStagingReportPair,
  IAutoMovieStagingStatement,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import type { AutoMovieKinematicsClearanceMeasuring } from "../../services/AutoMovieKinematicsClearanceMeasuring";
import { AutoMovieKinematicsStagingReporting } from "../../services/AutoMovieKinematicsStagingReporting";
import { preparePairTable } from "../clearance-measuring/preparePairTable";
import type { IMeasureContext } from "../motion-measuring/IMeasureContext";
import { createContext } from "../motion-measuring/createContext";
import { seenSeconds } from "../motion-measuring/seenSeconds";
import { playStated } from "../test/playStated";
import type { IAskedPair } from "./IAskedPair";
import type { IPairFinding } from "./IPairFinding";
import type { ISolidUnit } from "./ISolidUnit";
import { boundLinks } from "./boundLinks";
import { collectPairFindings } from "./collectPairFindings";
import { findMeetings } from "./findMeetings";
import { findPassages } from "./findPassages";
import { findRigRules } from "./findRigRules";
import { joinPairs } from "./joinPairs";
import { listedGap } from "./listedGap";
import { placeUnits } from "./placeUnits";
import { preparePairRecall } from "./preparePairRecall";
import { readPairs } from "./readPairs";
import { reportPairs } from "./reportPairs";

function makeBoxRig(
  id: string,
  linkCount: number,
  extra?: Partial<IAutoMovieRig>,
): IAutoMovieRig {
  const links: IAutoMovieRigLink[] = Array.from(
    { length: linkCount },
    (_, i): IAutoMovieRigLink => ({
      id: `link-${i}`,
      mass: null,
      solids: [
        {
          id: `solid-${i}`,
          material: "steel",
          kind: "box",
          halfExtents: { x: 0.05, y: 0.05, z: 0.05 },
          transform: {
            position: { x: 0, y: i * 0.25, z: 0 },
            rotation: { x: 0, y: 0, z: 0, w: 1 },
          },
        },
      ],
    }),
  );
  const joints: NonNullable<IAutoMovieRig["joints"]> = Array.from(
    { length: Math.max(0, linkCount - 1) },
    (_, i) => ({
      id: `joint-${i + 1}`,
      parent: `link-${i}`,
      child: `link-${i + 1}`,
      frame: {
        position: { x: 0, y: 0.25, z: 0 },
        rotation: { x: 0, y: 0, z: 0, w: 1 },
      },
      motion: {
        type: "axes" as const,
        axes: [],
      },
    }),
  );
  return {
    type: "rig",
    id,
    materials: [{ id: "steel" }],
    sites: [],
    links,
    ...(joints.length > 0 ? { joints } : {}),
    ...extra,
  };
}

function toContext(
  played: ReturnType<typeof playStated>,
  clearance: IMeasureContext["staging"]["staging"]["clearance"],
): IMeasureContext {
  const staging = {
    ...played.staging,
    staging: {
      ...played.staging.staging,
      clearance,
    },
  };
  return createContext({ staging, schedule: played.schedule, motion: played.motion }, null);
}

/** Exhaustive U*(U-1)/2 reference implementation for exact parity comparison. */
function exhaustiveReportPairs(
  context: IMeasureContext,
  near: boolean,
  measured: readonly AutoMovieKinematicsClearanceMeasuring.IMeasured[],
): readonly IAutoMovieStagingReportPair[] {
  const { motion, staging } = context;
  const { time } = staging.staging.tolerance;
  const { all, during, meetings, moves, times } = preparePairTable(
    context,
    staging.bodies.map(({ rig }) => findRigRules(rig)),
  );
  const nameLinks = (a: ISolidUnit, b: ISolidUnit): string | null => {
    const isSingle = ({ body, link }: ISolidUnit): boolean =>
      all.every((u) => u.body !== body || u.link === link);
    if (isSingle(a) && isSingle(b)) return null;
    return `${staging.bodies[a.body]!.rig.links[a.link]!.id} and ${staging.bodies[b.body]!.rig.links[b.link]!.id}`;
  };
  const findings: readonly IPairFinding[] = times.flatMap((interval) => {
    const { lawOf, present, units } = during(interval);
    const untested = (
      a: number,
      b: number,
      part: string | null,
      missing: string,
    ): IPairFinding => ({
      a,
      b,
      statement: -1,
      part,
      interval,
      least: null,
      worst: null,
      outcome: { type: "untested", missing },
    });
    const missing: IPairFinding[] = [];
    for (const [index, a] of present.entries())
      for (const b of present.slice(index + 1)) {
        const empty: number | undefined = [a, b].find(
          (body) => !units.some((unit) => unit.body === body),
        );
        if (empty !== undefined && (moves[a] || moves[b]))
          missing.push(
            untested(a, b, null, `solids of ${staging.bodies[empty]!.id}`),
          );
      }
    const distance = boundLinks(motion, present, interval);
    const asked: IAskedPair[] = [];
    const recalled: IPairFinding[] = [];
    for (const [a, one] of units.entries())
      for (const [step, other] of units.slice(a + 1).entries()) {
        if (!moves[one.body] && !moves[other.body]) continue;
        const law = lawOf(one, other);
        if (typeof law === "string")
          missing.push(untested(one.body, other.body, null, law));
        else if (law) {
          const sep: number =
            law.type === "inside"
              ? 0
              : distance(one.body, one.link, other.body, other.link);
          if (
            law.type === "inside" ||
            !(sep > 0 && sep > listedGap(law, near))
          ) {
            const known =
              near ||
              law.type === "inside" ||
              (law.type === "solid" && law.statement >= 0)
                ? null
                : preparePairRecall(measured, time)(law, one, other, interval);
            if (known === null) asked.push({ a, b: a + 1 + step, law });
            else
              recalled.push(
                ...known.map((found): IPairFinding => ({
                  a: one.body,
                  b: other.body,
                  statement: law.statement,
                  part: nameLinks(one, other),
                  ...found,
                })),
              );
          }
        }
      }
    if (asked.length === 0) return [...missing, ...recalled];
    const placed = placeUnits(motion, units, interval);
    return [
      ...missing,
      ...recalled,
      ...readPairs(placed, asked, interval, near, time).map(
        ({ pair, ...found }): IPairFinding => ({
          a: units[pair.a]!.body,
          b: units[pair.b]!.body,
          statement: pair.law.statement,
          part:
            found.outcome.type === "met"
              ? null
              : nameLinks(units[pair.a]!, units[pair.b]!),
          ...found,
        }),
      ),
    ];
  });
  return joinPairs([...findings, ...findPassages(context, meetings)], time).map(
    ({ a, b, interval, least, outcome, part, statement, worst }) => ({
      a: staging.bodies[a]!.id,
      b: staging.bodies[b]!.id,
      meeting: statement < 0 ? null : staging.statements[statement]!.address,
      least: least === null ? null : { value: least, unit: "m" },
      answer: { interval, part, outcome, worst },
    }),
  );
}

describe("Rank #1 reportPairs interval-indexed complexity guards and exhaustive parity", (): void => {
  test("N=32 and N=64 moving bodies with null clearance emit 1 missing item before join, 0 law probes, and 0 narrowphase calls; covering pass emits 0 missing", (): void => {
    const work: { links: number; solids: number; shapes: number; gathered: number; tolerances: number; samples: number }[] = [];
    for (const unitCount of [32, 64]) {
      const rigA: IAutoMovieRig = makeBoxRig(`bodyA-${unitCount}`, unitCount);
      const rigB: IAutoMovieRig = makeBoxRig(`bodyB-${unitCount}`, unitCount);

      // 1. Uncovered moving bodies, clearance: null.
      const playedUncovered = playStated({
        end: 1,
        bodies: [
          { id: "a", rig: rigA, place: [[0, 0.5], 0, 0] },
          { id: "b", rig: rigB, place: [[1, 1.5], 0, 0] },
        ],
        statements: [],
      });
      // Detect prepared queries as well as calls to the single-pose reader.
      let shapeReads: number = 0;
      let solidReads: number = 0;
      let toleranceReads: number = 0;
      // Whoever reads a distance gathers each of its links first: a prepared query once for all
      // of its poses, and the single-pose reader again for each pose.
      let gathered: number = 0;
      const watchReaders = (context: IMeasureContext): IMeasureContext => {
        const prepare = context.prepareSolids!;
        return { ...context, prepareSolids: (props) => {
          const answer = prepare(props);
          const { cores } = answer.value;
          return { ...answer, value: { ...answer.value, get cores() {
            ++gathered;
            return cores;
          } } };
        } };
      };
      // The boxes of the links are bounded from the solids of the motion, which nobody else asks.
      let boundReads: number = 0;
      const countShapes = (stated: typeof playedUncovered): IMeasureContext => {
        const played = { ...stated, motion: { ...stated.motion, bodies: stated.motion.bodies.map((body) => {
          const { rig } = body.rig;
          return { ...body, rig: { ...body.rig, rig: { ...rig, links: rig.links.map((link) => ({
            ...link,
            get solids() {
              ++boundReads;
              return link.solids;
            },
          })) } } };
        }) } };
        const context = watchReaders(toContext(played, null));
        const bodies = context.staging.bodies.map((body) => {
          const rig = body.rig.rig;
          const links = rig.links.map((link) => {
            const solids = link.solids.map((solid) => solid.kind !== "box" ? solid : {
              ...solid,
              get halfExtents() {
                ++shapeReads;
                return solid.halfExtents;
              },
            });
            return {
              ...link,
              get solids() {
                ++solidReads;
                return solids;
              },
            };
          });
          return { ...body, rig: { ...body.rig, rig: { ...rig, links } } };
        });
        const staging = context.staging.staging;
        return { ...context, staging: { ...context.staging, bodies, staging: {
          ...staging,
          get tolerance() {
            ++toleranceReads;
            return staging.tolerance;
          },
        } } };
      };
      const ctxUncovered = countShapes(playedUncovered);

      const collected = collectPairFindings(ctxUncovered, false, []);
      assert.equal(
        collected.findings.length,
        1,
        `N=${unitCount}: expected 1 missing-clearance item before join (not ${unitCount * unitCount})`,
      );
      assert.equal(
        collected.lawProbes,
        0,
        `N=${unitCount}: expected 0 per-link law probes`,
      );
      assert.equal(boundReads, 0, `N=${unitCount}: expected 0 bounded links`);
      assert.equal(gathered, 0, `N=${unitCount}: expected 0 narrowphase readers`);
      assert.equal(shapeReads, 0);
      assert.deepEqual(collected.findings[0]!.outcome, {
        type: "untested",
        missing: "clearance",
      });

      // 2. Covering whole-body pass meeting -> 0 missing items, 0 per-link law probes, 0 bounded links.
      const passMeeting: IAutoMovieStagingStatement = {
        type: "meeting",
        id: "pass-all",
        during: {
          type: "interval",
          from: { type: "instant", id: "start" },
          to: null,
        },
        a: { bodies: ["a"] },
        b: { bodies: ["b"] },
        law: { type: "pass" },
      };
      const playedPass = playStated({
        end: 1,
        bodies: [
          { id: "a", rig: rigA, place: [[0, 0.5], 0, 0] },
          { id: "b", rig: rigB, place: [[1, 1.5], 0, 0] },
        ],
        statements: [passMeeting],
      });
      const ctxPass = countShapes(playedPass);
      solidReads = 0;
      toleranceReads = 0;
      // A named passage reports its closest distance even without overlap. Compare
      // with that measurement alone so any extra ordinary pair query is visible.
      const passage = findPassages(ctxPass, findMeetings(ctxPass));
      assert.equal(passage.length, 1);
      // Both centres move at 0.5 m/s. Subtract both half widths in centimetres
      // before converting once to metres to avoid rounding an intermediate gap.
      assert.equal(passage[0]!.least, (100 - 5 - 5) / 100);
      assert.equal(passage[0]!.worst, 0);
      assert.deepEqual(passage[0]!.interval, { start: 0, end: 1 });
      assert.deepEqual(passage[0]!.outcome, {
        type: "met", remains: { value: 0, unit: "m" }, by: "samples",
      });
      work.push({
        links: 2 * unitCount,
        solids: solidReads,
        shapes: shapeReads,
        gathered,
        tolerances: toleranceReads,
        samples: seenSeconds(ctxPass.motion.interval, []).length,
      });
      // One reader gathers each link for the overlap and the minimum at all samples. The choice of
      // the nearest pairs looks once more.
      const passageReads: number = 2 * unitCount + 1;
      assert.equal(gathered, passageReads);
      const passageShapes: number = shapeReads;
      // Each box gives its extents to validation and to preparation, once per context.
      assert.equal(passageShapes, 2 * 2 * unitCount);
      const collectedPass = collectPairFindings(ctxPass, false, []);
      assert.deepEqual(collectedPass.passages, passage);
      assert.equal(gathered, 2 * passageReads);
      assert.equal(shapeReads, passageShapes);
      assert.equal(collectedPass.findings.length, 0);
      assert.equal(collectedPass.lawProbes, 0);
      assert.equal(boundReads, 0);
      const reportedPass = reportPairs(ctxPass, false, []);
      assert.equal(
        reportedPass.some(
          ({ answer: { outcome } }) =>
            outcome.type === "untested" && outcome.missing === "clearance",
        ),
        false,
      );
      assert.deepEqual(reportedPass.map(({ least }) => least), [
        { value: passage[0]!.least, unit: "m" },
      ]);
      assert.equal(gathered, 3 * passageReads);
      assert.equal(shapeReads, passageShapes);
      console.info({
        linksPerBody: unitCount, standaloneAndBothReports: {
          solidReads, shapeReads, gathered, toleranceReads,
        },
      });
      // Keep the declaration objects themselves. Neither report may retain
      // preparation from a different context, even for the same addresses.
      const collectedAgain = collectPairFindings(watchReaders(createContext(ctxPass, null)), false, []);
      assert.deepEqual(collectedAgain, collectedPass);
      assert.equal(shapeReads, 2 * passageShapes);
      assert.deepEqual(reportPairs(watchReaders(createContext(ctxPass, null)), false, []), reportedPass);
      assert.equal(shapeReads, 3 * passageShapes);
      assert.equal(gathered, 5 * passageReads);
      assert.equal(boundReads, 0);
      // The count of bounded links does see a bound.
      boundLinks(ctxPass.motion, [0, 1], ctxPass.motion.interval);
      assert.ok(boundReads > 0);
    }
    console.info({ namedPassages: work });
    for (const { links, solids, shapes, gathered, tolerances, samples } of work) {
      // One enumeration per fixed link, then validation, enclosure and reader ownership.
      assert.ok(solids <= links && shapes <= 3 * links && gathered === links + 1, JSON.stringify(work));
      // Once for the meeting, then once per frame placement, shared by both questions.
      assert.ok(tolerances <= samples + 1, JSON.stringify(work));
    }
  });

  test("named passages preserve signed separation across scale and common translations", (): void => {
    const faults: string[] = [];
    for (const [origin, h] of [[0, 1], [18_014_398_509_481_984, 1], [0, 8.682651365176084e-165]] as const) {
      const rig = (id: string, radius: number): IAutoMovieRig => {
        const base = makeBoxRig(id, 2);
        return {
          ...base,
          links: base.links.map(({ id: link, mass }) => ({
            id: link, mass,
            solids: [{
              id: `ball-${link}`, material: "steel", kind: "sphere", radius,
              transform: { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
            }],
          })),
        };
      };
      const context = toContext(playStated({
        end: 1,
        bodies: [
          { id: "a", rig: rig("one", h * 1.5), place: [origin, 0, 0] },
          { id: "b", rig: rig("two", h), place: [origin + 4 * h, 0, 0] },
        ],
        statements: [{
          type: "meeting", id: "pass",
          during: { type: "interval", from: { type: "instant", id: "start" }, to: null },
          a: { bodies: ["a"] }, b: { bodies: ["b"] }, law: { type: "pass" },
        }],
      }), null);
      const passage = findPassages(context, findMeetings(context));
      const combined = collectPairFindings(context, false, []);
      const reported = reportPairs(context, false, []);
      assert.deepEqual(combined.passages, passage);
      assert.deepEqual(combined.findings, []);
      assert.equal(passage.length, 1);
      assert.equal(passage[0]!.outcome.type, "met");
      assert.equal(passage[0]!.worst, 0);
      assert.deepEqual(passage[0]!.interval, { start: 0, end: 1 });
      assert.deepEqual(reported.map(({ least }) => least), [{ value: passage[0]!.least, unit: "m" }]);
      // Both rows tie. The common translation cancels and the gap is
      // (4 - 1.5 - 1) h, which is exactly representable in every case.
      if (passage[0]!.least !== 1.5 * h)
        faults.push(`${origin}/${h}: ${passage[0]!.least}`);
    }
    assert.deepEqual(faults, []);
  });

  test("passages retain the earliest tie, a carried overlap and an absent measurement", (): void => {
    const during = { type: "interval", from: { type: "instant", id: "start" }, to: null } as const;
    const pass: IAutoMovieStagingStatement = {
      type: "meeting", id: "pass", during, a: { bodies: ["a"] }, b: { bodies: ["b"] },
      law: { type: "pass" },
    };
    const box = makeBoxRig("box", 2);
    const blank = makeBoxRig("empty", 1, {
      links: [{ id: "empty-link", mass: null, solids: [] }],
    });
    const play = (rig: IAutoMovieRig): IMeasureContext => toContext(playStated({
      end: 1,
      bodies: [
        { id: "a", rig, place: [0, 0, [0, 0.5]] },
        { id: "b", rig: box, place: [1, 0, [0, 0.5]] },
        { id: "load", rig: box, place: [0.9375, 0, 0], by: { body: "a", relation: "hold" } },
      ],
      statements: [
        { type: "relation", id: "hold", during, meet: "frames",
          a: { type: "body", body: "a" }, b: { type: "body", body: "load" } },
        pass,
      ],
    }), null);
    const carried = play(box);
    const passages = findPassages(carried, findMeetings(carried));
    assert.deepEqual(passages.map(({ a, b, interval, outcome }) => [a, b, interval, outcome.type]), [
      [0, 1, { start: 0, end: 1 }, "met"],
      [1, 2, { start: 0, end: 1 }, "met"],
    ]);
    assert.equal(passages[0]!.worst, 0);
    assert.equal(passages[0]!.least, (100 - 5 - 5) / 100);
    assert.ok(Math.abs(passages[1]!.least! + 0.0375) <= 1e-12);
    const missing = play(blank);
    const readings = findPassages(missing, findMeetings(missing));
    assert.deepEqual(readings[0]!.outcome, { type: "untested", missing: "solids of a group" });
    assert.equal(readings[0]!.least, null);
    assert.equal(readings[0]!.worst, null);
    assert.deepEqual(readings[1], passages[1]);
    const restored = play(box);
    assert.deepEqual(findPassages(restored, findMeetings(restored)), passages);
    assert.deepEqual(collectPairFindings(restored, false, []).passages, passages);
  });

  test("passages keep both sides of a position cut and the first overlap sample", (): void => {
    const rig = makeBoxRig("cut", 3);
    for (const [from, to] of [[0, 0.5], [0.5, 1]] as const) {
      const x = (start: number): number[] => [start === from ? 0.0625 : 1, 0, 0, 0];
      const otherAxes = new Array<number>(8).fill(0);
      const context = toContext(playStated({
        end: 1,
        bodies: [
          { id: "a", rig },
          { id: "b", rig, place: {
            kind: "place", width: 3, times: Float64Array.of(0, 0.5, 1),
            coefficients: Float64Array.from([...x(0), ...otherAxes, ...x(0.5), ...otherAxes]),
          } },
        ],
        statements: [{
          type: "meeting", id: "pass",
          during: { type: "interval", from: { type: "instant", id: "start" }, to: null },
          a: { bodies: ["a"] }, b: { bodies: ["b"] }, law: { type: "pass" },
        }],
      }), null);
      const passage = findPassages(context, findMeetings(context));
      assert.equal(passage.length, 1);
      assert.deepEqual(passage[0]!.interval, { start: from, end: to });
      assert.equal(passage[0]!.worst, from);
      assert.ok(Math.abs(passage[0]!.least! + 0.0375) <= 1e-12);
    }
  });

  test("mixed exceptions (partial pass/clear/solid, split units, empty rig, rig rules, recall, near, and global clearance) match exhaustive exactly", (): void => {
    const rigMulti: IAutoMovieRig = makeBoxRig("multi", 4, {
      links: [
        {
          id: "link-0",
          mass: null,
          solids: [
            {
              id: "solid-0a",
              material: "steel",
              kind: "box",
              halfExtents: { x: 0.05, y: 0.05, z: 0.05 },
              transform: {
                position: { x: 0, y: 0, z: 0 },
                rotation: { x: 0, y: 0, z: 0, w: 1 },
              },
            },
            {
              id: "solid-0b",
              material: "steel",
              kind: "box",
              halfExtents: { x: 0.05, y: 0.05, z: 0.05 },
              transform: {
                position: { x: 0.15, y: 0, z: 0 },
                rotation: { x: 0, y: 0, z: 0, w: 1 },
              },
            },
          ],
        },
        {
          id: "link-1",
          mass: null,
          solids: [
            {
              id: "solid-1",
              material: "steel",
              kind: "box",
              halfExtents: { x: 0.05, y: 0.05, z: 0.05 },
              transform: {
                position: { x: 0, y: 0.25, z: 0 },
                rotation: { x: 0, y: 0, z: 0, w: 1 },
              },
            },
          ],
        },
        {
          id: "link-2",
          mass: null,
          solids: [
            {
              id: "solid-2",
              material: "steel",
              kind: "box",
              halfExtents: { x: 0.05, y: 0.05, z: 0.05 },
              transform: {
                position: { x: 0, y: 0.5, z: 0 },
                rotation: { x: 0, y: 0, z: 0, w: 1 },
              },
            },
          ],
        },
        {
          id: "link-3",
          mass: null,
          solids: [
            {
              id: "solid-3",
              material: "steel",
              kind: "box",
              halfExtents: { x: 0.05, y: 0.05, z: 0.05 },
              transform: {
                position: { x: 0, y: 0.75, z: 0 },
                rotation: { x: 0, y: 0, z: 0, w: 1 },
              },
            },
          ],
        },
      ],
      relations: [
        {
          type: "apart",
          id: "self-apart",
          a: ["link-0"],
          b: ["link-3"],
          gap: 0.05,
          tolerance: 0.002,
        },
      ],
    });
    const rigSimple: IAutoMovieRig = makeBoxRig("simple", 2);
    const rigEmpty: IAutoMovieRig = {
      type: "rig",
      id: "empty",
      materials: [],
      sites: [],
      links: [{ id: "root", mass: null, solids: [] }],
    };

    const statements: readonly IAutoMovieStagingStatement[] = [
      {
        type: "meeting",
        id: "partial-pass",
        during: {
          type: "interval",
          from: { type: "instant", id: "start" },
          to: null,
        },
        a: {
          bodies: ["a"],
          only: [{ body: "a", part: "solid-0a" }],
        },
        b: {
          bodies: ["b"],
          only: [{ body: "b", part: "link-0" }],
        },
        law: { type: "pass" },
      },
      {
        type: "meeting",
        id: "partial-clear",
        during: {
          type: "interval",
          from: { type: "instant", id: "start" },
          to: null,
        },
        a: {
          bodies: ["a"],
          only: [{ body: "a", part: "link-1" }],
        },
        b: {
          bodies: ["b"],
          only: [{ body: "b", part: "link-0" }],
        },
        law: { type: "clear", margin: 0.2 },
      },
      {
        type: "meeting",
        id: "partial-solid",
        during: {
          type: "interval",
          from: { type: "instant", id: "start" },
          to: null,
        },
        a: {
          bodies: ["a"],
          only: [{ body: "a", part: "link-2" }],
        },
        b: {
          bodies: ["b"],
          only: [{ body: "b", part: "link-1" }],
        },
        law: { type: "solid" },
      },
    ];

    const played = playStated({
      end: 1,
      bodies: [
        { id: "a", rig: rigMulti, place: [[0, 0.15], 0, 0] },
        { id: "b", rig: rigSimple, place: [[0.25, 0.25], 0, 0] },
        { id: "c", rig: rigSimple, place: [[5, 5], 0, 0] },
        { id: "d", rig: rigEmpty, place: [[3, 3], 0, 0] },
      ],
      statements,
    });

    const measured: readonly AutoMovieKinematicsClearanceMeasuring.IMeasured[] =
      [
        {
          away: true,
          yields: null,
          clearance: {
            a: { body: 0, link: 1 },
            b: { body: 1, link: 0 },
            statement: 2,
            gap: 0.2,
            interval: { start: 0, end: 1 },
            answer: "below",
            least: 0.05,
            worst: 0.5,
            missing: null,
          },
        },
      ];

    for (const clearance of [null, { margin: 0.05, tolerance: 0.002 }] as const) {
      const ctx: IMeasureContext = toContext(played, clearance);
      for (const near of [false, true] as const) {
        const fast = reportPairs(ctx, near, measured);
        const ref = exhaustiveReportPairs(ctx, near, measured);
        assert.deepEqual(
          fast,
          ref,
          `mismatch for clearance=${clearance ? "set" : "null"} near=${near}`,
        );
      }
    }
  });

  test("Astra BLOCKING #4: overlapping unit spheres (distance -1 m) with solid touch law (allowed depth 0.01 m, negative gap) are never pruned by AABB separation 0", (): void => {
    const unitSphereRig = (id: string): IAutoMovieRig => ({
      type: "rig",
      id,
      materials: [{ id: "steel" }],
      sites: [],
      links: [
        {
          id: "root",
          mass: null,
          solids: [
            {
              id: "ball",
              material: "steel",
              kind: "sphere",
              radius: 1,
              transform: {
                position: { x: 0, y: 0, z: 0 },
                rotation: { x: 0, y: 0, z: 0, w: 1 },
              },
            },
          ],
        },
      ],
    });
    // Two unit spheres whose centres stay ~1 m apart (signed distance = -1 m, violating allowed depth 0.01 m -> gap = -0.01).
    const played = playStated({
      end: 1,
      clearance: { margin: 0.05, tolerance: 0.002 },
      bodies: [
        { id: "a", rig: unitSphereRig("sphere-a"), place: [[0, 0.02], 0, 0] },
        { id: "b", rig: unitSphereRig("sphere-b"), place: [1, 0, 0] },
      ],
      statements: [
        {
          type: "meeting",
          id: "touch-solid",
          during: {
            type: "interval",
            from: { type: "instant", id: "start" },
            to: null,
          },
          a: { bodies: ["a"] },
          b: { bodies: ["b"] },
          law: { type: "solid", depth: 0.01 },
        },
      ],
    });
    const ctx: IMeasureContext = toContext(played, {
      margin: 0.05,
      tolerance: 0.002,
    });
    const reported = reportPairs(ctx, false, []);
    const breach = reported.find(
      ({ a, b, answer: { outcome } }) =>
        a === "a" && b === "b" && outcome.type === "nearest",
    );
    assert.ok(
      breach !== undefined,
      `expected penetration breach for overlapping unit spheres under solid depth=0.01, got ${JSON.stringify(reported)}`,
    );
    assert.ok(
      breach.least !== null && breach.least.value <= -0.95,
      `expected penetration depth near -1 m, got ${breach.least?.value}`,
    );
  });
});

test("reports the analytic passage minimum across odd branch counts and reversed declarations", () => {
  for (const count of [3, 17]) {
    const line = makeBoxRig("chain", count);
    const base = makeBoxRig("fan", count);
    // A star and a chain place their boxes on the same half-metre grid.
    // Shift the star up one step so all closest pairs have different indices.
    const star: IAutoMovieRig = {
      ...base,
      joints: base.joints!.map((joint, index) => ({
        ...joint,
        parent: "link-0",
        frame: {
          ...joint.frame,
          position: { x: 0, y: (index + 1) / 4, z: 0 },
        },
      })),
    };
    for (const initial of [1, 1 / 32]) {
      const answers: IAutoMovieStagingReportPair[] = [];
      for (const reverse of [false, true]) {
        const { staging, schedule, motion } = playStated({
          end: 1,
          bodies: [
            { id: "row", rig: line, place: [[0, 1 / 8], 0, 0] },
            { id: "rack", rig: star, place: [[initial, 5 / 32], 0.5, 0] },
          ],
          statements: [{
            type: "meeting",
            id: "cross",
            during: { type: "interval", from: { type: "instant", id: "start" }, to: null },
            a: { bodies: [reverse ? "rack" : "row"] },
            b: { bodies: [reverse ? "row" : "rack"] },
            law: { type: "pass" },
          }],
        });
        const report = AutoMovieKinematicsStagingReporting.report({
          staging, schedule, motion, laid: null, masses: [], held: [], rounds: [],
          untested: [], assumed: [],
        });
        assert.ok(report.success, JSON.stringify(report));
        const pairs = report.value.pairs;
        assert.equal(pairs.length, 1);
        const pair = pairs[0]!;
        answers.push(pair);
        assert.deepEqual([pair.a, pair.b, pair.meeting], [
          "row", "rack", { path: ["cross"], passes: [] },
        ]);
        // The relative x speed is +1/32 m/s. The overlapping variant
        // stays inside throughout, so both minima occur at the start.
        assert.equal(pair.least?.unit, "m");
        assert.ok(Math.abs(pair.least.value - (initial - 0.1)) <= ulps(1, 4));
        assert.equal(pair.answer.worst, 0);
        assert.deepEqual(pair.answer.interval, { start: 0, end: 1 });
        assert.equal(pair.answer.outcome.type, "met");
      }
      assert.deepEqual(answers[0], answers[1]);
    }
  }
});
