import assert from "node:assert/strict";
import type {
  IAutoMovieEnvironmentRouteGraph,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import { describe, test } from "vitest";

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
});
