import type {
  IAutoMovieServiceNetwork,
  IAutoMovieServicePenetration,
  IAutoMovieServiceSegment,
  IAutoMovieServiceSystem,
  IAutoMovieSpaceLayer,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { spatialDistance } from "../internal/built-route/spatialDistance";
import { coincident } from "../internal/service-network/coincident";
import { nonNegative } from "../internal/service-network/nonNegative";
import { positive } from "../internal/service-network/positive";
import { serviceEnvironment } from "../internal/test/engine/serviceFixturesInternal/serviceEnvironment";
import { serviceNetwork } from "../internal/test/engine/serviceFixturesInternal/serviceNetwork";
import { sleeve } from "../internal/test/engine/serviceFixturesInternal/sleeve";
import { AutoMovieGeometryViolationCollector } from "../validation/AutoMovieGeometryViolationCollector";
import { AutoMovieGeometryService } from "./AutoMovieGeometryService";

describe("AutoMovieGeometryService public namespace coverage", (): void => {
  test("portOwners and portRecords index first declarations across nodes", (): void => {
    const net: IAutoMovieServiceNetwork = serviceNetwork();
    const owners = AutoMovieGeometryService.portOwners(net);
    const records = AutoMovieGeometryService.portRecords(net);
    assert.ok(owners.size > 0 && owners.size === records.size);
    const firstPortId: string = net.nodes[0]!.ports[0]!.id;
    assert.equal(owners.get(firstPortId)?.id, net.nodes[0]!.id);
    assert.equal(records.get(firstPortId)?.id, firstPortId);
    const emptyNet: IAutoMovieServiceNetwork = { ...net, nodes: [] };
    assert.equal(AutoMovieGeometryService.portOwners(emptyNet).size, 0);
    assert.equal(AutoMovieGeometryService.portRecords(emptyNet).size, 0);
  });

  test("routeLength and routeDistanceSquared hold across oblique routes and empty routes", (): void => {
    const seg = {
      route: [
        { x: 0, y: 0, z: 0 },
        { x: 3, y: 4, z: 0 },
        { x: 3, y: 4, z: 12 },
      ],
    } as IAutoMovieServiceSegment;
    assert.ok(Math.abs(AutoMovieGeometryService.routeLength(seg) - 17) < 1e-12);
    assert.ok(
      Math.abs(
        AutoMovieGeometryService.routeDistanceSquared(seg, { x: 3, y: 4, z: 6 }),
      ) < 1e-12,
    );
    assert.ok(
      Math.abs(
        AutoMovieGeometryService.routeDistanceSquared(seg, { x: 3, y: 7, z: 6 }) -
          9,
      ) < 1e-12,
    );
    const shortSeg = { route: [{ x: 1, y: 2, z: 3 }] } as IAutoMovieServiceSegment;
    assert.equal(AutoMovieGeometryService.routeLength(shortSeg), 0);
    assert.equal(
      AutoMovieGeometryService.routeDistanceSquared(shortSeg, { x: 1, y: 2, z: 3 }),
      Infinity,
    );
  });

  test("appendServiceInsideSpace and appendServiceCrossings detect out-of-space and unsleeved crossings", (): void => {
    const env: IAutoMovieSpaceLayer = serviceEnvironment();
    const spaceIds: Set<string> = new Set(env.spaces.map((s) => s.id));
    const insideCollector = new AutoMovieGeometryViolationCollector();
    AutoMovieGeometryService.appendServiceInsideSpace({
      environment: env,
      spaceIds,
      space: "plant",
      point: { x: 8, y: 1, z: 1 },
      path: "$input.nodes[0]",
      subject: 'node "n"',
      out: insideCollector,
    });
    assert.equal(insideCollector.items.length, 0);

    const outsideCollector = new AutoMovieGeometryViolationCollector();
    AutoMovieGeometryService.appendServiceInsideSpace({
      environment: env,
      spaceIds,
      space: "plant",
      point: { x: 1, y: 1, z: 1 },
      path: "$input.nodes[0]",
      subject: 'node "n"',
      out: outsideCollector,
    });
    assert.equal(outsideCollector.items.length, 1);

    const crossSeg = {
      penetrations: [] as string[],
      route: [
        { x: 8, y: 1, z: 1 },
        { x: 5, y: 1, z: 1 },
      ],
    } as IAutoMovieServiceSegment;
    const unshielded = new AutoMovieGeometryViolationCollector();
    AutoMovieGeometryService.appendServiceCrossings(
      { penetrations: [] } as unknown as IAutoMovieServiceNetwork,
      env,
      crossSeg,
      "$input.segments[0]",
      unshielded,
    );
    assert.equal(unshielded.items.length, 1);

    const shielded = new AutoMovieGeometryViolationCollector();
    AutoMovieGeometryService.appendServiceCrossings(
      {
        penetrations: [sleeve({ id: "sl", boundary: "hall-plant" })],
      } as unknown as IAutoMovieServiceNetwork,
      env,
      { ...crossSeg, penetrations: ["sl"] },
      "$input.segments[0]",
      shielded,
    );
    assert.equal(shielded.items.length, 0);
  });

  test("appendServiceNetworkSystems, Nodes, and Segments admit valid networks and flag violations", (): void => {
    const net: IAutoMovieServiceNetwork = serviceNetwork();
    const env: IAutoMovieSpaceLayer = serviceEnvironment();
    const sysOut = new AutoMovieGeometryViolationCollector();
    AutoMovieGeometryService.appendServiceNetworkSystems(
      net,
      "$input",
      sysOut,
      positive,
    );
    assert.equal(sysOut.items.length, 0);

    const badSysOut = new AutoMovieGeometryViolationCollector();
    AutoMovieGeometryService.appendServiceNetworkSystems(
      {
        ...net,
        systems: [{ ...net.systems[0]!, medium: "undeclared-medium" }],
      },
      "$input",
      badSysOut,
      positive,
    );
    assert.ok(badSysOut.items.length > 0);

    const nodeOut = new AutoMovieGeometryViolationCollector();
    const portPaths: Map<string, string> = new Map();
    const systemsMap = new Map(
      net.systems.map((s: IAutoMovieServiceSystem): [string, IAutoMovieServiceSystem] => [
        s.id,
        s,
      ]),
    );
    AutoMovieGeometryService.appendServiceNetworkNodes({
      network: net,
      environment: env,
      spaceIds: new Set(env.spaces.map((s) => s.id)),
      elementIds: new Set(env.elements.map((e) => e.id)),
      systems: systemsMap,
      portPaths,
      seenPorts: new Set(),
      root: "$input",
      out: nodeOut,
      positive,
      nonNegative,
    });
    assert.equal(nodeOut.items.length, 0);
    assert.ok(portPaths.size > 0);

    const segOut = new AutoMovieGeometryViolationCollector();
    const cited: Set<string> = AutoMovieGeometryService.appendServiceNetworkSegments({
      network: net,
      environment: env,
      systems: systemsMap,
      ports: AutoMovieGeometryService.portRecords(net),
      penetrationIds: new Set(
        net.penetrations.map((p: IAutoMovieServicePenetration): string => p.id),
      ),
      root: "$input",
      out: segOut,
      positive,
      coincident,
      distance: spatialDistance,
    });
    assert.equal(segOut.items.length, 0);
    assert.ok(cited.size > 0);
  });
});
