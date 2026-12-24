import assert from "node:assert/strict";
import { test } from "vitest";
import type {
  IAutoMovieBuiltEnvironment,
  IAutoMovieConstraintValidation,
  IAutoMovieLowerServiceNetwork,
  IAutoMovieModel,
  IAutoMovieServiceNetwork,
  IAutoMovieServiceNode,
  IAutoMovieServicePort,
  IAutoMovieServiceSegment,
} from "@automovie/interface";
import { validateWetZones } from "../service-drainage/validateWetZones";
import { validateServiceNetwork } from "../service-network/validateServiceNetwork";
import {
  serviceEnvironment,
} from "../test/engine/serviceFixturesInternal/serviceEnvironment";
import {
  serviceNetwork,
} from "../test/engine/serviceFixturesInternal/serviceNetwork";
import {
  withSegment,
} from "../test/engine/serviceFixturesInternal/withSegment";
import {
  withZone,
} from "../test/engine/serviceFixturesInternal/withZone";
import { lowerServiceNetwork } from "./lowerServiceNetwork";

test("lowers each declared run to its own world-space mesh and identity placement", () => {
  const environment = serviceEnvironment();
  const network = plantRoomNetwork();
  const lowered: IAutoMovieLowerServiceNetwork.IResult = lowerServiceNetwork({ network, environment, sides: 8 });
  assert.ok(lowered.success);
  const { models, set } = lowered.value;
  const ids = ["supply/west", "supply/bend"];

  assert.deepEqual(models?.map(({ id }) => id), ids);
  assert.deepEqual(
    set,
    ids.map((id) => ({ node: id, model: id, position: { x: 0, y: 0, z: 0 } })),
  );
  for (const model of models ?? []) {
    assert.equal(model.origin, "generated");
    assert.equal(model.asset, null);
    assert.equal(model.skeleton, null);
    assert.equal(model.parts.length, 1);
  }

  const straight = mesh(models?.[0]);
  const bend = mesh(models?.[1]);
  // Each eight-sided ring has nine vertices with the seam, plus two caps of eight.
  assert.equal(straight.positions.length / 3, 34);
  assert.equal(bend.positions.length / 3, 43);
  assert.ok(straight.indices?.length);
  assert.ok(bend.indices?.length);
  // This section is perpendicular to X, with radius one eighth of a metre.
  assertBounds(straight.positions, [[7.5, 9.5], [1.875, 2.125], [1.125, 1.375]]);
});

test("draws a duct with its corners mitred, so that it is as wide in the turn as before it", () => {
  const network = plantRoomNetwork();
  const { radius: _radius, ...bend } = network.segments[1]! as IAutoMovieServiceSegment & { radius: number };
  const outline = [{ x: -0.2, y: -0.1 }, { x: 0.2, y: -0.1 }, { x: 0.2, y: 0.1 }, { x: -0.2, y: 0.1 }];
  const { models } = lowerServiceNetwork({
    environment: serviceEnvironment(),
    network: { ...network, segments: [network.segments[0]!, { ...bend, profile: { outline, up: { x: 1, y: 0, z: 0 } } }] },
  }).value;
  // It rises at x = 9 with 0.1 to each side in x, and turns to -x at y = 2 without a pinch: its outer edge is at 9.1 and 2.1.
  assertBounds(mesh(models?.[1]).positions, [[8, 9.1], [0.5, 2.1], [3.8, 4.2]]);
  // Without stated sides a round run takes a multiple of four, which keeps its width.
  assertBounds(mesh(models?.[0]).positions, [[7.5, 9.5], [1.875, 2.125], [1.125, 1.375]]);
});

