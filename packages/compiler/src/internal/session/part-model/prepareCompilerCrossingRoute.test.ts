import type {
  IAutoMovieEnvironmentRouteGraph,
  IAutoMovieError,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompilerPresentation } from "../../../services/AutoMovieCompilerPresentation";
import { finding } from "../../diagnostics/finding";
import type { prepareCompilerCrossingRoute } from "./prepareCompilerCrossingRoute";

const IDENTITY_ROT = { x: 0, y: 0, z: 0, w: 1 } as const;

function makeGraph(
  spaceId: string,
  portalA: string,
  portalB: string,
  posA: readonly [number, number, number],
  posB: readonly [number, number, number],
): IAutoMovieEnvironmentRouteGraph {
  const pA = { x: posA[0], y: posA[1], z: posA[2] };
  const pB = { x: posB[0], y: posB[1], z: posB[2] };
  return {
    portals: [
      {
        id: portalA,
        spaceId,
        kind: "landing",
        frame: { position: pA, rotation: IDENTITY_ROT },
        width: 1.4,
        height: 2.2,
      },
      {
        id: portalB,
        spaceId,
        kind: "opening",
        frame: { position: pB, rotation: IDENTITY_ROT },
        width: 1.4,
        height: 2.2,
      },
    ],
    links: [
      {
        connectorId: `${spaceId}-corridor`,
        from: portalA,
        to: portalB,
        length: Math.abs(posB[0] - posA[0]) + 1,
        fixtureId: null,
        sections: [
          {
            kind: "level",
            spaceId,
            surfaceId: null,
            support: "floor",
            width: 1.4,
            height: 2.2,
            availableStart: null,
            points: [pA, pB],
          },
        ],
      },
    ],
  };
}

