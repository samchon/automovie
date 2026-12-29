import type { IAutoMovieEnvironmentRouteGraph } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { digestTestContent } from "../test/model/digestTestContent";
import type { IEnvironmentSpaceGraph } from "./IEnvironmentSpaceGraph";
import type { IInterSpaceLinkSpec } from "./IInterSpaceLinkSpec";
import { environmentFrame } from "./environmentFrame";
import { environmentLayout } from "./environmentLayout";
import { joinEnvironmentLinks } from "./joinEnvironmentLinks";
import { routeJoinedSpaces } from "./routeJoinedSpaces";

function makeLinearSpace(
  occurrenceId: string,
  portalA: string,
  portalB: string,
  length: number,
  xOffset: number,
): IEnvironmentSpaceGraph {
  const aFrame = environmentFrame({ x: xOffset, y: 0, z: 0 });
  const bFrame = environmentFrame({ x: xOffset + length, y: 0, z: 0 });
  const graph: IAutoMovieEnvironmentRouteGraph = {
    portals: [
      { id: portalA, spaceId: "main", kind: "opening", frame: aFrame, width: 1.2, height: 2.2 },
      { id: portalB, spaceId: "main", kind: "opening", frame: bFrame, width: 1.2, height: 2.2 },
    ],
    links: [
      {
        connectorId: "aisle",
        from: portalA,
        to: portalB,
        length,
        fixtureId: null,
        sections: [
          {
            kind: "level",
            points: [aFrame.position, bFrame.position],
            spaceId: "main",
            surfaceId: null,
            width: 1.2,
            height: 2.2,
            availableStart: null,
          },
        ],
      },
      {
        connectorId: "aisle",
        from: portalB,
        to: portalA,
        length,
        fixtureId: null,
        sections: [
          {
            kind: "level",
            points: [bFrame.position, aFrame.position],
            spaceId: "main",
            surfaceId: null,
            width: 1.2,
            height: 2.2,
            availableStart: null,
          },
        ],
      },
    ],
  };
  return { occurrenceId, graph };
}

