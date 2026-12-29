import type {
  IAutoMovieEnvironmentRouteGraph,
  IAutoMovieRigidTransform,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, it } from "vitest";

import { AutoMovieGeometryEnvironment } from "../../environment/AutoMovieGeometryEnvironment";
import { popBinaryMinHeap } from "../priority-queue/popBinaryMinHeap";
import { pushBinaryMinHeap } from "../priority-queue/pushBinaryMinHeap";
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
  it("requires a directed crossing between separate spaces", () => {
    const make = (reach: number) => environmentLayout({
      scope: [], models: { next: new Map() }, source: {
        type: "environment", id: "station",
        entries: ["zero", "other"].flatMap((prefix, i) =>
          ["car", "platform"].map((side, j) => ({
            type: "place" as const, id: prefix + side, place: { offset: { x: j / 10, y: 0, z: 10 * i } },
            content: { type: "enclosed" as const, extrude: {
              outline: { type: "rectangle" as const, x: j ? 0 : -2, z: 0, width: 2, depth: 2 }, height: 2.4,
            } },
          }))),
        links: ["zero", "other"].map((prefix) => ({
          id: prefix, from: [prefix + "car"], to: [prefix + "platform"], width: 1, height: 2,
          reach: prefix === "zero" ? reach : 0.15, direction: "forward",
        })),
      },
    }, digestTestContent, (fault) => assert.fail(fault));
    for (const reach of [0.15, 0.05, 0.15]) {
      const state = make(reach);
      const graph = { portals: state.portals, links: state.links };
      const body = { shapes: [], contacts: [{ x: 0, z: 0 }], turning: { radius: 0, courses: [0] },
        slope: 0, step: 0, gap: 0.15 };
      for (const prefix of ["zero", "other"]) {
        const from = "station/" + prefix + "car";
        const to = "station/" + prefix + "platform";
        const forward = AutoMovieGeometryEnvironment.planLinkRoute({ graph, from, to, body });
        assert.equal(forward.success, prefix === "other" || reach >= 0.1);
        if (forward.success) {
          assert.equal(forward.value.length, 0.1);
          assert.deepEqual(forward.value.pieces.map((p) => p.connectorId), [prefix]);
        }
        const reverse = AutoMovieGeometryEnvironment.planLinkRoute({ graph, from: to, to: from, body });
        assert.equal(reverse.success, false);
        assert.equal(reverse.errors[0]!.kind, "disconnected");
      }
    }
  });

  it("counts all inspected entries for independent route pairs", () => {
    for (const n of [32, 64]) {
      let inspected = 0;
      const links = Array.from({ length: n }, (_, i) => ({
        id: "gate" + i, fromOccurrence: "a" + i, get fromPortal() { ++inspected; return "door"; },
        toOccurrence: "b" + i, toPortal: "door", reach: 1,
      }));
      const prepared = AutoMovieGeometryEnvironment.prepareJoinedEnvironmentLinks({ spaces: [], links });
      assert.equal(inspected, n);
      let span = 1;
      const state = { portFrame: (id: string) => environmentFrame({ x: id.startsWith("a") ? 0 : span, y: 0, z: 0 }) };
      for (span of [1, 2, 1]) {
        const before = inspected;
        const complete = prepared.at(state);
        assert.equal(inspected - before, n);
        for (let i = 0; i < n; ++i) {
          const from = "a" + i + "/door", to = "b" + i + "/door";
          const full = complete.route(from, to);
          const local = { ...full, refusals: full.refusals.filter((r) => r.linkId === "gate" + i) };
          for (let j = 0; j < 2; ++j)
            assert.deepEqual(prepared.routeAt({ from, to, state }), local);
        }
        assert.equal(inspected - before, 3 * n);
      }
    }
  });

  it("rejects a removed equal route endpoint until its moving frame returns", () => {
    const prepared = AutoMovieGeometryEnvironment.prepareJoinedEnvironmentLinks({
      spaces: [],
      links: [{
        id: "boarding", fromOccurrence: "car", fromPortal: "door",
        toOccurrence: "station", toPortal: "edge",
      }],
    });
    const body = {
      shapes: [], contacts: [{ x: 0, z: 0 }], turning: { radius: 0, courses: [0] },
      slope: 0, step: 0, gap: 0,
    };
    const from = "car/door";
    const to = from;
    for (const present of [true, false, true]) {
      const state = {
        portFrame: (id: string) => id === "car" && !present ? undefined :
          environmentFrame({ x: 0, y: 0, z: 0 }),
      };
      const instant = prepared.at(state);
      const result = instant.route(from, to);
      assert.equal(result.reachable, present);
      assert.equal(result.length, 0);
      assert.deepEqual(result.portals, present ? [from] : []);
      assert.deepEqual(result.refusals.map((r) => r.kind), present ? [] : ["missing-port"]);
      assert.deepEqual(prepared.routeAt({ from, to, state }), result);
      assert.deepEqual(prepared.routeAt({ from, to, state, includeGlobalRefusals: true }), result);
      const plan = AutoMovieGeometryEnvironment.planLinkRoute({ graph: instant.graph, from, to, body });
      assert.equal(plan.success, present);
      if (plan.success) assert.deepEqual(plan.value, { pieces: [], length: 0 });
      else assert.equal(plan.errors[0]!.kind, "disconnected");
    }
  });

  it("counts frontier work on a wide joined route", () => {
    for (const n of [64, 128]) {
      const links = Array.from({ length: n }, (_, i) => ({
        id: String(i), fromOccurrence: "root", fromPortal: "gate", toOccurrence: String(i + 1), toPortal: "gate",
      }));
      const instant = AutoMovieGeometryEnvironment.joinEnvironmentLinks({
        spaces: [], links, state: { portFrame: (id) =>
          environmentFrame({ x: id === "root" ? 0 : Number(id), y: 0, z: 0 }) },
      });
      const route = instant.route("root/gate", n + "/gate");
      assert.deepEqual(route.connectors, [String(n - 1)]);
      assert.equal(route.length, n);
      assert.equal(route.edgesRead, 2 * n - 1);
      // Exercise the same heap primitives over the declared outward costs.
      let writes = 0;
      let comparisons = 0;
      const entries = new Proxy<number[]>([], {
        set(target, name, value) {
          if (name !== "length") ++writes;
          return Reflect.set(target, name, value);
        },
      });
      const before = (a: number, b: number) => { ++comparisons; return a < b; };
      const costs = instant.graph.links.filter((e) => e.from === "root/gate").map((e) => e.length);
      for (const cost of costs) pushBinaryMinHeap(entries, cost, before);
      for (const cost of costs) assert.equal(popBinaryMinHeap(entries, before), cost);
      const bound = n * (2 + 2 * Math.ceil(Math.log2(n)));
      assert.ok(comparisons <= bound && writes <= bound);
      // A linear minimum scan and shifting the sorted tail both touch this many entries.
      assert.ok(n * (n - 1) / 2 > bound);
    }
  });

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

  it("enforces exact inclusive semantic reach, control, and body limits without blanket epsilon (#8813)", () => {
    const excess: number = 2 ** -41;
    const baseSpec: AutoMovieGeometryEnvironment.IJoinedLinkDeclaration = {
      id: "exact-link",
      fromOccurrence: "a",
      fromPortal: "p0",
      toOccurrence: "b",
      toPortal: "p0",
      reach: 0.5,
      control: { name: "gate", min: 0.25, max: 1.0 },
      width: 0.75,
      height: 2.0,
      direction: "both",
    };
    const exactBody = {
      width: 0.75,
      height: 2.0,
      maxStepHeight: 0.25,
      maxGap: 0.5,
    };
    const axialState = (
      x: number,
      y: number,
      controlVal: number,
    ): AutoMovieGeometryEnvironment.IJoinedLinkState => ({
      portFrame: (occ): IAutoMovieRigidTransform =>
        occ === "a"
          ? environmentFrame({ x: 0, y: 0, z: 0 })
          : environmentFrame({ x, y, z: 0 }),
      controlValue: () => controlVal,
    });

    // 1. Exact axial reach 0.5 is admitted; 0.5 + 2^-41 and NaN are refused.
    const atReach = AutoMovieGeometryEnvironment.joinEnvironmentLinks({
      spaces: [],
      links: [baseSpec],
      body: exactBody,
      state: axialState(0.5, 0, 1.0),
    });
    assert.equal(atReach.refusals.length, 0);
    assert.equal(atReach.route("a/p0", "b/p0").reachable, true);

    const overReach = AutoMovieGeometryEnvironment.joinEnvironmentLinks({
      spaces: [],
      links: [baseSpec],
      body: exactBody,
      state: axialState(0.5 + excess, 0, 1.0),
    });
    assert.equal(overReach.refusals.length, 1);
    assert.equal(overReach.refusals[0]!.kind, "reach");
    assert.equal(overReach.refusals[0]!.measured, 0.5 + excess);
    assert.equal(overReach.refusals[0]!.limit, 0.5);
    assert.equal(overReach.route("a/p0", "b/p0").reachable, false);

    const nanReach = AutoMovieGeometryEnvironment.joinEnvironmentLinks({
      spaces: [],
      links: [baseSpec],
      body: exactBody,
      state: axialState(Number.NaN, 0, 1.0),
    });
    assert.equal(nanReach.refusals.length, 1);
    assert.equal(nanReach.refusals[0]!.kind, "reach");

    // 2. Exact control bounds [0.25, 1.0] are admitted; 1.0 + 2^-41, 0.25 - 2^-41, and NaN are refused.
    const atMinControl = AutoMovieGeometryEnvironment.joinEnvironmentLinks({
      spaces: [],
      links: [baseSpec],
      body: exactBody,
      state: axialState(0.5, 0, 0.25),
    });
    assert.equal(atMinControl.refusals.length, 0);

    const overMaxControl = AutoMovieGeometryEnvironment.joinEnvironmentLinks({
      spaces: [],
      links: [baseSpec],
      body: exactBody,
      state: axialState(0.5, 0, 1.0 + excess),
    });
    assert.equal(overMaxControl.refusals.length, 1);
    assert.equal(overMaxControl.refusals[0]!.kind, "control");
    assert.equal(overMaxControl.refusals[0]!.measured, 1.0 + excess);
    assert.equal(overMaxControl.refusals[0]!.limit, 1.0);

    const underMinControl = AutoMovieGeometryEnvironment.joinEnvironmentLinks({
      spaces: [],
      links: [baseSpec],
      body: exactBody,
      state: axialState(0.5, 0, 0.25 - excess),
    });
    assert.equal(underMinControl.refusals.length, 1);
    assert.equal(underMinControl.refusals[0]!.kind, "control");
    assert.equal(underMinControl.refusals[0]!.measured, 0.25 - excess);
    assert.equal(underMinControl.refusals[0]!.limit, 0.25);

    const nanControl = AutoMovieGeometryEnvironment.joinEnvironmentLinks({
      spaces: [],
      links: [baseSpec],
      body: exactBody,
      state: axialState(0.5, 0, Number.NaN),
    });
    assert.equal(nanControl.refusals.length, 1);
    assert.equal(nanControl.refusals[0]!.kind, "control");

    // 3. Exact body width, height, sill, and horizontal gap are admitted; 2^-41 past each limit is refused.
    const atExactSill = AutoMovieGeometryEnvironment.joinEnvironmentLinks({
      spaces: [],
      links: [{ ...baseSpec, reach: 1.0 }],
      body: exactBody,
      state: axialState(0, 0.25, 0.5),
    });
    assert.equal(atExactSill.refusals.length, 0);

    const overSill = AutoMovieGeometryEnvironment.joinEnvironmentLinks({
      spaces: [],
      links: [{ ...baseSpec, reach: 1.0 }],
      body: exactBody,
      state: axialState(0, 0.25 + excess, 0.5),
    });
    assert.equal(overSill.refusals.length, 1);
    assert.equal(overSill.refusals[0]!.kind, "sill");

    const overGap = AutoMovieGeometryEnvironment.joinEnvironmentLinks({
      spaces: [],
      links: [{ ...baseSpec, reach: 1.0 }],
      body: exactBody,
      state: axialState(0.5 + excess, 0, 0.5),
    });
    assert.equal(overGap.refusals.length, 1);
    assert.equal(overGap.refusals[0]!.kind, "gap");

    const underWidth = AutoMovieGeometryEnvironment.joinEnvironmentLinks({
      spaces: [],
      links: [{ ...baseSpec, width: 0.75 - excess }],
      body: exactBody,
      state: axialState(0, 0, 0.5),
    });
    assert.equal(underWidth.refusals.length, 1);
    assert.equal(underWidth.refusals[0]!.kind, "width");

    const underHeight = AutoMovieGeometryEnvironment.joinEnvironmentLinks({
      spaces: [],
      links: [{ ...baseSpec, height: 2.0 - excess }],
      body: exactBody,
      state: axialState(0, 0, 0.5),
    });
    assert.equal(underHeight.refusals.length, 1);
    assert.equal(underHeight.refusals[0]!.kind, "height");
  });

  it("prepares qualified adjacency once and keeps callback and traversal work constant across N and 2N disconnected links (#8813)", () => {
    function measure(distantCount: number): {
      readonly prepGraphReads: number;
      readonly evalGraphReads: number;
      readonly rawGraphReads: number;
      readonly preparedCallbacks: number;
      readonly rawCallbacks: number;
      readonly preparedEdgesRead: number;
      readonly rawEdgesRead: number;
    } {
      let graphReads: number = 0;
      const wrapSpace = (
        space: IEnvironmentSpaceGraph,
      ): AutoMovieGeometryEnvironment.IJoinedSpaceOccurrence => ({
        occurrenceId: space.occurrenceId,
        graph: {
          get portals() {
            ++graphReads;
            return space.graph.portals;
          },
          get links() {
            return space.graph.links;
          },
        },
      });

      const spaces: AutoMovieGeometryEnvironment.IJoinedSpaceOccurrence[] = [
        wrapSpace(makeLinearSpace("train", "seat", "door", 4, 0)),
        wrapSpace(makeLinearSpace("station", "edge", "concourse", 6, 4)),
      ];
      const links: AutoMovieGeometryEnvironment.IJoinedLinkDeclaration[] = [
        {
          id: "board",
          fromOccurrence: "train",
          fromPortal: "door",
          toOccurrence: "station",
          toPortal: "edge",
          reach: 0.5,
          control: { name: "door-open", min: 0.5, max: 1.0 },
          direction: "both",
        },
      ];
      for (let i: number = 0; i < distantCount; ++i) {
        const aId: string = `dist-a-${i}`;
        const bId: string = `dist-b-${i}`;
        spaces.push(
          wrapSpace(makeLinearSpace(aId, "p0", "p1", 2, 100 + i * 20)),
          wrapSpace(makeLinearSpace(bId, "p0", "p1", 2, 102 + i * 20)),
        );
        links.push({
          id: `dist-link-${i}`,
          fromOccurrence: aId,
          fromPortal: "p1",
          toOccurrence: bId,
          toPortal: "p0",
          reach: 0.5,
          direction: "both",
        });
      }

      const prepared = AutoMovieGeometryEnvironment.prepareJoinedEnvironmentLinks({
        spaces,
        links,
      });
      const prepGraphReads: number = graphReads;
      graphReads = 0;

      let preparedCallbacks: number = 0;
      let preparedEdgesRead: number = 0;
      for (const xDoor of [4.0, 4.25, 4.5]) {
        const routed = prepared.routeAt({
          from: "train/seat",
          to: "station/concourse",
          state: {
            portFrame: (occ, portal): IAutoMovieRigidTransform | undefined => {
              ++preparedCallbacks;
              if (occ === "train" && portal === "door")
                return environmentFrame({ x: xDoor, y: 0, z: 0 });
              if (occ === "station" && portal === "edge")
                return environmentFrame({ x: 4.0, y: 0, z: 0 });
              return environmentFrame({ x: 100, y: 0, z: 0 });
            },
            controlValue: () => 1.0,
          },
        });
        assert.equal(routed.reachable, true);
        preparedEdgesRead += routed.edgesRead;
      }
      const evalGraphReads: number = graphReads;

      // Negative control: raw joinEnvironmentLinks rebuilds static spaces and calls portFrame on every disconnected link at every instant.
      graphReads = 0;
      let rawCallbacks: number = 0;
      let rawEdgesRead: number = 0;
      for (const xDoor of [4.0, 4.25, 4.5]) {
        const joined = AutoMovieGeometryEnvironment.joinEnvironmentLinks({
          spaces,
          links,
          state: {
            portFrame: (occ, portal): IAutoMovieRigidTransform | undefined => {
              ++rawCallbacks;
              if (occ === "train" && portal === "door")
                return environmentFrame({ x: xDoor, y: 0, z: 0 });
              if (occ === "station" && portal === "edge")
                return environmentFrame({ x: 4.0, y: 0, z: 0 });
              return environmentFrame({ x: 100, y: 0, z: 0 });
            },
            controlValue: () => 1.0,
          },
        });
        const routed = joined.route("train/seat", "station/concourse");
        assert.equal(routed.reachable, true);
        rawEdgesRead += routed.edgesRead;
      }
      const rawGraphReads: number = graphReads;

      return {
        prepGraphReads,
        evalGraphReads,
        rawGraphReads,
        preparedCallbacks,
        rawCallbacks,
        preparedEdgesRead,
        rawEdgesRead,
      };
    }

    const atN = measure(8);
    const at2N = measure(16);
    // Graph construction happens once at prepare time and zero times during instant evaluation.
    assert.equal(atN.prepGraphReads, 2 + 2 * 8);
    assert.equal(at2N.prepGraphReads, 2 + 2 * 16);
    assert.equal(atN.evalGraphReads, 0);
    assert.equal(at2N.evalGraphReads, 0);
    assert.equal(atN.rawGraphReads, 3 * (2 + 2 * 8));
    assert.equal(at2N.rawGraphReads, 3 * (2 + 2 * 16));
    // Demanded callbacks stay constant (6 across 3 instants) while raw callbacks scale linearly (6 + 6N).
    assert.equal(atN.preparedCallbacks, 6);
    assert.equal(at2N.preparedCallbacks, 6);
    assert.equal(atN.rawCallbacks, 6 + 6 * 8);
    assert.equal(at2N.rawCallbacks, 6 + 6 * 16);
    // Traversal edgesRead stays constant across N and 2N.
    assert.equal(atN.preparedEdgesRead, at2N.preparedEdgesRead);
    assert.equal(atN.preparedEdgesRead, atN.rawEdgesRead);

    // Declaration-order global refusals & cross-instant isolation on one prepared handle:
    const preparedGlobal = AutoMovieGeometryEnvironment.prepareJoinedEnvironmentLinks({
      spaces: [
        makeLinearSpace("car", "seat", "door", 4, 0),
        makeLinearSpace("plat", "edge", "exit", 4, 4),
        makeLinearSpace("otherA", "p0", "p1", 2, 50),
        makeLinearSpace("otherB", "p0", "p1", 2, 52),
      ],
      links: [
        {
          id: "distant-refused-first",
          fromOccurrence: "otherA",
          fromPortal: "p1",
          toOccurrence: "otherB",
          toPortal: "p0",
          reach: 0.1,
        },
        {
          id: "demanded-second",
          fromOccurrence: "car",
          fromPortal: "door",
          toOccurrence: "plat",
          toPortal: "edge",
          reach: 0.5,
        },
      ],
    });
    const globalRefused = preparedGlobal.routeAt({
      from: "car/seat",
      to: "plat/exit",
      includeGlobalRefusals: true,
      state: {
        portFrame: (occ) =>
          occ === "otherA"
            ? environmentFrame({ x: 0, y: 0, z: 0 })
            : occ === "otherB"
              ? environmentFrame({ x: 10, y: 0, z: 0 })
              : occ === "car"
                ? environmentFrame({ x: 0, y: 0, z: 0 })
                : environmentFrame({ x: 5, y: 0, z: 0 }),
      },
    });
    assert.equal(globalRefused.reachable, false);
    assert.deepEqual(
      globalRefused.refusals.map((r) => r.linkId),
      ["distant-refused-first", "demanded-second"],
    );

    // Per-instant isolation: dynamic moving port with no static portal never leaks across instants.
    const preparedMoving = AutoMovieGeometryEnvironment.prepareJoinedEnvironmentLinks({
      spaces: [],
      links: [
        {
          id: "moving-bridge",
          fromOccurrence: "boat",
          fromPortal: "gangway",
          toOccurrence: "dock",
          toPortal: "apron",
          reach: 0.5,
        },
      ],
    });
    const inst1 = preparedMoving.at({
      portFrame: (occ) =>
        occ === "boat"
          ? environmentFrame({ x: 0, y: 0, z: 0 })
          : environmentFrame({ x: 0.5, y: 0, z: 0 }),
    });
    assert.equal(inst1.graph.portals.length, 2);
    assert.equal(inst1.route("boat/gangway", "dock/apron").reachable, true);

    const inst2 = preparedMoving.at({
      portFrame: () => undefined,
    });
    assert.equal(inst2.graph.portals.length, 0);
    assert.equal(inst2.graph.links.length, 0);
    assert.equal(inst2.refusals.length, 1);
    assert.equal(inst2.refusals[0]!.kind, "missing-port");
    assert.equal(inst2.route("boat/gangway", "dock/apron").reachable, false);

    const inst3 = preparedMoving.at({
      portFrame: (occ) =>
        occ === "boat"
          ? environmentFrame({ x: 0, y: 0, z: 0 })
          : environmentFrame({ x: 0.25, y: 0, z: 0 }),
    });
    assert.equal(inst3.graph.portals.length, 2);
    assert.equal(inst3.route("boat/gangway", "dock/apron").reachable, true);
  });
});
