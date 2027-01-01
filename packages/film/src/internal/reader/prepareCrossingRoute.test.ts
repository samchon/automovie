import { AutoMovieGeometryEnvironment } from "@automovie/geometry";
import assert from "node:assert/strict";
import type {
  IAutoMovieEnvironmentRouteGraph,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { describe, test } from "vitest";

import { AutoMovieFilmPresentation } from "../../services/AutoMovieFilmPresentation";
import { prepareCrossingRoute } from "./prepareCrossingRoute";

function makeGraph(
  spaceId: string,
  portalA: string,
  portalB: string,
  posA: [number, number, number],
  posB: [number, number, number],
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

const IDENTITY_ROT = { x: 0, y: 0, z: 0, w: 1 } as const;

describe("prepareCrossingRoute (#8813)", (): void => {
  test("admits a crossing only when moving port reach and control windows hold across the entire half-open interval [start, end)", (): void => {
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

    const planner = prepareCrossingRoute({
      spaces,
      links,
      body: { width: 0.6, height: 1.8, maxStepHeight: 0.25, maxGap: 0.5 },
    });

    // 1) Train stopped at platform (gap 0.2 m <= 0.5 m) and doors open (1.0 in [0.8, 1.0]) throughout [1, 3): ADMITTED.
    const admitted = planner.cross({
      from: "station/concourse",
      to: "train/seat-bay",
      interval: { start: 1, end: 3 },
      stepSeconds: 0.5,
      state: {
        portFrame: (occ, portal): IAutoMovieRigidTransform => {
          if (occ === "station" && portal === "platform-edge")
            return { position: { x: 4, y: 0, z: 0 }, rotation: IDENTITY_ROT };
          return { position: { x: 4.2, y: 0, z: 0 }, rotation: IDENTITY_ROT };
        },
        controlValue: () => 1.0,
      },
    });
    assert.equal(admitted.admitted, true);
    assert.equal(admitted.refusals.length, 0);
    assert.ok(admitted.route !== null);
    assert.ok(admitted.route.connectors.includes("boarding-gap"));
    assert.ok(admitted.instantsEvaluated >= 5);

    // 2) Doors open at t=1.0 but close at breakpoint t=2.2 (before crossing ends at t=3.0): REFUSED with exact control refusal!
    const midDoorClose = planner.cross({
      from: "station/concourse",
      to: "train/seat-bay",
      interval: { start: 1, end: 3 },
      stepSeconds: 0.5,
      breakpoints: [2.2],
      state: {
        portFrame: (occ, portal): IAutoMovieRigidTransform => {
          if (occ === "station" && portal === "platform-edge")
            return { position: { x: 4, y: 0, z: 0 }, rotation: IDENTITY_ROT };
          return { position: { x: 4.2, y: 0, z: 0 }, rotation: IDENTITY_ROT };
        },
        controlValue: (_name, second) => (second < 2.2 ? 1.0 : 0.0),
      },
    });
    assert.equal(midDoorClose.admitted, false);
    assert.equal(midDoorClose.route, null);
    assert.ok(
      midDoorClose.refusals.some(
        (r) => r.linkId === "boarding-gap" && r.kind === "control" && r.atSecond === 2.2,
      ),
      `expected control refusal at 2.2s, got ${JSON.stringify(midDoorClose.refusals)}`,
    );

    // 3) Train starts aligned at t=1.0 (gap 0.2m) and departs linearly, exceeding 0.5m reach before t=3.0: REFUSED with reach/gap refusal!
    const departingTrain = planner.cross({
      from: "station/concourse",
      to: "train/seat-bay",
      interval: { start: 1, end: 3 },
      stepSeconds: 0.5,
      state: {
        portFrame: (occ, portal, second): IAutoMovieRigidTransform => {
          if (occ === "station" && portal === "platform-edge")
            return { position: { x: 4, y: 0, z: 0 }, rotation: IDENTITY_ROT };
          const drift = Math.max(0, second - 1.5) * 1.0;
          return { position: { x: 4.2, y: 0, z: drift }, rotation: IDENTITY_ROT };
        },
        controlValue: () => 1.0,
      },
    });
    assert.equal(departingTrain.admitted, false);
    assert.equal(departingTrain.route, null);
    assert.ok(
      departingTrain.refusals.some(
        (r) => r.linkId === "boarding-gap" && (r.kind === "reach" || r.kind === "gap"),
      ),
      `expected reach/gap refusal on departing train, got ${JSON.stringify(departingTrain.refusals)}`,
    );
  });

  test("rejects nonfinite steps, intervals, and breakpoints with zero callbacks and evaluates finite interior samples (#8813)", (): void => {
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
      },
    ];
    const planner = AutoMovieFilmPresentation.prepareCrossingRoute({
      spaces,
      links,
    });

    let frameCallbacks: number = 0;
    let controlCallbacks: number = 0;
    const countedState = {
      portFrame: (occ: string, portal: string): IAutoMovieRigidTransform => {
        ++frameCallbacks;
        if (occ === "station" && portal === "platform-edge")
          return { position: { x: 4, y: 0, z: 0 }, rotation: IDENTITY_ROT };
        return { position: { x: 4.2, y: 0, z: 0 }, rotation: IDENTITY_ROT };
      },
      controlValue: (): number => {
        ++controlCallbacks;
        return 1;
      },
    };

    // NaN step, nonpositive/infinite steps, nonfinite/overflowed intervals, and NaN breakpoints all fail with 0 callbacks.
    const invalidCases = [
      { interval: { start: 0, end: 1 }, stepSeconds: Number.NaN },
      { interval: { start: 0, end: 1 }, stepSeconds: 0 },
      { interval: { start: 0, end: 1 }, stepSeconds: -0.25 },
      { interval: { start: 0, end: 1 }, stepSeconds: Infinity },
      { interval: { start: Number.NaN, end: 1 }, stepSeconds: 0.5 },
      { interval: { start: 0, end: Number.NaN }, stepSeconds: 0.5 },
      { interval: { start: -Infinity, end: 1 }, stepSeconds: 0.5 },
      { interval: { start: -1e308, end: 1e308 }, stepSeconds: 1 },
      { interval: { start: 0, end: 1 }, stepSeconds: 1e-320 },
      { interval: { start: 0, end: 1 }, stepSeconds: 0.5, breakpoints: [Number.NaN] },
    ];
    for (const invalid of invalidCases) {
      const res = planner.cross({
        from: "station/concourse",
        to: "train/seat-bay",
        ...invalid,
        state: countedState,
      });
      assert.equal(res.admitted, false);
      assert.equal(res.verdict, "refused");
      assert.equal(res.continuousCertified, false);
      assert.equal(res.route, null);
      assert.equal(res.instantsEvaluated, 0);
      assert.equal(res.edgesRead, 0);
      assert.equal(res.refusals.length, 1);
    }
    assert.equal(frameCallbacks, 0);
    assert.equal(controlCallbacks, 0);

    // Exact inclusive limits via Geometry prepareJoinedEnvironmentLinks:
    // distance 0.5 and control 1.0 are admitted; 0.5 + 2^-41 and 1.0 + 2^-41 are refused!
    const exactBoundaryPlanner = AutoMovieFilmPresentation.prepareCrossingRoute({
      spaces,
      links: [
        {
          id: "boarding-gap",
          fromOccurrence: "station",
          fromPortal: "platform-edge",
          toOccurrence: "train",
          toPortal: "car-door",
          reach: 0.5,
          control: { name: "door-open", min: 0.8, max: 1.0 },
        },
      ],
    });
    // Exact IEEE-754 power of two: 2^-41 = 1 / 2^41.
    const excess: number = 1 / 2_199_023_255_552;
    const atExactReach = exactBoundaryPlanner.cross({
      from: "station/concourse",
      to: "train/seat-bay",
      interval: { start: 0, end: 1 },
      stepSeconds: 0.5,
      state: {
        portFrame: (occ, portal): IAutoMovieRigidTransform =>
          occ === "station" && portal === "platform-edge"
            ? { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY_ROT }
            : { position: { x: 0.5, y: 0, z: 0 }, rotation: IDENTITY_ROT },
        controlValue: () => 1.0,
      },
    });
    assert.equal(atExactReach.admitted, true);
    assert.equal(atExactReach.continuousCertified, false);
    assert.equal(atExactReach.verdict, "undecided");

    const aboveReach = exactBoundaryPlanner.cross({
      from: "station/concourse",
      to: "train/seat-bay",
      interval: { start: 0, end: 1 },
      stepSeconds: 0.5,
      state: {
        portFrame: (occ, portal): IAutoMovieRigidTransform =>
          occ === "station" && portal === "platform-edge"
            ? { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY_ROT }
            : { position: { x: 0.5 + excess, y: 0, z: 0 }, rotation: IDENTITY_ROT },
        controlValue: () => 1.0,
      },
    });
    assert.equal(aboveReach.admitted, false);
    assert.equal(aboveReach.verdict, "refused");
    assert.equal(aboveReach.refusals[0]?.kind, "reach");

    const aboveControl = exactBoundaryPlanner.cross({
      from: "station/concourse",
      to: "train/seat-bay",
      interval: { start: 0, end: 1 },
      stepSeconds: 0.5,
      state: {
        portFrame: (occ, portal): IAutoMovieRigidTransform =>
          occ === "station" && portal === "platform-edge"
            ? { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY_ROT }
            : { position: { x: 0.5, y: 0, z: 0 }, rotation: IDENTITY_ROT },
        controlValue: () => 1.0 + excess,
      },
    });
    assert.equal(aboveControl.admitted, false);
    assert.equal(aboveControl.verdict, "refused");
    assert.equal(aboveControl.refusals[0]?.kind, "control");

    // Valid finite step 0.5 on [0, 1) evaluates interior midpoint 0.5 (not skipped!) and catches a midpoint excursion.
    const sampledTimes: number[] = [];
    const midpointBreach = planner.cross({
      from: "station/concourse",
      to: "train/seat-bay",
      interval: { start: 0, end: 1 },
      stepSeconds: 0.5,
      state: {
        portFrame: (occ, portal, second): IAutoMovieRigidTransform => {
          if (occ === "station" && portal === "platform-edge") {
            sampledTimes.push(second);
            return { position: { x: 4, y: 0, z: 0 }, rotation: IDENTITY_ROT };
          }
          const gap: number = second === 0.5 ? 2.0 : 0.2;
          return { position: { x: 4 + gap, y: 0, z: 0 }, rotation: IDENTITY_ROT };
        },
      },
    });
    assert.deepEqual(sampledTimes, [0, 0.5, 1]);
    assert.equal(midpointBreach.instantsEvaluated, 3);
    assert.equal(midpointBreach.admitted, false);
    assert.equal(midpointBreach.verdict, "refused");
    assert.equal(midpointBreach.refusals[0]?.atSecond, 0.5);
    assert.equal(midpointBreach.refusals[0]?.kind, "reach");

    // Between-sample reach excursion on (0.2, 0.3) with step 0.5: sampling alone never claims continuousCertified,
    // while forwarded Compiler/Kinematics continuousVerdict enforces [1.9, 2.1] (open at 1.8, undecided at 2.0, refused at 2.2).
    const betweenSamples = planner.cross({
      from: "station/concourse",
      to: "train/seat-bay",
      interval: { start: 0, end: 1 },
      stepSeconds: 0.5,
      state: {
        portFrame: (occ, portal, second): IAutoMovieRigidTransform => {
          if (occ === "station" && portal === "platform-edge")
            return { position: { x: 4, y: 0, z: 0 }, rotation: IDENTITY_ROT };
          const gap: number = second > 0.2 && second < 0.3 ? 2.0 : 0.2;
          return { position: { x: 4 + gap, y: 0, z: 0 }, rotation: IDENTITY_ROT };
        },
      },
    });
    assert.equal(betweenSamples.instantsEvaluated, 3);
    assert.equal(betweenSamples.continuousCertified, false);
    assert.equal(betweenSamples.verdict, "undecided");

    const verdictForClosure = (
      _linkId: string,
      span: { readonly start: number; readonly end: number },
    ) => {
      const duration: number = span.end - span.start;
      if (duration < 1.9) return { verdict: "open" as const };
      if (duration <= 2.1) {
        return {
          verdict: "undecided" as const,
          bracket: [1.9, 2.1] as const,
          kind: "control" as const,
          message: "Closure bracket [1.9, 2.1] leaves duration undecided.",
        };
      }
      return {
        verdict: "refused" as const,
        bracket: [1.9, 2.1] as const,
        kind: "reach" as const,
        message: "Duration exceeds closure bracket [1.9, 2.1].",
      };
    };

    const at18 = planner.cross({
      from: "station/concourse",
      to: "train/seat-bay",
      interval: { start: 0, end: 1.8 },
      stepSeconds: 0.9,
      state: { ...countedState, continuousVerdict: verdictForClosure },
    });
    assert.equal(at18.admitted, true);
    assert.equal(at18.verdict, "open");
    assert.equal(at18.continuousCertified, true);
    assert.equal(at18.refusals.length, 0);

    const at20 = planner.cross({
      from: "station/concourse",
      to: "train/seat-bay",
      interval: { start: 0, end: 2.0 },
      stepSeconds: 1.0,
      state: { ...countedState, continuousVerdict: verdictForClosure },
    });
    assert.equal(at20.admitted, false);
    assert.equal(at20.verdict, "undecided");
    assert.equal(at20.continuousCertified, false);
    assert.equal(at20.route, null);
    assert.equal(at20.refusals[0]?.linkId, "boarding-gap");
    assert.equal(at20.refusals[0]?.atSecond, 1.9);

    const at22 = planner.cross({
      from: "station/concourse",
      to: "train/seat-bay",
      interval: { start: 0, end: 2.2 },
      stepSeconds: 1.1,
      state: { ...countedState, continuousVerdict: verdictForClosure },
    });
    assert.equal(at22.admitted, false);
    assert.equal(at22.verdict, "refused");
    assert.equal(at22.continuousCertified, false);
    assert.equal(at22.route, null);
    assert.equal(at22.refusals[0]?.linkId, "boarding-gap");
    assert.equal(at22.refusals[0]?.kind, "reach");
  });

  test("keeps real portFrame callback counts constant across N and 2N disconnected valid links versus raw joinEnvironmentLinks control (#8813)", (): void => {
    function buildFixture(disconnectedCount: number) {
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
        },
      ];
      for (let i: number = 0; i < disconnectedCount; ++i) {
        const occA = `island-a-${i}`;
        const occB = `island-b-${i}`;
        spaces.push(
          {
            occurrenceId: occA,
            graph: makeGraph(occA, "entry", "bridge-a", [100 + i * 10, 0, 0], [102 + i * 10, 0, 0]),
          },
          {
            occurrenceId: occB,
            graph: makeGraph(occB, "bridge-b", "exit", [102.2 + i * 10, 0, 0], [104 + i * 10, 0, 0]),
          },
        );
        links.push({
          id: `island-link-${i}`,
          fromOccurrence: occA,
          fromPortal: "bridge-a",
          toOccurrence: occB,
          toPortal: "bridge-b",
          reach: 0.5,
        });
      }
      return { spaces, links };
    }

    function measure(disconnectedCount: number) {
      const { spaces, links } = buildFixture(disconnectedCount);
      const planner = AutoMovieFilmPresentation.prepareCrossingRoute({
        spaces,
        links,
      });
      let filmCallbacks: number = 0;
      const res = planner.cross({
        from: "station/concourse",
        to: "train/seat-bay",
        interval: { start: 0, end: 1 },
        stepSeconds: 0.5,
        state: {
          portFrame: (occ, portal): IAutoMovieRigidTransform => {
            ++filmCallbacks;
            if (occ === "station" && portal === "platform-edge")
              return { position: { x: 4, y: 0, z: 0 }, rotation: IDENTITY_ROT };
            if (occ === "train" && portal === "car-door")
              return { position: { x: 4.2, y: 0, z: 0 }, rotation: IDENTITY_ROT };
            return { position: { x: 100, y: 0, z: 0 }, rotation: IDENTITY_ROT };
          },
        },
      });
      assert.equal(res.admitted, true);
      assert.equal(res.instantsEvaluated, 3);

      // Unoptimized control: calling raw joinEnvironmentLinks across all 3 instants visits all disconnected links (6 + 6N).
      let rawCallbacks: number = 0;
      for (let k: number = 0; k < 3; ++k) {
        const joined = AutoMovieGeometryEnvironment.joinEnvironmentLinks({
          spaces,
          links,
          state: {
            portFrame: (occ, portal): IAutoMovieRigidTransform => {
              ++rawCallbacks;
              if (occ === "station" && portal === "platform-edge")
                return { position: { x: 4, y: 0, z: 0 }, rotation: IDENTITY_ROT };
              if (occ === "train" && portal === "car-door")
                return { position: { x: 4.2, y: 0, z: 0 }, rotation: IDENTITY_ROT };
              return { position: { x: 100, y: 0, z: 0 }, rotation: IDENTITY_ROT };
            },
          },
        });
        assert.equal(joined.route("station/concourse", "train/seat-bay").reachable, true);
      }
      return { filmCallbacks, rawCallbacks, edgesRead: res.edgesRead };
    }

    const atN = measure(8);
    const at2N = measure(16);
    assert.equal(atN.filmCallbacks, 6);
    assert.equal(at2N.filmCallbacks, 6);
    assert.equal(atN.edgesRead, at2N.edgesRead);
    assert.equal(atN.rawCallbacks, 6 + 6 * 8);
    assert.equal(at2N.rawCallbacks, 6 + 6 * 16);
  });
});

