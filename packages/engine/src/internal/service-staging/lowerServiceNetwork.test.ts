import type {
  IAutoMovieModel,
  IAutoMovieServiceNetwork,
  IAutoMovieServiceNode,
  IAutoMovieServicePort,
  IAutoMovieServiceSegment,
} from "@automovie/interface";
import {
  serviceEnvironment,
} from "../../../../../tooling/test-runner/src/support/engine/serviceFixturesInternal/serviceEnvironment";
import {
  serviceNetwork,
} from "../../../../../tooling/test-runner/src/support/engine/serviceFixturesInternal/serviceNetwork";
import {
  withSegment,
} from "../../../../../tooling/test-runner/src/support/engine/serviceFixturesInternal/withSegment";
import {
  withZone,
} from "../../../../../tooling/test-runner/src/support/engine/serviceFixturesInternal/withZone";
import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { lowerServiceNetwork } from "./lowerServiceNetwork";

test("lowers each declared run to its own world-space mesh and identity placement", () => {
  const environment = serviceEnvironment();
  const network = plantRoomNetwork();
  const { models, set } = lowerServiceNetwork({ network, environment });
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

test("honors the requested polygon sides and rejects nonintegral or open sections", () => {
  const environment = serviceEnvironment();
  const network = plantRoomNetwork();
  const { models } = lowerServiceNetwork({
    network,
    environment,
    sides: 3,
  });
  assert.equal(mesh(models?.[0]).positions.length / 3, 14);
  assert.equal(mesh(models?.[1]).positions.length / 3, 18);
  for (const sides of [2, 4.5]) {
    assert.throws(
      () => lowerServiceNetwork({ network, environment, sides }),
      /needs at least 3 sides/,
    );
  }
});

test("reports the first diagnostic from service crossings and wet zones", () => {
  const environment = serviceEnvironment();
  const network = serviceNetwork();
  const bare = withSegment(network, "cold-run", (segment) => ({
    ...segment,
    penetrations: [],
  }));
  const undrained = withZone(network, "bath-zone", (zone) => ({
    ...zone,
    drains: [],
    slope: 0,
  }));
  assert.throws(
    () => lowerServiceNetwork({ network: bare, environment }),
    /service network "bathhouse-services" is invalid at \$input\.segments\[0\]\.penetrations:/,
  );
  assert.throws(
    () => lowerServiceNetwork({ network: undrained, environment }),
    /service network "bathhouse-services" is invalid at \$input\.zones\[0\]\.drains:/,
  );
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

function assertBounds(positions: number[], bounds: readonly (readonly [number, number])[]): void {
  for (const [axis, [min, max]] of bounds.entries()) {
    const values = positions.filter((_, index) => index % 3 === axis);
    assert.ok(Math.abs(Math.min(...values) - min) < 1e-12);
    assert.ok(Math.abs(Math.max(...values) - max) < 1e-12);
  }
}