describe("environmentLinks", () => {
  it("routes between two used spaces only at the stop", () => {
    const car = makeLinearSpace("train-car", "seat", "door", 4, 0);
    const stationA = makeLinearSpace("station-A", "edge", "concourse", 6, 4);
    // Counterexample: second occurrence of the exact same station template must never share a link.
    const stationB = makeLinearSpace("station-B", "edge", "concourse", 6, 50);

    const boardingLink: IInterSpaceLinkSpec = {
      id: "car-to-platform",
      fromOccurrence: "train-car",
      fromPortal: "door",
      toOccurrence: "station-A",
      toPortal: "edge",
      reach: 0.15,
      control: { name: "door-open", min: 0.8, max: 1.0 },
      direction: "both",
    };

    const body = { width: 0.8, height: 1.9, maxStepHeight: 0.25, maxGap: 0.2 };

    // 1. At the stop (distance = 0 <= 0.15 m, door-open = 0.8 exact limit): route exists.
    const atStop = joinEnvironmentLinks({
      spaces: [car, stationA, stationB],
      links: [boardingLink],
      body,
      state: {
        portFrame: (occ, port) => {
          if (occ === "train-car" && port === "door") return environmentFrame({ x: 4, y: 0, z: 0 });
          if (occ === "station-A" && port === "edge") return environmentFrame({ x: 4, y: 0, z: 0 });
          return undefined;
        },
        controlValue: (name) => (name === "door-open" ? 0.8 : undefined),
      },
    });
    const routeAtStop = routeJoinedSpaces({
      joined: atStop,
      from: "train-car/seat",
      to: "station-A/concourse",
    });
    assert.equal(routeAtStop.reachable, true);
    assert.deepEqual(routeAtStop.connectors, [
      "train-car/aisle",
      "car-to-platform",
      "station-A/aisle",
    ]);
    assert.ok(Math.abs(routeAtStop.length - 10) < 1e-12);

    // Second station occurrence is NOT reachable through station-A's link.
    const routeToStationB = routeJoinedSpaces({
      joined: atStop,
      from: "train-car/seat",
      to: "station-B/concourse",
    });
    assert.equal(routeToStationB.reachable, false);

    // Exact reach equality (0.15 m === reach 0.15 m) still holds.
    const atExactReach = joinEnvironmentLinks({
      spaces: [car, stationA],
      links: [boardingLink],
      body,
      state: {
        portFrame: (occ, port) => {
          if (occ === "train-car" && port === "door") return environmentFrame({ x: 3.85, y: 0, z: 0 });
          if (occ === "station-A" && port === "edge") return environmentFrame({ x: 4.0, y: 0, z: 0 });
          return undefined;
        },
        controlValue: () => 1.0,
      },
    });
    assert.equal(
      routeJoinedSpaces({
        joined: atExactReach,
        from: "train-car/seat",
        to: "station-A/concourse",
      }).reachable,
      true,
    );

    // 2. 5 m before the stop: route does not exist and refusal names the link and 5 m distance.
    const beforeStop = joinEnvironmentLinks({
      spaces: [car, stationA],
      links: [boardingLink],
      body,
      state: {
        portFrame: (occ, port) => {
          if (occ === "train-car" && port === "door") return environmentFrame({ x: -1, y: 0, z: 0 });
          if (occ === "station-A" && port === "edge") return environmentFrame({ x: 4, y: 0, z: 0 });
          return undefined;
        },
        controlValue: () => 1.0,
      },
    });
    const routeBeforeStop = routeJoinedSpaces({
      joined: beforeStop,
      from: "train-car/seat",
      to: "station-A/concourse",
    });
    assert.equal(routeBeforeStop.reachable, false);
    assert.equal(beforeStop.refusals.length, 1);
    assert.equal(beforeStop.refusals[0]!.linkId, "car-to-platform");
    assert.equal(beforeStop.refusals[0]!.kind, "reach");
    assert.ok(Math.abs(beforeStop.refusals[0]!.measured! - 5) < 1e-12);

    // 3. One-way link allows forward traversal and refuses reverse naming the link.
    const oneWay = joinEnvironmentLinks({
      spaces: [car, stationA],
      links: [{ ...boardingLink, id: "exit-only", direction: "from-to" }],
      body,
      state: {
        portFrame: () => environmentFrame({ x: 4, y: 0, z: 0 }),
        controlValue: () => 1.0,
      },
    });
    assert.equal(
      routeJoinedSpaces({ joined: oneWay, from: "train-car/seat", to: "station-A/concourse" }).reachable,
      true,
    );
    const reverseOneWay = routeJoinedSpaces({
      joined: oneWay,
      from: "station-A/concourse",
      to: "train-car/seat",
    });
    assert.equal(reverseOneWay.reachable, false);
    assert.ok(oneWay.refusals.some((r) => r.kind === "one-way" && r.linkId === "exit-only"));

    // 4. Sill, width and gap violations are each reported with their exact measured value.
    const highSill = joinEnvironmentLinks({
      spaces: [car, stationA],
      links: [{ ...boardingLink, id: "steep-sill", reach: 1.0 }],
      body,
      state: {
        portFrame: (occ, port) =>
          occ === "train-car" && port === "door"
            ? environmentFrame({ x: 4, y: 0.4, z: 0 })
            : environmentFrame({ x: 4, y: 0, z: 0 }),
        controlValue: () => 1.0,
      },
    });
    assert.ok(highSill.refusals.some((r) => r.kind === "sill" && Math.abs(r.measured! - 0.4) < 1e-12));

    const narrowLink = joinEnvironmentLinks({
      spaces: [car, stationA],
      links: [{ ...boardingLink, id: "narrow-gate", width: 0.5 }],
      body,
      state: {
        portFrame: () => environmentFrame({ x: 4, y: 0, z: 0 }),
        controlValue: () => 1.0,
      },
    });
    assert.ok(narrowLink.refusals.some((r) => r.kind === "width" && Math.abs(r.measured! - 0.5) < 1e-12));

    const wideGap = joinEnvironmentLinks({
      spaces: [car, stationA],
      links: [{ ...boardingLink, id: "wide-gap", reach: 1.0 }],
      body,
      state: {
        portFrame: (occ, port) =>
          occ === "train-car" && port === "door"
            ? environmentFrame({ x: 3.65, y: 0, z: 0 })
            : environmentFrame({ x: 4.0, y: 0, z: 0 }),
        controlValue: () => 1.0,
      },
    });
    assert.ok(wideGap.refusals.some((r) => r.kind === "gap" && Math.abs(r.measured! - 0.35) < 1e-12));

    // 5. Work bound: edges read for one route stay constant when distant links double from N=16 to 2N=32.
    const counts: number[] = [];
    for (const distantCount of [16, 32]) {
      const distantSpaces: IEnvironmentSpaceGraph[] = [car, stationA];
      const distantLinks: IInterSpaceLinkSpec[] = [boardingLink];
      for (let i = 0; i < distantCount; ++i) {
        const aId = `dist-a-${i}`;
        const bId = `dist-b-${i}`;
        distantSpaces.push(
          makeLinearSpace(aId, "p0", "p1", 2, 100 + i * 20),
          makeLinearSpace(bId, "p0", "p1", 2, 102 + i * 20),
        );
        distantLinks.push({
          id: `distant-link-${i}`,
          fromOccurrence: aId,
          fromPortal: "p1",
          toOccurrence: bId,
          toPortal: "p0",
          reach: 0.5,
        });
      }
      const joined = joinEnvironmentLinks({
        spaces: distantSpaces,
        links: distantLinks,
        body,
        state: {
          portFrame: (occ, port) => {
            if (occ === "train-car" && port === "door") return environmentFrame({ x: 4, y: 0, z: 0 });
            if (occ === "station-A" && port === "edge") return environmentFrame({ x: 4, y: 0, z: 0 });
            return undefined;
          },
          controlValue: () => 1.0,
        },
      });
      const routed = routeJoinedSpaces({
        joined,
        from: "train-car/seat",
        to: "station-A/concourse",
      });
      assert.equal(routed.reachable, true);
      counts.push(routed.edgesRead);
      // Negative control: scanning all links in the joined graph grows linearly with distantCount.
      assert.ok(joined.graph.links.length > routed.edgesRead);
    }
    assert.equal(counts[0], counts[1]);

    // 6. Real environmentLayout production path: IAutoMovieEnvironmentDeclaration.links joins
    //    declared anchors into state.links/state.portals and retains state.spaceLinks.
    const layoutState = environmentLayout(
      {
        scope: [],
        models: { next: new Map() },
        source: {
          type: "environment",
          id: "station",
          entries: [
            {
              type: "place",
              id: "car",
              place: { offset: { x: 2, y: 0, z: 0 } },
              content: {
                type: "enclosed",
                extrude: { outline: { type: "rectangle", x: -2, z: 0, width: 2, depth: 2 }, height: 2.4 },
              },
            },
            {
              type: "place",
              id: "platform",
              place: { offset: { x: 2.1, y: 0, z: 0 } },
              content: {
                type: "enclosed",
                extrude: { outline: { type: "rectangle", x: 0, z: 0, width: 4, depth: 2 }, height: 3 },
              },
            },
          ],
          links: [
            { id: "board", from: ["car"], to: ["platform"], reach: 0.15, direction: "both" },
            { id: "too-far", from: ["car"], to: ["platform"], reach: 0.05, direction: "both" },
          ],
        },
      },
      digestTestContent,
      (f) => assert.fail(f),
    );
    assert.equal(layoutState.spaceLinks?.length, 2);
    assert.ok(layoutState.links.some((l) => l.connectorId === "board"));
    assert.equal(layoutState.links.some((l) => l.connectorId === "too-far"), false);

    // 7. No-portal-width reconciliation: when neither portal nor link states a width,
    //    admission and publication use the exact same 1 m clearance (never admitted as
    //    unbounded while published at 1 m).
    const noWidthSpecs: IInterSpaceLinkSpec[] = [
      {
        id: "open-bridge",
        fromOccurrence: "car",
        fromPortal: "door",
        toOccurrence: "platform",
        toPortal: "edge",
        reach: 0.2,
      },
    ];
    const noWidthFrames = new Map([
      ["car/door", environmentFrame({ x: 0, y: 0, z: 0 })],
      ["platform/edge", environmentFrame({ x: 0.1, y: 0, z: 0 })],
    ]);
    const noWidthState = {
      portFrame: (occ: string, port: string) => noWidthFrames.get(`${occ}/${port}`),
    };
    const refusedWide = joinEnvironmentLinks({
      spaces: [],
      links: noWidthSpecs,
      state: noWidthState,
      body: { width: 1.5, height: 1.8 },
    });
    assert.equal(refusedWide.graph.links.length, 0);
    assert.equal(refusedWide.refusals.length, 1);
    assert.equal(refusedWide.refusals[0]!.kind, "width");
    assert.equal(refusedWide.refusals[0]!.measured, 1);
    assert.equal(refusedWide.refusals[0]!.limit, 1.5);

    const admittedNarrow = joinEnvironmentLinks({
      spaces: [],
      links: noWidthSpecs,
      state: noWidthState,
      body: { width: 0.8, height: 1.8 },
    });
    assert.equal(admittedNarrow.refusals.length, 0);
    assert.equal(admittedNarrow.graph.links.length, 2);
    assert.equal(admittedNarrow.graph.links[0]!.sections[0]!.width, 1);
    assert.equal(admittedNarrow.graph.portals.every((p) => p.width === 1), true);
  });
});