test("keeps one directed crossing through a sided switch and prices only that route", () => {
  const spaces = [
    { occurrenceId: "a", graph: makeGraph("a", "in", "edge", [0, 0, 0], [1, 0, 0]) },
    { occurrenceId: "b", graph: makeGraph("b", "edge", "out", [2, 0, 0], [3, 0, 0]) },
  ];
  const links = ["early", "late", "steady"].map((id) => ({
    id, fromOccurrence: "a", fromPortal: id === "steady" ? "edge" : "in", toOccurrence: "b", toPortal: "edge",
    reach: 4, direction: "from-to" as const, control: { name: id, min: 0.8, max: 1 },
  }));
  const request = { from: "a/in", to: "b/edge", interval: { start: 0, end: 1 },
    stepSeconds: 0.5, breakpoints: [0.5, 0.5] };
  for (const count of [2, 3]) {
    const planner = AutoMovieFilmPresentation.prepareCrossingRoute({ spaces, links: links.slice(0, count) });
    const sides: unknown[] = [];
    const state: prepareCrossingRoute.ITimedState = {
      controlValue(name, second, side) {
        if (name === "early") sides.push([second, side]);
        const early = second < 0.5 || (second === 0.5 && side === "left");
        return Number(name === "steady" || name === (early ? "early" : "late"));
      },
      portFrame(occurrence, portal, second, side) {
        const x = occurrence === "a" ? (portal === "in" ? 0 : 1) : second === 0.5 && side === "left" ? 3.5 : 2;
        return { position: { x, y: 0, z: 0 }, rotation: IDENTITY_ROT };
      },
    };
    const result = planner.cross({ ...request, state });
    assert.deepEqual(sides, [[0, "right"], [0.5, "left"], [0.5, "right"], [1, "left"]]);
    assert.equal(result.instantsEvaluated, 4);
    assert.equal(result.continuousCertified, false);
    if (count === 2) {
      assert.equal(result.admitted, false);
      assert.equal(result.route, null);
      assert.deepEqual(result.refusals.map((r) => r.atSecond), [0.5]);
    } else {
      assert.equal(result.verdict, "undecided");
      // The shortcuts are cheaper individually. Only the 2 m corridor and
      // the persistent crossing (1 m or 2.5 m) survive every instant.
      assert.deepEqual(result.route, { portals: ["a/in", "a/edge", "b/edge"],
        connectors: ["a/a-corridor", "steady"], maxLength: 4.5 });
      const asked: string[] = [];
      const certified = planner.cross({ ...request, state: { ...state,
        continuousVerdict(id) { asked.push(id); return { verdict: "open" }; },
      } });
      assert.deepEqual(asked, ["steady"]);
      assert.equal(certified.continuousCertified, true);
      assert.deepEqual(certified.route, result.route);
      assert.equal(planner.cross({ ...request, from: request.to, to: request.from, state }).admitted, false);
    }
  }
});