test("honors the requested polygon sides and tells a count that no section has", () => {
  const environment = serviceEnvironment();
  const network = plantRoomNetwork();
  const coarse: IAutoMovieLowerServiceNetwork.IResult = lowerServiceNetwork({
    network,
    environment,
    sides: 3,
  });
  assert.ok(coarse.success);
  const { models } = coarse.value;
  assert.equal(mesh(models?.[0]).positions.length / 3, 14);
  assert.equal(mesh(models?.[1]).positions.length / 3, 18);
  for (const sides of [2, 4.5, Number.MAX_SAFE_INTEGER]) {
    const refused: IAutoMovieLowerServiceNetwork.IResult =
      lowerServiceNetwork({ network, environment, sides });
    assert.ok(!refused.success);
    assert.deepEqual(
      refused.errors.map(({ domain, kind, path, value }) => [domain, kind, path, value]),
      [["constraint", "range", "$input.sides", sides]],
    );
    assert.deepEqual(refused.value, lowerServiceNetwork({ network, environment }).value);
  }
});

test("draws a run whose legal port route reverses and tells the point", (): void => {
  const environment = serviceEnvironment();
  const network = withSegment(plantRoomNetwork(), "west", (segment) => ({
    ...segment,
    route: [segment.route[0]!, { x: 7.25, y: 2, z: 1.25 }, segment.route[1]!],
  }));
  assert.ok(validateServiceNetwork({ environment, network }).success);

  const result = lowerServiceNetwork({ environment, network, sides: 8 });
  assert.ok(!result.success);
  assert.equal(result.value.models?.length, 2);
  // The square end stands at the far point of the reversal.
  assertBounds(mesh(result.value.models?.[0]).positions, [[7.25, 9.5], [1.875, 2.125], [1.125, 1.375]]);
  assert.equal(result.errors.length, 1);
  const finding = result.errors[0]!;
  assert.equal(finding.domain, "geometry");
  assert.equal(finding.path, "$input.segments[0].route[1]");
  assert.deepEqual(finding.value, [7.25, 2, 1.25]);
  assert.match(finding.reason, /doubles back at point 1/);
});

test("draws every run beside the independent section, crossing and drainage findings", (): void => {
  const environment: IAutoMovieBuiltEnvironment = serviceEnvironment();
  const network: IAutoMovieServiceNetwork = serviceNetwork();
  const bare: IAutoMovieServiceNetwork = withSegment(network, "cold-run", (segment) => ({
    ...segment,
    penetrations: [],
  }));
  const undrained: IAutoMovieServiceNetwork = withZone(network, "bath-zone", (zone) => ({
    ...zone,
    drains: [],
    slope: 0,
  }));
  const crossing: IAutoMovieLowerServiceNetwork.IResult =
    lowerServiceNetwork({ network: bare, environment, sides: 8 });
  const whole = lowerServiceNetwork({ network, environment, sides: 8 }).value;
  assert.ok(!crossing.success);
  assert.deepEqual(crossing.value, whole);
  assert.ok(crossing.errors.some(({ path }) => path === "$input.segments[0].penetrations"));

  const drainage: IAutoMovieLowerServiceNetwork.IResult =
    lowerServiceNetwork({ network: undrained, environment, sides: 8 });
  assert.ok(!drainage.success);
  assert.deepEqual(drainage.value, whole);
  assert.ok(drainage.errors.some(({ path }) => path === "$input.zones[0].drains"));

  const both: IAutoMovieServiceNetwork = { ...bare, zones: undrained.zones };
  const authored: IAutoMovieConstraintValidation = validateServiceNetwork({ network: both, environment });
  const wet: IAutoMovieConstraintValidation = validateWetZones({ network: both, environment });
  assert.equal(authored.success, false);
  assert.equal(wet.success, false);
  assert.ok(authored.errors.some(({ path }) => path === "$input.segments[0].penetrations"));
  assert.ok(wet.errors.some(({ path }) => path === "$input.zones[0].drains"));

  const refused: IAutoMovieLowerServiceNetwork.IResult =
    lowerServiceNetwork({ network: both, environment, sides: 2 });
  assert.ok(!refused.success);
  assert.equal(refused.value.models?.length, network.segments.length);
  assert.equal(refused.errors[0]?.path, "$input.sides");
  assert.deepEqual(refused.errors.slice(1), [...authored.errors, ...wet.errors]);
  assert.deepEqual(refused.warnings ?? [], [...(authored.warnings ?? []), ...(wet.warnings ?? [])]);
});

