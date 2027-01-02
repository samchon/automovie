import {
  AutoMovieArchetypeDrawbridge,
  AutoMovieArchetypeEscalator,
  AutoMovieArchetypePart,
} from "@automovie/archetypes";
import { AutoMovieEnvironmentFeature } from "@automovie/environments";
import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieCompilerEnvironment,
  IAutoMovieEnvironmentModelSource,
  IAutoMovieEnvironmentWay,
  IAutoMoviePartUse,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import {
  afterAll,
  describe,
  test,
} from "vitest";

import { compileEnvironment } from "./compileEnvironment";
import { environmentCompiler } from "./environmentCompiler";
import { requireFixture } from "./requireFixture";

afterAll((): void => {

  environmentCompiler.close();
});

/** What rounding leaves of a placed part, metres. */
const PLACED = 1e-6;

function readModel(id: string, declaration: IAutoMoviePartUse) {
  const ref = { type: "reference", target: "part-model", id } as const;
  requireFixture(environmentCompiler.parts.replace([AutoMovieArchetypePart.model(id, declaration)]));
  const model = environmentCompiler.model;
  const publication = requireFixture(model.product(ref, { type: "affordances" }));
  const reader = requireFixture(model.prepare(ref, {
    tables: ["pose", "extent"], sites: publication.map(({ id: siteId }) => siteId),
  }));
  const site = (siteId: string, state: import("@automovie/interface").IAutoMovieModelReader.IState = {}) => {
    const pose = requireFixture(reader.read({ type: "pose", state }));
    const found = pose.affordances.find((one) => one.id === siteId);
    assert.ok(found, siteId);
    return found.frame.translation;
  };
  return { site, reader };
}

/** A side of each ground, metres: wider than every bridge, and a body has room to start on it. */
const SIDE = 4;

/** A level square ground whose corner lies at a place. */
const ground = (id: string, offset: IAutoMovieVector3) => ({
  id, type: "place" as const, place: { offset },
  content: { type: "terrain" as const, width: SIDE, depth: SIDE, tolerance: 0.01,
    finish: { color: "#889900" }, relief: { type: "plane" as const } },
});

/** The model at the origin with its way from a ground before it to one behind it. */
const placed = (
  model: IAutoMovieEnvironmentModelSource, grounds: readonly string[], way: IAutoMovieEnvironmentWay,
  before: number, behind: Omit<IAutoMovieVector3, "x">,
): IAutoMovieCompiledEnvironment => requireFixture(
  compileEnvironment({ id: "yard", entries: [
    ground("near", { x: -SIDE / 2, y: 0, z: before - SIDE }),
    ground("far", { x: -SIDE / 2, ...behind }),
    { id: "model", type: "place", content: AutoMovieEnvironmentFeature.model({ model, grounds, ways: [way] }) },
  ] }),
);

const graph = (place: IAutoMovieCompiledEnvironment) =>
  requireFixture(environmentCompiler.environment.routeGraph(place));