describe("Compiler continuous crossing-route orchestration (#8813)", (): void => {
  test("moving length overflow keeps global findings and skips continuous proofs before finite reuse", () => {
    const warning: IAutoMovieError = {
      ...finding("unsupported", ["openings", "global"], [], "deck", "A measured clearance",
        "The deck has no clearance measurement.", "Measure the opening."),
      severity: "warning",
    };
    let bindings = 0;
    let getters = 0;
    const handle = AutoMovieCompilerPresentation.prepareCrossingRoute({
      globalFindings: [warning], spaces: [],
      links: ["ab", "bc"].map((id) => ({
        id, fromOccurrence: id[0]!, toOccurrence: id[1]!, fromPortal: "door", toPortal: "door",
      })),
      openings: { ab: { type: "pieces", resolve() { ++bindings; return {}; } } },
    });
    const cross = (peak: number) => handle.cross({
      from: "a/door", to: "c/door", interval: { start: 0, end: 1 }, stepSeconds: 0.5,
      state: {
        portFrame(owner, _, second) {
          const x = owner === "b" ? second === 0.5 ? peak : 1 : 0;
          return { position: { x, y: 0, z: 0 }, rotation: IDENTITY_ROT };
        },
        get continuousVerdict() {
          ++getters;
          return () => ({ verdict: "open" as const });
        },
      },
    });
    const overflow = cross(0.75 * Number.MAX_VALUE);
    assert.deepEqual([overflow.admitted, overflow.continuousCertified, overflow.route], [false, false, null]);
    assert.deepEqual(overflow.refusals, [{
      atSecond: 0.5, linkId: "", kind: "length", measured: null, limit: Number.MAX_VALUE,
      message: "Travel from a/door to c/door exceeds the representable length.",
    }]);
    assert.deepEqual(overflow.findings, [warning]);
    assert.deepEqual([bindings, getters, overflow.openingsBound, overflow.demandedLinks], [0, 0, 0, []]);
    const finite = cross(2);
    assert.ok(finite.admitted && finite.route?.maxLength === 4);
    assert.equal(finite.openingsBound, 1);
    const reads = getters;
    assert.ok(reads > 0);
    assert.deepEqual(cross(0.75 * Number.MAX_VALUE), overflow);
    assert.equal(getters, reads);
    assert.deepEqual(cross(2), { ...finite, openingsBound: 0 });
    assert.equal(bindings, 1);
    assert.equal(getters, 2 * reads);
  });
  test("rejects ambiguous portal endpoints and invalid timing before reading crossing state", () => {
    const warning: IAutoMovieError = {
      ...finding("unsupported", ["openings", "deck"], [], "deck", "A measured clearance",
        "The deck has no clearance measurement.", "Measure the opening."),
      severity: "warning",
    };
    const handle = AutoMovieCompilerPresentation.prepareCrossingRoute({
      globalFindings: [warning],
      spaces: [
        { occurrenceId: "ship/deck", graph: makeGraph("deck", "in", "door", [0, 0, 0], [1, 0, 0]) },
        { occurrenceId: "ship", graph: makeGraph("ship", "deck/door", "out", [2, 0, 0], [3, 0, 0]) },
      ],
      links: [],
    });
    const start = "ship/deck/in";
    const raw = "ship/deck/door";
    const door = handle.portalId("ship/deck", "door");
    const other = handle.portalId("ship", "deck/door");
    assert.ok(door && other && door !== other);
    assert.equal(handle.portalId("ship", "door"), undefined);
    let getters = 0;
    let methods = 0;
    let tables = 0;
    const cross = (from: string, to: string, stepSeconds = 0.5) => handle.cross({
      from, to, stepSeconds, interval: { start: 0, end: 1 },
      get state() {
        ++getters;
        return {
          riding: {
            tableAt() { ++tables; return null; },
            restPortFrame() { ++methods; return undefined; },
          },
          portFrame() { ++methods; return undefined; },
          controlValue() { ++methods; return undefined; },
          continuousVerdict() { ++methods; return undefined; },
        };
      },
    });
    for (const [result, kind] of [
      [cross(start, raw), "missing-port"], [cross(raw, start), "missing-port"],
      [cross(raw, raw), "missing-port"], [cross(start, door, NaN), "control"],
    ] as const) {
      assert.deepEqual([result.admitted, result.verdict, result.route, result.instantsEvaluated, result.edgesRead,
        result.openingsBound, result.demandedLinks, getters, methods], [false, "refused", null, 0, 0, 0, [], 0, 0]);
      assert.deepEqual(result.refusals.map((row) => row.kind), [kind]);
      assert.deepEqual(result.findings, [warning]);
      assert.equal(tables, 0);
    }
    const valid = cross(start, door);
    assert.ok(valid.admitted);
    assert.deepEqual(valid.route, { portals: [start, door], connectors: ["ship/deck/deck-corridor"], maxLength: 2 });
    assert.deepEqual([valid.edgesRead, valid.instantsEvaluated, getters, methods], [1, 3, 1, 0]);
    assert.deepEqual(valid.refusals, []);
    assert.deepEqual(valid.findings, [warning]);
    assert.equal(tables, 3);
  });

  test("reuses each opening separately while both moving legs and caller proofs change", () => {
    const resolved: string[] = [];
    const binding = (id: string): prepareCompilerCrossingRoute.IPiecesBinding => ({
      type: "pieces", resolve() { resolved.push(id); return {}; },
    });
    const handle = AutoMovieCompilerPresentation.prepareCrossingRoute({
      spaces: ["a", "b", "c"].map((id) => ({
        occurrenceId: id, graph: makeGraph(id, "in", "out", [0, 0, 0], [1, 0, 0]),
      })),
      links: ["ab", "bc"].map((id) => ({
        id, fromOccurrence: id[0]!, toOccurrence: id[1]!, fromPortal: "out", toPortal: "in",
        direction: "from-to" as const, reach: 6,
      })),
      openings: { ab: binding("ab"), bc: binding("bc") },
    });
    function cross(to: string, duration: number, reverse: boolean, aligned: boolean, refused = false) {
      const calls: string[] = [];
      const answer = handle.cross({
        from: "a/out", to, interval: { start: 0, end: 1 }, stepSeconds: 0.5, crossingSeconds: duration,
        state: {
          portFrame(occurrence, portal, time) {
            const i = 2 * (reverse ? 1 - time : time);
            const x = occurrence === "a" ? -[1, 5, 2][i]! : occurrence === "c"
              ? 1 + (aligned ? [1, 6, 2] : [6, 1, 3])[i]! : portal === "in" ? 0 : 1;
            return { position: { x, y: 0, z: 0 }, rotation: IDENTITY_ROT };
          },
          continuousVerdict(id) {
            calls.push(id);
            return { verdict: refused && id === "bc" ? "refused" : "open" };
          },
        },
      });
      assert.deepEqual(calls, to === "b/in" ? ["ab"] : ["ab", "bc"]);
      assert.deepEqual(answer.demandedLinks, calls);
      assert.equal(answer.instantsEvaluated, 3);
      assert.equal(answer.verdict, refused ? "refused" : "open");
      return [answer.route?.maxLength, answer.openingsBound, resolved.splice(0)];
    }
    // The 2 m corridor gives totals of 9, 8 and 7. Only the aligned edit attains 13.
    assert.deepEqual(cross("c/in", 0.5, false, false), [9, 2, ["ab", "bc"]]);
    assert.deepEqual(cross("c/in", 0.5, true, false), [9, 0, []]);
    assert.deepEqual(cross("c/in", 0.5, false, true), [13, 0, []]);
    assert.deepEqual(cross("c/in", 0.5, false, false, true), [undefined, 0, []]);
    assert.deepEqual(cross("b/in", 0.25, false, false), [5, 1, ["ab"]]);
    assert.deepEqual(cross("c/in", 0.5, false, false), [9, 1, ["ab"]]);
  });

  test.each([null, {}, { verdict: "OPEN" }])("an open binding never certifies malformed caller proof %j", (invalid) => {
    let reads = 0;
    const handle = AutoMovieCompilerPresentation.prepareCrossingRoute({
      spaces: ["a", "b"].map((id) => ({
        occurrenceId: id, graph: makeGraph(id, "in", "out", [0, 0, 0], [1, 0, 0]),
      })),
      links: [{ id: "bridge", fromOccurrence: "a", fromPortal: "out", toOccurrence: "b", toPortal: "in", reach: 1 }],
      openings: { bridge: { type: "pieces", resolve() { ++reads; return {}; } } },
    });
    type State = prepareCompilerCrossingRoute.ICrossRequest["state"];
    const cross = (state: State) => handle.cross({
      from: "a/out", to: "b/in", interval: { start: 0, end: 1 }, stepSeconds: 0.5, state,
    });
    for (const binds of [1, 0]) {
      const result = cross({ continuousVerdict: () => invalid as unknown as ReturnType<NonNullable<State["continuousVerdict"]>> });
      assert.equal(result.openingsBound, binds);
      assert.deepEqual([result.verdict, result.admitted, result.continuousCertified, result.route],
        ["undecided", false, false, null]);
      assert.deepEqual(result.refusals, [{
        atSecond: 0, linkId: "bridge", kind: "control", measured: null, limit: null,
        message: 'Invalid continuous verdict for link "bridge".',
      }]);
    }
    for (const result of [cross({}), cross({ continuousVerdict: () => undefined })])
      assert.ok(result.admitted && result.continuousCertified);
    assert.equal(reads, 1);
  });

  test("intersects continuous reach and doorway windows without caching the caller verdict", () => {
    let reads = 0;
    const handle = AutoMovieCompilerPresentation.prepareCrossingRoute({
      spaces: [
        { occurrenceId: "station", graph: makeGraph("station", "start", "a", [0, 0, 0], [4, 0, 0]) },
        { occurrenceId: "train", graph: makeGraph("train", "b", "end", [4.1, 0, 0], [8, 0, 0]) },
      ],
      links: [{
        id: "gap", fromOccurrence: "station", fromPortal: "a", toOccurrence: "train",
        toPortal: "b", reach: 0.15, width: 1.2, height: 2.1,
      }],
      openings: { gap: { type: "pieces", resolve() { ++reads; return {}; } } },
    });
    const cross = (verdict: "open" | "refused" | "undecided") => handle.cross({
      from: "station/start", to: "train/end", interval: { start: 0, end: 1 },
      stepSeconds: 1, crossingSeconds: 0.5,
      state: { continuousVerdict: () => ({ verdict, kind: "reach", message: "reach limit" }) },
    });
    assert.equal(cross("open").admitted, true);
    assert.equal(cross("refused").verdict, "refused");
    assert.equal(cross("undecided").verdict, "undecided");
    assert.equal(cross("open").admitted, true);
    assert.equal(reads, 1);
  });

  test.each([8, 16] as const)(
    "binds only demanded openings across %i disconnected links, delegates [1.9, 2.1] verdicts to Kinematics, and forwards verdicts and ordered findings to Film (#8813)",
    (disconnectedCount): void => {
      const spaces = [
        {
          occurrenceId: "station",
          graph: makeGraph("station", "concourse", "platform-edge", [0, 0, 0], [4, 0, 0]),
        },
        {
          occurrenceId: "train",
          graph: makeGraph("train", "car-door", "seat-bay", [4.2, 0, 0], [8, 0, 0]),
        },
      ];
      const links = [
        {
          id: "boarding-gap",
          fromOccurrence: "station",
          fromPortal: "platform-edge",
          toOccurrence: "train",
          toPortal: "car-door",
          reach: 0.5,
          control: { name: "door-open", min: 0.8, max: 1.0 },
          width: 1.2,
          height: 2.1,
        },
      ];

      let idleResolveCalls: number = 0;
      let activeResolveCalls: number = 0;
      const openings: Record<string, prepareCompilerCrossingRoute.IOpeningBinding> = {};

      const globalWarning: IAutoMovieError = {
        ...finding(
          "unsupported",
          ["openings", "global"],
          [],
          "global-notice",
          "Ordered global finding",
          "Global opening diagnostic preserved in declaration order.",
          "Inspect global opening notice.",
        ),
        severity: "warning",
      };
      const boardingNotice: IAutoMovieError = {
        ...finding(
          "unsupported",
          ["openings", "boarding-gap"],
          [],
          "boarding-notice",
          "Ordered link finding",
          "Link-specific opening notice follows global findings.",
          "Inspect boarding-gap notice.",
        ),
        severity: "warning",
      };

      openings["boarding-gap"] = {
        type: "pieces",
        findings: [boardingNotice],
        resolve: () => {
          ++activeResolveCalls;
          return {
            blocked: [{ start: 2.1, end: 3.0 }],
            undecided: [{ start: 1.9, end: 2.1 }],
          };
        },
      };

      for (let i: number = 0; i < disconnectedCount; ++i) {
        const occA = `idleA-${i}`;
        const occB = `idleB-${i}`;
        spaces.push(
          {
            occurrenceId: occA,
            graph: makeGraph(occA, "entry", "doorA", [20 + i * 10, 0, 0], [22 + i * 10, 0, 0]),
          },
          {
            occurrenceId: occB,
            graph: makeGraph(occB, "doorB", "exit", [22.2 + i * 10, 0, 0], [24 + i * 10, 0, 0]),
          },
        );
        const idleId = `idle-link-${i}`;
        links.push({
          id: idleId,
          fromOccurrence: occA,
          fromPortal: "doorA",
          toOccurrence: occB,
          toPortal: "doorB",
          reach: 0.5,
          control: { name: "door-open", min: 0.8, max: 1.0 },
          width: 1.2,
          height: 2.1,
        });
        openings[idleId] = {
          type: "pieces",
          resolve: () => {
            ++idleResolveCalls;
            return {};
          },
        };
      }

      const routeHandle = AutoMovieCompilerPresentation.prepareCrossingRoute({
        spaces,
        links,
        body: { width: 0.6, height: 1.8, maxStepHeight: 0.25, maxGap: 0.5 },
        openings,
        globalFindings: [globalWarning],
      });

      const timedState = {
        portFrame: (occ: string, portal: string): IAutoMovieRigidTransform => {
          if (occ === "station" && portal === "platform-edge") {
            return { position: { x: 4, y: 0, z: 0 }, rotation: IDENTITY_ROT };
          }
          return { position: { x: 4.2, y: 0, z: 0 }, rotation: IDENTITY_ROT };
        },
        controlValue: (): number => 1.0,
      };

      // 1. Closure bracket [1.9, 2.1]: 1.8 s fits strictly inside certain span [0, 1.9) -> OPEN, 0 idle binds.
      const open18 = routeHandle.cross({
        from: "station/concourse",
        to: "train/seat-bay",
        interval: { start: 0, end: 3 },
        stepSeconds: 0.5,
        crossingSeconds: 1.8,
        state: timedState,
      });
      assert.equal(open18.admitted, true);
      assert.equal(open18.verdict, "open");
      assert.equal(open18.continuousCertified, true);
      assert.deepEqual(open18.demandedLinks, ["boarding-gap"]);
      assert.equal(open18.openingsBound, 1);
      assert.equal(activeResolveCalls, 1);
      assert.equal(idleResolveCalls, 0);
      assert.ok(Math.abs(open18.windowsByLink["boarding-gap"]!.longestCertain - 1.9) < 1e-12);
      assert.ok(Math.abs(open18.windowsByLink["boarding-gap"]!.longestPossible - 2.1) < 1e-12);
      assert.deepEqual(
        open18.findings.map((f) => f.value),
        ["global-notice", "boarding-notice"],
      );

      // Repeat with identical interval & crossingSeconds hits cache with 0 new binds.
      const open18Repeat = routeHandle.cross({
        from: "station/concourse",
        to: "train/seat-bay",
        interval: { start: 0, end: 3 },
        stepSeconds: 0.5,
        crossingSeconds: 1.8,
        state: timedState,
      });
      assert.equal(open18Repeat.verdict, "open");
      assert.equal(open18Repeat.openingsBound, 0);
      assert.equal(activeResolveCalls, 1);
      assert.equal(idleResolveCalls, 0);

      // 2. Closure bracket [1.9, 2.1]: 2.0 s falls between certain (1.9) and possible (2.1) -> UNDECIDED fail-closed.
      const undecided20 = routeHandle.cross({
        from: "station/concourse",
        to: "train/seat-bay",
        interval: { start: 0, end: 3 },
        stepSeconds: 0.5,
        crossingSeconds: 2.0,
        state: timedState,
      });
      assert.equal(undecided20.admitted, false);
      assert.equal(undecided20.verdict, "undecided");
      assert.equal(undecided20.continuousCertified, false);
      assert.deepEqual(undecided20.windowsByLink["boarding-gap"]?.bracket, [1.9, 2.1]);
      assert.equal(idleResolveCalls, 0);

      // 3. Closure bracket [1.9, 2.1]: 2.2 s exceeds longest possible (2.1) -> REFUSED.
      const refused22 = routeHandle.cross({
        from: "station/concourse",
        to: "train/seat-bay",
        interval: { start: 0, end: 3 },
        stepSeconds: 0.5,
        crossingSeconds: 2.2,
        state: timedState,
      });
      assert.equal(refused22.admitted, false);
      assert.equal(refused22.verdict, "refused");
      assert.equal(refused22.continuousCertified, false);
      assert.equal(idleResolveCalls, 0);

      // 4. Nonfinite stepSeconds rejects cleanly with 0 callbacks and 0 opening binds.
      const invalidStep = routeHandle.cross({
        from: "station/concourse",
        to: "train/seat-bay",
        interval: { start: 0, end: 3 },
        stepSeconds: Number.NaN,
        crossingSeconds: 1.8,
        state: timedState,
      });
      assert.equal(invalidStep.admitted, false);
      assert.equal(invalidStep.verdict, "refused");
      assert.equal(invalidStep.instantsEvaluated, 0);
      assert.equal(invalidStep.openingsBound, 0);
    },
  );

  test("binds a controlled space link through a timed crossing", () => {
    const cross = (duration?: number, binding?: number, request?: number, interrupt = false) => {
      const link = {
        id: "gate", fromOccurrence: "hall", fromPortal: "door",
        toOccurrence: "deck", toPortal: "entry", reach: 0.5,
        direction: "from-to" as const, ...(duration !== undefined && { duration }),
      };
      const reader = AutoMovieCompilerPresentation.prepareCrossingRoute({
        spaces: [
          { occurrenceId: "hall", graph: makeGraph("hall", "start", "door", [0, 0, 0], [2, 0, 0]) },
          { occurrenceId: "deck", graph: makeGraph("deck", "entry", "end", [2.5, 0, 0], [4, 0, 0]) },
        ],
        links: [link],
        openings: {
          gate: {
            type: "pieces",
            ...(binding !== undefined && { crossingSeconds: binding }),
            resolve: () => ({
              blocked: [
                ...(interrupt ? [{ start: 0.9, end: 1 }] : []),
                { start: 2, end: 3 },
              ],
            }),
          },
        },
      });
      const ask = {
        from: "hall/start", to: "deck/end", interval: { start: 0, end: 3 },
        stepSeconds: 0.25, state: {}, ...(request !== undefined && { crossingSeconds: request }),
      };
      const result = reader.cross(ask);
      assert.equal(result.openingsBound, 1);
      assert.equal(reader.cross(ask).openingsBound, 0);
      assert.equal(reader.cross({ ...ask, from: ask.to, to: ask.from }).admitted, false);
      return result.admitted;
    };
    assert.deepEqual([
      cross(2), cross(2.01), cross(), cross(2, 2.01), cross(2.01, 2),
      cross(2.01, 2.01, 2), cross(2, 2, 2.01), cross(2, undefined, undefined, true),
    ], [true, false, false, false, true, true, false, false]);
  });

  test("preserves two-interruption division through Kinematics admitLink forwarding (#8813)", (): void => {
    const routeHandle = AutoMovieCompilerPresentation.prepareCrossingRoute({
      spaces: [
        {
          occurrenceId: "hall",
          graph: makeGraph("hall", "start", "door", [0, 0, 0], [2, 0, 0]),
        },
        {
          occurrenceId: "deck",
          graph: makeGraph("deck", "entry", "end", [2.1, 0, 0], [4, 0, 0]),
        },
      ],
      links: [
        {
          id: "gangway",
          fromOccurrence: "hall",
          fromPortal: "door",
          toOccurrence: "deck",
          toPortal: "entry",
          reach: 0.5,
          width: 1.2,
          height: 2.1,
        },
      ],
      openings: {
        gangway: {
          type: "pieces",
          resolve: () => ({
            blocked: [
              { start: 2.5, end: 3.0 },
              { start: 1.0, end: 1.5 },
            ],
          }),
        },
      },
    });
    const timedState = {
      portFrame: (occ: string, portal: string): IAutoMovieRigidTransform =>
        occ === "hall" && portal === "door"
          ? { position: { x: 2, y: 0, z: 0 }, rotation: IDENTITY_ROT }
          : { position: { x: 2.1, y: 0, z: 0 }, rotation: IDENTITY_ROT },
    };

    const fits = routeHandle.cross({
      from: "hall/start",
      to: "deck/end",
      interval: { start: 0, end: 4 },
      stepSeconds: 0.5,
      crossingSeconds: 0.9,
      state: timedState,
    });
    assert.equal(fits.admitted, true);
    assert.equal(fits.verdict, "open");
    assert.equal(fits.windowsByLink.gangway?.certainSpans.length, 3);
    assert.ok(Math.abs(fits.windowsByLink.gangway!.longestCertain - 1.0) < 1e-12);

    const tooLong = routeHandle.cross({
      from: "hall/start",
      to: "deck/end",
      interval: { start: 0, end: 4 },
      stepSeconds: 0.5,
      crossingSeconds: 1.1,
      state: timedState,
    });
    assert.equal(tooLong.admitted, false);
    assert.equal(tooLong.verdict, "refused");
  });
});