test("refuses unaddressable grids before callbacks and keeps overflow-prone interior instants", () => {
  const planner = AutoMovieFilmPresentation.prepareCrossingRoute({
    spaces: [
      { occurrenceId: "a", graph: makeGraph("a", "in", "edge", [0, 0, 0], [1, 0, 0]) },
      { occurrenceId: "b", graph: makeGraph("b", "edge", "out", [2, 0, 0], [3, 0, 0]) },
    ],
    links: [{ id: "cross", fromOccurrence: "a", toOccurrence: "b", fromPortal: "edge", toPortal: "edge",
      reach: 2, control: { name: "open", min: 0, max: 1 } }],
  });
  const seen: number[] = [];
  const request = { from: "a/edge", to: "b/edge",
    state: { controlValue: (_name: string, t: number) => { seen.push(t); return 1; } } };
  const refused = planner.cross({ ...request, interval: { start: 0, end: 1 }, stepSeconds: 2 ** -54 });
  assert.equal(refused.verdict, "refused");
  assert.equal(refused.instantsEvaluated, 0);
  assert.deepEqual(seen, []);
  const large = planner.cross({ ...request, interval: { start: 0, end: 1e308 }, stepSeconds: 2.5e307 });
  assert.equal(large.instantsEvaluated, 5);
  assert.deepEqual(seen, [0, 2.5e307, 5e307, 7.5e307, 1e308]);
});

