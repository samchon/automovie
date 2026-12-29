import type {
  IAutoMovieEnvironmentRouteGraph,
  IAutoMovieError,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieCompilerPresentation } from "../../../services/AutoMovieCompilerPresentation";
import { finding } from "../../diagnostics/finding";
import { evaluateOpeningWindow } from "./evaluateOpeningWindow";
import { prepareCompilerCrossingRoute } from "./prepareCompilerCrossingRoute";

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

describe("Compiler continuous opening windows and crossing route bridge (#8813)", (): void => {
  test("closure bracket [1.9, 2.1] allows 1.8, marks 2.0 undecided, and refuses 2.2 via longest certain and possible spans", (): void => {
    const domain = { start: 0, end: 3 };
    const blocked = [{ start: 2.1, end: 3 }];
    const undecided = [{ start: 1.9, end: 2.1 }];

    const allow = evaluateOpeningWindow({
      domain,
      crossingSeconds: 1.8,
      blocked,
      undecided,
    });
    assert.equal(allow.verdict, "open");
    assert.ok(Math.abs(allow.longestCertain - 1.9) < 1e-12);
    assert.ok(Math.abs(allow.longestPossible - 2.1) < 1e-12);
    assert.equal(allow.earliest, 0);

    const unknown = evaluateOpeningWindow({
      domain,
      crossingSeconds: 2.0,
      blocked,
      undecided,
    });
    assert.equal(unknown.verdict, "undecided");
    assert.ok(Math.abs(unknown.longestCertain - 1.9) < 1e-12);
    assert.ok(Math.abs(unknown.longestPossible - 2.1) < 1e-12);
    assert.deepEqual(unknown.bracket, [1.9, 2.1]);

    const refuse = evaluateOpeningWindow({
      domain,
      crossingSeconds: 2.2,
      blocked,
      undecided,
    });
    assert.equal(refuse.verdict, "refused");
    assert.ok(Math.abs(refuse.longestCertain - 1.9) < 1e-12);
    assert.ok(Math.abs(refuse.longestPossible - 2.1) < 1e-12);
    assert.equal(refuse.earliest, null);

    // Two-interruption division: [1.0, 1.5] and [2.5, 3.0] split [0, 4] into 3 spans of length 1.0 s.
    const dividedOpen = evaluateOpeningWindow({
      domain: { start: 0, end: 4 },
      crossingSeconds: 0.9,
      blocked: [
        { start: 2.5, end: 3.0 },
        { start: 1.0, end: 1.5 },
      ],
    });
    assert.equal(dividedOpen.verdict, "open");
    assert.equal(dividedOpen.certainWindows.length, 3);
    assert.ok(Math.abs(dividedOpen.longestCertain - 1.0) < 1e-12);

    const dividedRefused = evaluateOpeningWindow({
      domain: { start: 0, end: 4 },
      crossingSeconds: 1.1,
      blocked: [
        { start: 1.0, end: 1.5 },
        { start: 2.5, end: 3.0 },
      ],
    });
    assert.equal(dividedRefused.verdict, "refused");
  });

  test.each([8, 16] as const)(
    "binds only demanded openings across %i disconnected links, caches repeats, and forwards continuous verdicts and ordered findings to Film (#8813)",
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

      // 1. 1.8 s fits strictly inside certain window [0, 1.9): continuously OPEN, 0 idle binds.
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

      // 2. 2.0 s falls inside closure bracket [1.9, 2.1]: UNDECIDED fail-closed with bracket [1.9, 2.1].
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

      // 3. 2.2 s exceeds longest possible window 2.1 s: REFUSED.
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

      // 4. Nonfinite stepSeconds rejects with 0 callbacks and 0 opening binds.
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
});
