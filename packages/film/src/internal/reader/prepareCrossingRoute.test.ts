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