test("only explicit open certifies a crossing and a failed callback leaves no verdict behind", () => {
  const planner = AutoMovieFilmPresentation.prepareCrossingRoute({
    spaces: [
      { occurrenceId: "a", graph: makeGraph("a", "in", "edge", [0, 0, 0], [1, 0, 0]) },
      { occurrenceId: "b", graph: makeGraph("b", "edge", "out", [2, 0, 0], [3, 0, 0]) },
    ],
    links: [{ id: "bridge", fromOccurrence: "a", toOccurrence: "b",
      fromPortal: "edge", toPortal: "edge", reach: 1, direction: "from-to",
      control: { name: "gate", min: 0, max: 1 } }],
  });
  const cross = (state: prepareCrossingRoute.ITimedState) => planner.cross({
    from: "a/edge", to: "b/edge", interval: { start: 0, end: 1 }, stepSeconds: 0.5,
    state: { controlValue: () => 1, ...state },
  });
  const open = cross({ continuousVerdict: () => ({ verdict: "open" }) });
  assert.ok(open.admitted && open.continuousCertified);
  assert.equal(open.route?.maxLength, 1);
  for (const sampled of [cross({}), cross({ continuousVerdict: () => undefined })]) {
    assert.equal(sampled.verdict, "undecided");
    assert.equal(sampled.continuousCertified, false);
    assert.equal(sampled.admitted, true);
    assert.deepEqual(sampled.route, open.route);
    assert.deepEqual(sampled.refusals, []);
  }
  for (const invalid of [null, {}, { verdict: "OPEN" }]) {
    const malformed = cross({
      continuousVerdict: () => invalid as unknown as prepareCrossingRoute.ILinkContinuousVerdict,
    });
    assert.deepEqual([malformed.verdict, malformed.admitted, malformed.continuousCertified, malformed.route],
      ["undecided", false, false, null]);
    assert.deepEqual(malformed.refusals, [{
      atSecond: 0, linkId: "bridge", kind: "control", measured: null, limit: null,
      message: 'Invalid continuous verdict for link "bridge".',
    }]);
  }
  const missing = cross({
    controlValue: (_name, t) => t === 0.5 ? NaN : 0,
    continuousVerdict: () => assert.fail("a disconnected instant cannot be certified"),
  });
  assert.equal(missing.verdict, "refused");
  assert.equal(missing.continuousCertified, false);
  assert.deepEqual(missing.refusals.map((r) => [r.linkId, r.atSecond, r.kind, r.measured, r.limit]),
    [["bridge", 0.5, "control", null, 1]]);
  const failure = new Error("measurement interrupted");
  assert.throws(() => cross({ continuousVerdict() { throw failure; } }), (error) => error === failure);
  const visits: number[] = [];
  assert.throws(() => cross({ controlValue(_name, time) {
    visits.push(time);
    if (time === 0.5) throw failure;
    return 1;
  } }), (error) => error === failure);
  assert.deepEqual(visits, [0, 0.5]);
  assert.deepEqual(cross({ continuousVerdict: () => ({ verdict: "open" }) }), open);
});