/** A walker who takes the slope and the steps of a stair, along the middle line. */
const walk = (
  environment: IAutoMovieCompiledEnvironment, from: Omit<IAutoMovieVector3, "x">, to: Omit<IAutoMovieVector3, "x">,
  states?: readonly IAutoMovieCompilerEnvironment.IState[],
) => environmentCompiler.environment.route({
  environment, spacing: 0.2, most: 20_000, ...(states && { states }),
  from: { position: { x: 0, ...from } }, to: { position: { x: 0, ...to } },
  body: {
    shapes: [{ id: "body", material: "", kind: "capsule", radius: 0.2, halfLength: 0.65,
      transform: { position: { x: 0, y: 0.85, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } }],
    contacts: [{ x: 0, z: 0 }], turning: { radius: 0, courses: [0] }, slope: 0.7, step: 0.3, gap: 0.1,
  },
});

const ENDS = { from: ["near"], to: ["far"] } as const;

/** The bridge between two grounds, the far one a finger's width from its toe. */
const bridged = (size: AutoMovieArchetypeDrawbridge.IPartParams = {}): IAutoMovieCompiledEnvironment => {
  const length = typeof size.length === "number" ? size.length : AutoMovieArchetypeDrawbridge.REFERENCE.length;
  return placed(
    AutoMovieArchetypePart.use(AutoMovieArchetypeDrawbridge.part(size)),
    AutoMovieArchetypeDrawbridge.GROUNDS,
    AutoMovieArchetypeDrawbridge.way(ENDS), 0, { y: 0, z: length + 0.03 },
  );
};

const RISE = 4.5;
const ESCALATOR = {
  rise: RISE, width: 1, incline: 30, speed: 0.5, mass: 7500,
  plate: 0.05, landing: 1, railOffset: 0.1, railDiameter: 0.08,
} as const;

/** The escalator between two floors, and the place where the upper one begins. */
const climbed = (runs: "up" | "down") => {
  const escalator = AutoMovieArchetypePart.use(
    AutoMovieArchetypeEscalator.part(ESCALATOR),
    { seed: 6 },
  );
  const head = readModel("escalator", escalator).site("upperLanding").z + 0.5;
  const place = placed(escalator, AutoMovieArchetypeEscalator.GROUNDS,
    AutoMovieArchetypeEscalator.way({ lower: ["near"], upper: ["far"], runs }), -1, { y: RISE, z: head });
  return { place, head };
};

describe("a way over a model", () => {
  test("joins both sides of a drawbridge at any size, and its leaf opens it", () => {
    for (const size of [
      {},
      { length: 6, width: 3.4, pin: 0.2 },
      {
        build: {
          planks: 8,
          joint: 0.01,
          sill: { height: 0.3, depth: 0.35 },
          rest: { height: 0.25, depth: 0.3 },
        },
      },
    ]) {
      const { length, width } = { ...AutoMovieArchetypeDrawbridge.REFERENCE, ...size };
      const { links, portals } = graph(bridged(size));
      assert.deepEqual(portals.map(({ spaceId }) => spaceId), ["yard/near", "yard/far"]);
      for (const portal of portals) assert.ok(Math.abs(portal.width - width) < PLACED, String(portal.width));
      assert.deepEqual(links.map(({ fixtureId }) => fixtureId), ["yard/model/top", "yard/model/top"]);
      for (const link of links) assert.ok(Math.abs(link.length - length) < PLACED, String(link.length));
    }
  });

  test("a raised drawbridge stands before its gate, and its heel stays", () => {
    const { length, raise } = AutoMovieArchetypeDrawbridge.REFERENCE;
    const { site, reader } = readModel("drawbridge", AutoMovieArchetypePart.use(AutoMovieArchetypeDrawbridge.part()));
    const up = { leaf: [raise] };
    assert.deepEqual(site("heel", up), site("heel"));
    assert.ok(Math.abs(site("toe").z - length) < PLACED && Math.abs(site("toe").y) < PLACED);
    assert.ok(site("toe", up).y > 0.9 * length, String(site("toe", up).y));
    const rest = requireFixture(reader.read({ type: "pose", state: {} }));
    const occurrence = (path: string) => {
      const matches = rest.parts.filter(({ id }) => id.startsWith(path + ":"));
      assert.equal(matches.length, 1, JSON.stringify({ path, parts: rest.parts.map(({ id }) => id) }));
      return matches[0]!.id;
    };
    const beams = ["leftBeam", "middleBeam", "rightBeam", "pin"].map((name) => occurrence("leaf:" + name));
    const planks = Array.from({ length: 14 }, (_, index) => occurrence("leaf:planks:plank" + (index + 1)));
    const pitch = (length - 0.14) / 14;
    for (const [index, id] of planks.entries()) {
      const span = requireFixture(reader.read({
        type: "extent", parts: [id], state: {}, along: { x: 0, y: 0, z: 1 },
      }));
      assert.ok(Math.abs((span.min + span.max) / 2 - (0.14 + (index + 0.5) * pitch)) < PLACED, id);
      assert.ok(Math.abs(span.max - span.min - (pitch - 0.008)) < PLACED, id);
    }
    const { min } = requireFixture(reader.read({
      type: "extent", parts: [...beams, ...planks],
      state: up, along: { x: 0, y: 0, z: 1 },
    }));
    assert.ok(min > -PLACED, String(min));
  });

  test("a body walks straight over the lowered drawbridge, and not while it is up", () => {
    const { length, raise } = AutoMovieArchetypeDrawbridge.REFERENCE;
    const place = bridged();
    const [from, to] = [{ y: 0, z: -1 }, { y: 0, z: length + 1 }];
    const over = requireFixture(walk(place, from, to));
    assert.ok(Math.abs(over.length - length - 2) < PLACED, String(over.length));
    const barred = walk(place, from, to, [{ path: ["model"], state: { leaf: [raise] } }]);
    assert.ok(!barred.success);
    assert.deepEqual(barred.errors.map(({ kind }) => kind), ["blocked"]);
  });

  test("a body walks up an escalator from floor to floor", () => {
    const { place, head } = climbed("up");
    const over = requireFixture(walk(place, { y: 0, z: -2 }, { y: RISE, z: head + 1 }));
    assert.ok(Math.abs(over.pieces.at(-1)!.to.position.y - RISE) < PLACED);
    assert.ok(Math.abs(over.length - head - 3) < PLACED, String(over.length));
  });

  test("keeps the two bends between the landings on the descent", () => {
    assert.deepEqual(AutoMovieArchetypeEscalator.GROUNDS,
      ["lowerLanding", "lowerRun", "lowerBend", "incline", "upperBend", "upperRun", "upperLanding"]);
    const { place, head } = climbed("down");
    const route = requireFixture(walk(place, { y: RISE, z: head + 1 }, { y: 0, z: -2 }));
    assert.ok(Math.abs(route.pieces.at(-1)!.to.position.y) < PLACED);
    assert.ok(Math.abs(route.length - head - 3) < PLACED);
  });

  test("follows the steps of an escalator the way that its band runs", () => {
    for (const [runs, end] of [["up", "from"], ["down", "to"]] as const) {
      const { links, portals } = graph(climbed(runs).place);
      assert.deepEqual(portals.map(({ spaceId }) => spaceId), ["yard/near", "yard/far"]);
      for (const portal of portals) assert.ok(Math.abs(portal.width - 1) < PLACED, String(portal.width));
      assert.deepEqual(links.map(({ from, fixtureId }) => [from, fixtureId]), [["yard/model/steps/" + end, null]]);
      const { sections } = links[0]!;
      assert.equal(sections.length, 5);
      const straight = sections[2]!.points;
      const [foot, top] = [straight[0]!, straight.at(-1)!];
      assert.ok(Math.abs((top.y - foot.y) / (top.z - foot.z) - Math.tan(Math.PI / 6)) < PLACED);
    }
  });
});