test.each([false, true])("exact obstruction cuts possible time before duration filtering, unknown=%s", (unknown) => {
  let resolves = 0;
  const reader = AutoMovieCompilerPresentation.prepareCrossingRoute({
    spaces: [
      { occurrenceId: "hall", graph: makeGraph("hall", "start", "door", [0, 0, 0], [2, 0, 0]) },
      { occurrenceId: "deck", graph: makeGraph("deck", "entry", "end", [2.5, 0, 0], [4, 0, 0]) },
    ],
    links: [{
      id: "gate", fromOccurrence: "hall", fromPortal: "door",
      toOccurrence: "deck", toPortal: "entry", reach: 0.5, direction: "from-to",
    }],
    openings: { gate: { type: "pieces", resolve() {
      ++resolves;
      return {
        points: [{ start: 1, end: 1 }, { start: 2, end: 2 }],
        blocked: [{ start: 0.5, end: 0.5 }],
        undecided: unknown ? [{ start: 0, end: 2 }] : [],
      };
    } } },
  });
  const cross = (crossingSeconds: number) => reader.cross({
    from: "hall/start", to: "deck/end", interval: { start: 0, end: 2 },
    state: {}, stepSeconds: 0.25, crossingSeconds,
  });
  const exact = cross(1);
  assert.equal(exact.verdict, unknown ? "undecided" : "open");
  const window = exact.windowsByLink.gate!;
  const possible = [{ start: 0, end: 1 }, { start: 1 + Number.EPSILON, end: 2 }];
  assert.deepEqual(window.possibleSpans, possible);
  assert.deepEqual(window.certainSpans, unknown ? [] : possible);
  assert.deepEqual(window.possibleWindows, [{ start: 0, end: 1 }]);
  assert.equal(cross(1).openingsBound, 0);
  assert.equal(cross(1 + Number.EPSILON).verdict, "refused");
  assert.equal(cross(1).verdict, exact.verdict);
  assert.equal(resolves, 3);
});