test("keeps literal portal pairs separate before requesting continuous opening proofs", () => {
  const spaces = [
    ["start", "door"], ["ship/deck", "door"], ["ship", "deck/door"], ["end", "door"],
  ].map(([occurrence, portal]) => ({
    occurrenceId: occurrence!,
    graph: { ...makeGraph(occurrence!, portal!, "unused", [0, 0, 0], [1, 0, 0]), links: [] },
  }));
  for (const connected of [false, true, false]) {
    const calls: string[] = [];
    const planner = AutoMovieFilmPresentation.prepareCrossingRoute({
      spaces,
      links: [
        { id: "board", fromOccurrence: "start", fromPortal: "door",
          toOccurrence: "ship/deck", toPortal: "door", direction: "from-to", reach: 1 },
        { id: "leave", fromOccurrence: connected ? "ship/deck" : "ship",
          fromPortal: connected ? "door" : "deck/door", toOccurrence: "end",
          toPortal: "door", direction: "from-to", reach: 1 },
      ],
    });
    const answer = planner.cross({
      from: "start/door", to: "end/door", interval: { start: 0, end: 1 }, stepSeconds: 0.5,
      state: { continuousVerdict(id) {
        calls.push(id);
        return { verdict: "open" };
      } },
    });
    assert.equal(answer.admitted, connected);
    assert.equal(answer.continuousCertified, connected);
    assert.deepEqual(calls, connected ? ["board", "leave"] : []);
    if (connected) assert.deepEqual(answer.route?.connectors, ["board", "leave"]);
    else assert.equal(answer.route, null);
  }
});

test("ambiguous static endpoints refuse before state and preserve earlier preparations", () => {
  const deck = { occurrenceId: "ship/deck", graph: makeGraph("deck", "in", "door", [0, 0, 0], [1, 0, 0]) };
  const ship = { occurrenceId: "ship", graph: makeGraph("ship", "deck/in", "deck/door", [0, 0, 0], [3, 0, 0]) };
  const raw = "ship/deck/door";
  const entry = "ship/deck/in";
  const start = { occurrenceId: "ship/deck", graph: makeGraph("deck", "approach", "door", [0, 0, 0], [1, 0, 0]) };
  const from = "ship/deck/approach";
  const prepare = (spaces: typeof deck[]) => AutoMovieFilmPresentation.prepareCrossingRoute({ spaces, links: [] });
  const original = prepare([start]);
  const merged = { ...start, graph: { ...start.graph, portals: [...start.graph.portals, deck.graph.portals[0]!] } };
  const current = prepare([merged, ship]);
  const reverse = prepare([ship, merged]);
  const timing = { interval: { start: 0, end: 1 }, stepSeconds: 0.5 };
  const resolved = current.portalId("ship/deck", "door");
  const other = current.portalId("ship", "deck/door");
  assert.ok(resolved && other && resolved !== other);
  assert.ok(!resolved.includes("/") && !other.includes("/"));
  assert.equal(reverse.portalId("ship/deck", "door"), resolved);
  assert.equal(reverse.portalId("ship", "deck/door"), other);
  assert.equal(current.portalId("ship", "missing"), undefined);
  assert.equal(current.portalId("ship/deck", "approach"), from);
  let stateReads = 0;
  let getterReads = 0;
  let callbacks = 0;
  const state: prepareCrossingRoute.ITimedState = {
    get riding() {
      ++getterReads;
      return { tableAt() { ++callbacks; return null; }, restPortFrame() { ++callbacks; return undefined; } };
    },
    get portFrame() { ++getterReads; return () => { ++callbacks; return undefined; }; },
    get controlValue() { ++getterReads; return () => { ++callbacks; return 1; }; },
    get continuousVerdict() { ++getterReads; return () => { ++callbacks; return { verdict: "open" as const }; }; },
  };
  const reject = (source: string, to: string, stepSeconds = 0.5) => current.cross({
    ...timing, from: source, to, stepSeconds,
    get state() { ++stateReads; return state; },
  });
  assert.deepEqual(reject(raw, entry, 0).refusals, [{
    atSecond: 0, linkId: "", kind: "control", measured: 1, limit: 0,
    message: "Crossing requires a finite nonempty half-open interval [start, end), finite breakpoints, and a positive finite step.",
  }]);
  for (const [source, to, name] of [
    [from, raw, raw], [raw, from, raw], [raw, raw, raw], ["unknown", raw, raw],
    [raw, "unknown", raw], [entry, raw, entry], [raw, entry, raw],
  ] as const) {
    assert.deepEqual(reject(source, to), {
      admitted: false, continuousCertified: false, verdict: "refused", route: null,
      instantsEvaluated: 0, edgesRead: 0,
      refusals: [{ atSecond: 0, linkId: "", kind: "missing-port", measured: null, limit: null,
        message: `Ambiguous portal "${name}". Resolve the occurrence and portal with portalId.` }],
    });
  }
  assert.deepEqual([stateReads, getterReads, callbacks], [0, 0, 0]);
  for (const handle of [original, current, reverse, prepare([start]), original]) {
    const to: string = handle === current || handle === reverse ? resolved : raw;
    assert.equal(handle.portalId("ship/deck", "door"), to);
    const answer = handle.cross({ ...timing, from, to, state: {} });
    assert.equal(answer.admitted, true);
    assert.equal(answer.edgesRead, 1);
    assert.deepEqual(answer.route, { portals: [from, to], connectors: ["ship/deck/deck-corridor"], maxLength: 2 });
  }
});