test("keeps models and placements when an unused sleeve only produces advice", (): void => {
  const environment: IAutoMovieBuiltEnvironment = serviceEnvironment();
  const network: IAutoMovieServiceNetwork = serviceNetwork();
  const unused: IAutoMovieServiceNetwork["penetrations"][number] = {
    ...network.penetrations[0]!,
    id: "unused-sleeve",
  };
  const lowered: IAutoMovieLowerServiceNetwork.IResult = lowerServiceNetwork({
    environment,
    sides: 8,
    network: { ...network, penetrations: [...network.penetrations, unused] },
  });
  assert.ok(lowered.success);
  assert.deepEqual(
    lowered.value.set?.map(({ node }) => node),
    network.segments.map(({ id }) => `${network.id}/${id}`),
  );
  assert.equal(lowered.value.models?.length, network.segments.length);
  assert.ok(lowered.warnings?.some(({ kind, severity, value }) =>
    kind === "coverage" && severity === "warning" && value === unused.id));
});

function plantRoomNetwork(): IAutoMovieServiceNetwork {
  const segments: IAutoMovieServiceSegment[] = [
    {
      id: "west",
      system: "cold",
      from: "west-out",
      to: "basin-in",
      route: [{ x: 9.5, y: 2, z: 1.25 }, { x: 7.5, y: 2, z: 1.25 }],
      radius: 0.125,
      section: 0.04,
      penetrations: [],
    },
    {
      id: "bend",
      system: "cold",
      from: "bend-out",
      to: "tank-in",
      route: [{ x: 9, y: 0.5, z: 4 }, { x: 9, y: 2, z: 4 }, { x: 8, y: 2, z: 4 }],
      radius: 0.0625,
      section: 0.01,
      penetrations: [],
    },
  ];
  return {
    id: "supply",
    version: 1,
    units: "meter",
    environment: "bathhouse",
    media: [{ id: "cold-water", units: ["cubic-meter-per-second"], liquid: true }],
    systems: [{
      id: "cold",
      discipline: "plumbing",
      medium: "cold-water",
      unit: "cubic-meter-per-second",
      flow: "from-root",
      root: "main",
      capacity: 0.03,
    }],
    nodes: [
      node("main", "source", segments.map((run) => port(run.from, "out", run.route[0]!))),
      node("basin", "fixture", [port("basin-in", "in", segments[0]!.route.at(-1)!)]),
      node("tank", "fixture", [port("tank-in", "in", segments[1]!.route.at(-1)!)]),
    ],
    segments,
    penetrations: [],
    zones: [],
  };
}

function node(
  id: string,
  kind: IAutoMovieServiceNode["kind"],
  ports: IAutoMovieServicePort[],
): IAutoMovieServiceNode {
  return {
    id,
    kind,
    space: "plant",
    element: null,
    position: ports[0]!.position,
    ports,
    state: null,
    maintenance: null,
  };
}

function port(
  id: string,
  direction: "in" | "out",
  position: IAutoMovieServicePort["position"],
): IAutoMovieServicePort {
  return {
    id,
    system: "cold",
    medium: "cold-water",
    unit: "cubic-meter-per-second",
    direction,
    demand: direction === "in" ? 0.002 : 0,
    section: null,
    position,
  };
}

function mesh(model: IAutoMovieModel | undefined) {
  const geometry = model?.parts[0]?.geometry;
  assert.ok(geometry?.type === "mesh");
  return geometry.mesh;
}

function assertBounds(positions: ArrayLike<number>, bounds: readonly (readonly [number, number])[]): void {
  for (const [axis, [min, max]] of bounds.entries()) {
    const values = Array.from(positions).filter((_, index) => index % 3 === axis);
    assert.ok(Math.abs(Math.min(...values) - min) < 1e-12);
    assert.ok(Math.abs(Math.max(...values) - max) < 1e-12);
  }
}