describe("joined route length and topology", () => {
  function crossing(
    length: number,
    connected: boolean,
    shortcut: "none" | "static" | "switch" | "closed" = "none",
    cut = 1,
  ) {
    // A path doubles back in space. Both individual distances fit binary64.
    const outward = makeGraph("walk", "a", "b", [0, 0, 0], [length, 0, 0]);
    const inward = makeGraph("walk", "b", "c", [length, 0, 0], [0, 0, 0]);
    const direct = makeGraph("walk", "a", "c", [0, 0, 0], [0, 0, 0]);
    const graph = {
      portals: [...outward.portals, inward.portals[1]!],
      links: [
        { ...outward.links[0]!, connectorId: "out", length },
        ...(connected ? [{ ...inward.links[0]!, connectorId: "back", length }] : []),
        ...(shortcut === "static" ? [{ ...direct.links[0]!, connectorId: "direct" }] : []),
      ],
    };
    return AutoMovieFilmPresentation.prepareCrossingRoute({
      spaces: [{ occurrenceId: "yard", graph }],
      links: (shortcut === "switch" ? ["early", "late"] : shortcut === "closed" ? ["blocked"] : []).map((id) => ({
        id, fromOccurrence: "yard", toOccurrence: "yard", fromPortal: "a", toPortal: "c",
        control: { name: id, min: 1, max: 1 },
      })),
    }).cross({
      from: "yard/a", to: "yard/c", interval: { start: 0, end: 1 }, stepSeconds: 1,
      breakpoints: cut === 1 ? [] : [cut, cut],
      state: {
        controlValue(name, second, side) {
          const early = second < cut || (cut < 1 && second === cut && side === "left");
          return Number(name === (early ? "early" : "late"));
        },
        get continuousVerdict(): never { return assert.fail("no continuous proof for an unavailable or static route"); },
      },
    });
  }

  test("finite connected legs keep their sum", () => {
    const result = crossing(Number.MAX_VALUE / 2, true);
    assert.equal(result.admitted, true);
    assert.deepEqual(result.route, {
      portals: ["yard/a", "yard/b", "yard/c"], connectors: ["yard/out", "yard/back"], maxLength: Number.MAX_VALUE,
    });
    assert.deepEqual(result.refusals, []);
  });

  test("a disconnected endpoint has a missing path at each limit", () => {
    const result = crossing(Number.MAX_VALUE * 0.75, false);
    assert.equal(result.admitted, false);
    assert.equal(result.route, null);
    assert.deepEqual(result.refusals, [0, 1].map((atSecond) => ({
      atSecond, linkId: "", kind: "missing-port", measured: null, limit: null,
      message: `No path connects "yard/a" to "yard/c" at ${atSecond} s.`,
    })));
  });

  test("a finite alternative survives an overflowing detour", () => {
    const result = crossing(Number.MAX_VALUE * 0.75, true, "static");
    assert.equal(result.admitted, true);
    assert.deepEqual(result.route, { portals: ["yard/a", "yard/c"], connectors: ["yard/direct"], maxLength: 1 });
    assert.deepEqual(result.refusals, []);
  });

  function lengthFinding(atSecond: number, from = "yard/a", to = "yard/c") {
    return {
      atSecond, linkId: "", kind: "length", measured: null, limit: Number.MAX_VALUE,
      message: `Travel from ${from} to ${to} exceeds the representable length.`,
    };
  }

  function requireLengthFinding(result: prepareCrossingRoute.ICrossResult) {
    assert.equal(result.verdict, "refused");
    assert.equal(result.admitted, false);
    assert.equal(result.continuousCertified, false);
    assert.equal(result.route, null);
    assert.ok(result.refusals.length > 0);
    for (const row of result.refusals)
      assert.deepEqual([row.kind, row.measured, row.limit], ["length", null, Number.MAX_VALUE]);
  }

  test("overflow of two connected legs cannot diagnose a missing port", () => {
    const result = crossing(Number.MAX_VALUE * 0.75, true);
    requireLengthFinding(result);
    assert.deepEqual(result.refusals, [lengthFinding(0), lengthFinding(1)]);
  });

  test("a closed shortcut retains its refusal before each route length finding", () => {
    const result = crossing(Number.MAX_VALUE * 0.75, true, "closed");
    assert.equal(result.admitted, false);
    assert.equal(result.route, null);
    assert.equal(result.continuousCertified, false);
    assert.deepEqual(result.refusals, [0, 1].flatMap((atSecond) => [{
      atSecond, linkId: "blocked", kind: "control", measured: 0, limit: 1,
      message: 'Link "blocked" control "blocked" value 0 lies outside [1, 1]',
    }, lengthFinding(atSecond)]));
  });

  test("only the persistent path overflows when finite shortcuts alternate", () => {
    const finite = crossing(2, true, "switch");
    assert.deepEqual(finite.route?.connectors, ["yard/out", "yard/back"]);
    assert.equal(finite.route?.maxLength, 4);
    const result = crossing(0.75 * Number.MAX_VALUE, true, "switch");
    requireLengthFinding(result);
    assert.deepEqual(result.refusals, [lengthFinding(1)]);
  });

  test("the persistent length failure belongs to the switching cut without stale controls", () => {
    const result = crossing(0.75 * Number.MAX_VALUE, true, "switch", 0.375);
    requireLengthFinding(result);
    assert.equal(result.instantsEvaluated, 4);
    assert.deepEqual(result.refusals, [lengthFinding(0.375)]);
  });

  test("the sum of individually finite moving legs overflows only at the middle instant", () => {
    const handle = AutoMovieFilmPresentation.prepareCrossingRoute({
      spaces: [], links: ["ab", "bc"].map((id) => ({
        id, fromOccurrence: id[0]!, toOccurrence: id[1]!, fromPortal: "door", toPortal: "door",
      })),
    });
    const read = (peak: number) => handle.cross({
      from: "a/door", to: "c/door", interval: { start: 0, end: 1 }, stepSeconds: 0.5,
      state: {
        portFrame(owner, _, second) {
          const x = owner === "b" ? second === 0.5 ? peak : 1 : 0;
          return { position: { x, y: 0, z: 0 }, rotation: IDENTITY_ROT };
        },
      },
    });
    const finite = read(2);
    assert.equal(finite.route?.maxLength, 4);
    const overflow = read(0.75 * Number.MAX_VALUE);
    requireLengthFinding(overflow);
    assert.deepEqual(overflow.refusals.map((row) => row.atSecond), [0.5]);
    assert.deepEqual(overflow.refusals, [lengthFinding(0.5, "a/door", "c/door")]);
    assert.deepEqual(read(2), finite);
  });

  test.each(["left", "right"] as const)("a moving sum fails only on the %s side of an off-grid cut before proof", (limit) => {
    const handle = AutoMovieFilmPresentation.prepareCrossingRoute({
      spaces: [], links: ["ab", "bc"].map((id) => ({
        id, fromOccurrence: id[0]!, toOccurrence: id[1]!, fromPortal: "door", toPortal: "door",
      })),
    });
    const cut = 2.375;
    const reads: unknown[] = [];
    const proofs: string[] = [];
    let getters = 0;
    const read = (peak: number) => handle.cross({
      from: "a/door", to: "c/door", interval: { start: 2, end: 3 },
      stepSeconds: 0.5, breakpoints: [cut, cut],
      state: {
        portFrame(owner, _, second, side) {
          if (owner === "b") reads.push([second, side]);
          const x = owner !== "b" ? 0 : second === cut && side === limit ? peak : 1;
          return { position: { x, y: 0, z: 0 }, rotation: IDENTITY_ROT };
        },
        get continuousVerdict() {
          ++getters;
          return (id: string) => { proofs.push(id); return { verdict: "open" as const }; };
        },
      },
    });
    const overflow = read(0.75 * Number.MAX_VALUE);
    requireLengthFinding(overflow);
    assert.deepEqual(overflow.refusals, [lengthFinding(cut, "a/door", "c/door")]);
    assert.deepEqual(reads, [[2, "right"], [cut, "left"], [cut, "right"], [2.5, undefined], [3, "left"]]);
    assert.equal(getters, 0);
    assert.deepEqual(proofs, []);
    const recovered = read(2);
    assert.equal(recovered.continuousCertified, true);
    assert.equal(recovered.route?.maxLength, 4);
    assert.deepEqual(recovered.refusals, []);
    assert.equal(getters, 1);
    assert.deepEqual(proofs, ["ab", "bc"]);
  });
});

test("a declared moving port keeps its id when its zero-length route closes and reopens", () => {
  const handle = AutoMovieFilmPresentation.prepareCrossingRoute({
    spaces: [], links: [{ id: "lift", fromOccurrence: "cab", fromPortal: "out",
      toOccurrence: "hall", toPortal: "in", control: { name: "gate", min: 1, max: 1 } }],
  });
  for (const open of [true, false, true]) {
    const id = handle.portalId("cab", "out");
    assert.equal(id, "cab/out");
    let frames = 0;
    const answer = handle.cross({
      from: id, to: id, interval: { start: 0, end: 1 }, stepSeconds: 1,
      state: {
        portFrame() { ++frames; return { position: { x: 0, y: 0, z: 0 }, rotation: IDENTITY_ROT }; },
        controlValue: () => Number(open),
        continuousVerdict: () => assert.fail("no link is traversed"),
      },
    });
    assert.equal(frames, 4);
    assert.equal(answer.admitted, open);
    assert.equal(answer.edgesRead, 0);
    assert.deepEqual(answer.route, open ? { portals: [id], connectors: [], maxLength: 0 } : null);
    assert.deepEqual(answer.refusals.map((row) => [row.atSecond, row.linkId, row.kind]),
      open ? [] : [[0, "lift", "control"], [1, "lift", "control"]]);
  }
});

test("sided moving frames follow declaration order while the crossing keeps traversal order", () => {
  const link = (id: string, fromOccurrence: string, toOccurrence: string) => ({
    id, fromOccurrence, toOccurrence, fromPortal: "door", toPortal: "door", direction: "from-to" as const,
    control: { name: "gate", min: 1, max: 1 },
  });
  const board = link("board", "start", "ship/deck");
  const leave = link("leave", "ship/deck", "end");
  const idle = { ...link("idle", "ship", "other"), fromPortal: "deck/door" };
  for (const reversed of [false, true]) {
    const handle = AutoMovieFilmPresentation.prepareCrossingRoute({
      spaces: [], links: reversed ? [leave, idle, board] : [board, idle, leave],
    });
    const instants: unknown[] = [];
    const pairs: string[][] = [];
    const posed: string[] = [];
    const gates: string[] = [];
    const proofs: string[] = [];
    const state: prepareCrossingRoute.ITimedState = {
      riding: {
        tableAt(second, side) {
          instants.push([second, side]);
          return {
            worlds: new Map(), deltas: null, placementDeltas: {},
            deltaForPath: () => undefined, deltaForPlacement: () => undefined,
            transformFrame: (_, frame) => frame, transformPoint: (_, point) => point, sampleGround: () => null,
            portFrame(owner, rest) { posed.push(owner); return rest; },
          };
        },
        restPortFrame(owner, portal) {
          pairs.push([owner, portal]);
          return { position: { x: owner === "start" ? 0 : owner === "end" ? 3 : 1, y: 0, z: 0 }, rotation: IDENTITY_ROT };
        },
      },
      portFrame: () => assert.fail("a posed rest frame needs no fallback"),
      controlValue(name) { gates.push(name); return 1; },
      continuousVerdict(id) { assert.equal(this, state); proofs.push(id); return { verdict: "open" }; },
    };
    const result = handle.cross({ from: "start/door", to: "end/door", state,
      interval: { start: 0, end: 1 }, stepSeconds: 0.5, breakpoints: [0.5, 0.5] });
    assert.deepEqual(instants, [[0, "right"], [0.5, "left"], [0.5, "right"], [1, "left"]]);
    const order = reversed ? ["ship/deck", "end", "start"] : ["start", "ship/deck", "end"];
    const owners = Array.from({ length: 4 }, () => order).flat();
    assert.deepEqual(pairs, owners.map((owner) => [owner, "door"]));
    assert.deepEqual(posed, owners);
    assert.deepEqual(gates, Array(4).fill("gate"));
    assert.deepEqual(proofs, reversed ? ["leave", "board"] : ["board", "leave"]);
    assert.deepEqual(result, {
      admitted: true, verdict: "open", continuousCertified: true, instantsEvaluated: 4, edgesRead: 2,
      refusals: [], route: { portals: ["start/door", handle.portalId("ship/deck", "door"), "end/door"],
        connectors: ["board", "leave"], maxLength: 3 },
    });
  }
});

test("prices anti-correlated moving legs at common instants in both seek orders", () => {
  const spaces = ["a", "b", "c"].map((id) => ({
    occurrenceId: id, graph: makeGraph(id, "in", "out", [0, 0, 0], [1, 0, 0]),
  }));
  const planner = AutoMovieFilmPresentation.prepareCrossingRoute({
    spaces,
    links: ["ab", "bc"].map((id) => ({
      id, fromOccurrence: id[0]!, toOccurrence: id[1]!, fromPortal: "out", toPortal: "in",
      direction: "from-to" as const, reach: 6,
    })),
  });
  function run(reverse: boolean, coincident: boolean) {
    const first = [1, 5, 2];
    const second = coincident ? [1, 6, 2] : [6, 1, 3];
    const result = planner.cross({
      from: "a/out", to: "c/in", interval: { start: 0, end: 1 }, stepSeconds: 0.5,
      state: {
        portFrame(occurrence, portal, time) {
          const i = 2 * (reverse ? 1 - time : time);
          const x = occurrence === "a" ? -first[i]! : occurrence === "c" ? 1 + second[i]!
            : portal === "in" ? 0 : 1;
          return { position: { x, y: 0, z: 0 }, rotation: IDENTITY_ROT };
        },
      },
    });
    assert.equal(result.instantsEvaluated, 3);
    assert.equal(result.continuousCertified, false);
    assert.deepEqual(result.route?.connectors, ["ab", "b/b-corridor", "bc"]);
    return result.route?.maxLength;
  }
  // With the 2 m internal corridor the totals are 9, 8, 7. Summing
  // independent peaks gives 13, attained only by the aligned edit.
  assert.equal(run(false, false), 9);
  assert.equal(run(true, false), 9);
  assert.equal(run(false, true), 13);
  assert.equal(run(false, false), 9);
});

test("one moving bridge retains its interior peak through later smaller changes", () => {
  const planner = AutoMovieFilmPresentation.prepareCrossingRoute({
    spaces: [
      { occurrenceId: "a", graph: makeGraph("a", "in", "edge", [-1, 0, 0], [0, 0, 0]) },
      { occurrenceId: "b", graph: makeGraph("b", "edge", "out", [1, 0, 0], [2, 0, 0]) },
    ],
    links: [{ id: "bridge", fromOccurrence: "a", fromPortal: "edge", toOccurrence: "b",
      toPortal: "edge", reach: 4 }],
  });
  for (const count of [8, 16]) {
    for (const reverse of [false, true]) {
      let calls = 0;
      const result = planner.cross({
        from: reverse ? "b/edge" : "a/edge", to: reverse ? "a/edge" : "b/edge",
        interval: { start: 0, end: 1 }, stepSeconds: 1 / count,
        state: { portFrame(occurrence, _portal, t) {
          ++calls;
          const x = occurrence === "a" ? 0 : 4 - 4 * Math.abs(t - 0.5);
          return { position: { x, y: 0, z: 0 }, rotation: IDENTITY_ROT };
        } },
      });
      assert.deepEqual(result.route?.connectors, ["bridge"]);
      assert.equal(result.route?.maxLength, 4);
      assert.equal(result.instantsEvaluated, count + 1);
      assert.equal(calls, 2 * (count + 1));
      assert.equal(result.continuousCertified, false);
    }
  }
});
