import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieCompiledEnvironment,
  IAutoMovieCompilerEnvironment,
  IAutoMovieEnvironmentModelSource,
  IAutoMovieEnvironmentWay,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, describe, test } from "vitest";

import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeEscalator } from "../../templates/architecture/AutoMovieArchetypeEscalator";
import * as LegacyEscalator from "../../models/architecture/building/AutoMovieArchetypeEscalator";
import { AutoMovieArchetypeDrawbridge } from "../../templates/architecture/AutoMovieArchetypeDrawbridge";
import * as LegacyDrawbridge from "../../models/architecture/structure/AutoMovieArchetypeDrawbridge";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

/** What rounding leaves of a placed part, metres. */
const PLACED = 1e-6;

/** A side of each ground, metres: wider than every bridge, and a body has room to start on it. */
const SIDE = 4;

/** A level square ground whose corner lies at a place. */
const ground = (id: string, offset: IAutoMovieVector3) => ({
  id, type: "place" as const, place: { offset },
  content: { type: "terrain" as const, width: SIDE, depth: SIDE, tolerance: 0.01,
    finish: { color: "#889900", roughness: 0.5 }, relief: { type: "plane" as const } },
});

/** The model at the origin with its way from a ground before it to one behind it. */
const placed = (
  model: IAutoMovieEnvironmentModelSource, grounds: readonly string[], way: IAutoMovieEnvironmentWay,
  before: number, behind: Omit<IAutoMovieVector3, "x">,
): IAutoMovieCompiledEnvironment => requireArchetypeFixture(
  compiler.environment.compile({ type: "environment", id: "yard", entries: [
    ground("near", { x: -SIDE / 2, y: 0, z: before - SIDE }),
    ground("far", { x: -SIDE / 2, ...behind }),
    { id: "model", type: "place", content: { type: "object", model, grounds, ways: [way] } },
  ] }),
);

const graph = (place: IAutoMovieCompiledEnvironment) =>
  requireArchetypeFixture(compiler.environment.routeGraph(place));

/** A walker who takes the slope and the steps of a stair, along the middle line. */
const walker: IAutoMovieCompilerEnvironment.ILinkRouteRequest["body"] = {
  shapes: [{ id: "body", material: "", kind: "capsule", radius: 0.2, halfLength: 0.65,
    transform: { position: { x: 0, y: 0.85, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } } }],
  contacts: [{ x: 0, z: 0 }], turning: { radius: 0, courses: [0] }, slope: 0.7, step: 0.3, gap: 0.1,
};

const walk = (
  environment: IAutoMovieCompiledEnvironment, from: Omit<IAutoMovieVector3, "x">, to: Omit<IAutoMovieVector3, "x">,
  states?: readonly IAutoMovieCompilerEnvironment.IState[],
) => compiler.environment.route({
  environment, spacing: 0.2, most: 20_000, ...(states && { states }),
  from: { position: { x: 0, ...from } }, to: { position: { x: 0, ...to } },
  body: walker,
});

const ENDS = { from: ["near"], to: ["far"] } as const;

/** The bridge between two grounds, the far one a finger's width from its toe. */
const bridged = (size: LegacyDrawbridge.AutoMovieArchetypeDrawbridge.IParams = {}): IAutoMovieCompiledEnvironment => {
  const { length } = { ...AutoMovieArchetypeDrawbridge.REFERENCE, ...size };
  return placed(LegacyDrawbridge.AutoMovieArchetypeDrawbridge.create(size), AutoMovieArchetypeDrawbridge.GROUNDS,
    AutoMovieArchetypeDrawbridge.way(ENDS), 0, { y: 0, z: length + 0.03 });
};

const RISE = 4.5;

/** The escalator between two floors, and the place where the upper one begins. */
const climbed = (runs: "up" | "down", height?: number) => {
  const escalator = LegacyEscalator.AutoMovieArchetypeEscalator.create({
    rise: RISE, width: 1, incline: 30, speed: 0.5, mass: 7500, plate: 0.05, landing: 1, railOffset: 0.1, railDiameter: 0.08,
  }, 6);
  const head = prepareArchetype(escalator).site("upperLanding").z + 0.5;
  const place = placed(escalator, AutoMovieArchetypeEscalator.GROUNDS,
    AutoMovieArchetypeEscalator.way({ lower: ["near"], upper: ["far"], runs, height }), -1, { y: RISE, z: head });
  return { place, head };
};

describe("a way over a model", () => {
  test.each([
    [35, 0.5, 6.01, "rise"],
    [35, 0.65, 4, "speed"],
    [35, 0.75, 4, "speed"],
    [32, 0.5, 4, "incline"],
  ] as const)("rejects a rated %s degree escalator at %s m/s over %s m", (incline, speed, rise, field) => {
    const part = AutoMovieArchetypeEscalator.part({ rise: { dimension: "storey" }, incline, speed });
    const result = compiler.model.compile(AutoMovieArchetypePart.model("stairs", AutoMovieArchetypePart.use(part, {
      draw: { family: "hall", units: { storey: "m" }, fixed: { storey: rise } },
    })));
    assert.equal(result.success, false);
    assert.ok(result.errors.some(({ segments }) => segments.includes(field)), JSON.stringify(result.errors));
  });

  test.each(["model", "part"] as const)("rejects overlapping drawbridge planks on the %s", (kind) => {
    const compile = (joint: number) => {
      const size = { length: 4.25, pin: 0.25, build: { planks: 8, joint } };
      return compiler.model.compile(kind === "model"
        ? LegacyDrawbridge.AutoMovieArchetypeDrawbridge.create(size)
        : AutoMovieArchetypePart.model("bridge", AutoMovieArchetypePart.use(AutoMovieArchetypeDrawbridge.part(size))));
    };
    const mass = (joint: number) => {
      const model = requireArchetypeFixture(compile(joint));
      const properties = requireArchetypeFixture(compiler.model.product(model, { type: "properties" }));
      assert.ok(properties);
      return properties.mass;
    };
    assert.ok(mass(0) > mass(0.01));
    for (const joint of [-0.001, 0.5, 0.501]) {
      const result = compile(joint);
      assert.equal(result.success, false, String(joint));
      assert.ok(result.errors.some(({ segments, reason }) =>
        segments.includes("joint") || reason.includes("plank gap")), JSON.stringify(result.errors));
    }
  });

  test("connects an escalator part at the rated rise limit and on a custom incline", () => {
    for (const params of [
      { rise: 6, incline: 35, speed: 0.5 },
      { rise: 4, incline: 32, transition: { level: 3, lowerRadius: 0.9, upperRadius: 1.2 } },
    ] as const) {
      const size = { ...params, width: 0.8, landing: 1, handrail: 1, mass: 7500, plate: 0.05,
        railOffset: 0.1, railDiameter: 0.08 };
      const top = prepareArchetype(LegacyEscalator.AutoMovieArchetypeEscalator.create(size, 6)).site("upperLanding");
      const part = AutoMovieArchetypePart.use(AutoMovieArchetypeEscalator.part(size));
      const way = AutoMovieArchetypeEscalator.way({ id: "ascent", lower: ["near"], upper: ["far"], runs: "up" });
      const environment = placed(part, AutoMovieArchetypeEscalator.GROUNDS, way, -1,
        { y: params.rise, z: top.z + 0.5 });
      const { links, portals } = graph(environment);
      assert.equal(links.length, 1);
      assert.deepEqual(portals.map(({ spaceId }) => spaceId), ["yard/near", "yard/far"]);
      for (const portal of portals) assert.ok(Math.abs(portal.width - 0.8) < PLACED);
      const end = links[0]!.sections.at(-1)!.points.at(-1)!;
      assert.ok(Math.hypot(end.y - params.rise, end.z - top.z) < PLACED);
      const from = "yard/near", to = "yard/far";
      const route = compiler.environment.linkRoute({ environment, from, to, body: { ...walker, slope: 0.8 } });
      assert.ok(route.success, JSON.stringify(!route.success && route.errors));
      assert.deepEqual(route.value.pieces.map(({ connectorId }) => connectorId), ["yard/model/ascent"]);
      const reverse = compiler.environment.linkRoute({ environment, from: to, to: from, body: { ...walker, slope: 0.8 } });
      assert.equal(reverse.success, false);
      assert.deepEqual(reverse.errors.map(({ kind }) => kind), ["disconnected"]);
    }
  });

  test("binds both directions to one named drawbridge fixture and reports a broken joint reference", () => {
    const bridge = AutoMovieArchetypePart.use(AutoMovieArchetypeDrawbridge.part({ length: 4.25, pin: 0.25,
      build: { joint: 0, planks: 8 } }));
    const way = AutoMovieArchetypeDrawbridge.way({ ...ENDS, id: "deck", height: 1.6 });
    const environment = placed(bridge, AutoMovieArchetypeDrawbridge.GROUNDS, way, 0, { y: 0, z: 4.28 });
    const fixture = requireArchetypeFixture(compiler.environment.fixture({ environment, path: ["model", "deck"] }));
    assert.equal(fixture.id, "yard/model/deck");
    assert.equal(fixture.entryId, "yard/model");
    assert.equal(fixture.jointIds.length, 1);
    assert.deepEqual(graph(environment).links.map(({ fixtureId }) => fixtureId), [fixture.id, fixture.id]);
    for (const [from, to] of [["yard/near", "yard/far"], ["yard/far", "yard/near"]] as const) {
      const route = compiler.environment.linkRoute({ environment, from, to, body: walker });
      assert.equal(route.success, false);
      assert.equal(route.errors.length, 1);
      const fault = route.errors[0]!;
      assert.equal(fault.kind, "headroom");
      assert.equal(fault.connectorId, fixture.id);
      assert.equal(fault.measured, 1.6);
      // The standing capsule spans two half-lengths and both rounded ends.
      assert.equal(fault.bound, 2 * (0.65 + 0.2));
    }
    const broken = compiler.environment.compile({ type: "environment", id: "yard", entries: [
      ground("near", { x: -2, y: 0, z: -4 }),
      ground("far", { x: -2, y: 0, z: 4.28 }),
      { id: "model", type: "place", content: { type: "object", model: bridge,
        grounds: AutoMovieArchetypeDrawbridge.GROUNDS, ways: [{ ...way, joints: ["missingHinge"] }] } },
    ] });
    assert.equal(broken.success, false);
    assert.deepEqual(broken.errors.map(({ segments }) => segments.slice(-4)), [["ways", "deck", "joints", 0]]);
    assert.match(broken.errors[0]!.reason, /missingHinge/);
  });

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
    const { site, reader } = prepareArchetype(LegacyDrawbridge.AutoMovieArchetypeDrawbridge.create());
    const up = { leaf: [raise] };
    assert.deepEqual(site("heel", up), site("heel"));
    assert.ok(Math.abs(site("toe").z - length) < PLACED && Math.abs(site("toe").y) < PLACED);
    assert.ok(site("toe", up).y > 0.9 * length, String(site("toe", up).y));
    const { min } = requireArchetypeFixture(reader.read({
      type: "extent", geometry: "solids", parts: ["leftBeam", "middleBeam", "rightBeam", "pin", "plank-0", "plank-13"],
      state: up, along: { x: 0, y: 0, z: 1 },
    }));
    assert.ok(min > -PLACED, String(min));
  });

  test("a body walks straight over the lowered drawbridge, and not while it is up", () => {
    const { length, raise } = AutoMovieArchetypeDrawbridge.REFERENCE;
    const place = bridged();
    const [from, to] = [{ y: 0, z: -1 }, { y: 0, z: length + 1 }];
    const over = requireArchetypeFixture(walk(place, from, to));
    assert.ok(Math.abs(over.length - length - 2) < PLACED, String(over.length));
    const barred = walk(place, from, to, [{ path: ["model"], state: { leaf: [raise] } }]);
    assert.ok(!barred.success);
    assert.deepEqual(barred.errors.map(({ kind }) => kind), ["blocked"]);
  });

  test("checks each crossing direction and the moving leaf from the far bank", () => {
    const length = 6;
    const raise = 70;
    const model = LegacyDrawbridge.AutoMovieArchetypeDrawbridge.create({ length, width: 3.4, raise });
    const near = "yard/near", far = "yard/far";
    for (const direction of [undefined, "both", "from-to", "to-from"] as const) {
      const way = AutoMovieArchetypeDrawbridge.way({
        ...ENDS, id: "crossing", ...(direction === undefined ? {} : { direction }),
      });
      const environment = placed(model, AutoMovieArchetypeDrawbridge.GROUNDS, way, 0, { y: 0, z: length + 0.03 });
      for (const [from, to, reverse] of [[near, far, "to-from"], [far, near, "from-to"]] as const) {
        const route = compiler.environment.linkRoute({ environment, from, to, body: walker });
        if (direction === reverse) {
          assert.equal(route.success, false, direction);
          assert.deepEqual(route.errors.map(({ kind }) => kind), ["disconnected"]);
        } else {
          assert.ok(route.success, JSON.stringify(!route.success && route.errors));
          const { pieces } = route.value;
          assert.deepEqual(pieces.map(({ connectorId }) => connectorId), ["yard/model/crossing"]);
          assert.ok(Math.abs(pieces[0]!.length - length) < PLACED);
        }
      }
      if (direction !== undefined) continue;
      const start = { y: 0, z: length + 1 }, finish = { y: 0, z: -1 };
      const back = requireArchetypeFixture(walk(environment, start, finish));
      assert.ok(Math.abs(back.length - length - 2) < PLACED);
      for (const angle of [raise / 2, raise]) {
        const blocked = walk(environment, start, finish, [{ path: ["model"], state: { leaf: [angle] } }]);
        assert.equal(blocked.success, false);
        assert.deepEqual(blocked.errors.map(({ kind }) => kind), ["blocked"]);
      }
    }
  });

  test("crosses a drawbridge part from either bank only with the leaf down", () => {
    const length = 4.6;
    const bridge = AutoMovieArchetypePart.use(AutoMovieArchetypeDrawbridge.part({
      length, width: 2.2, pin: 0.25, raise: 70, build: { planks: 13, joint: 0.006 },
    }));
    const place = placed(bridge, AutoMovieArchetypeDrawbridge.GROUNDS,
      AutoMovieArchetypeDrawbridge.way(ENDS), 0, { y: 0, z: length + 0.03 });
    const { jointIds } = requireArchetypeFixture(compiler.environment.fixture({
      environment: place, path: ["model", "top"],
    }));
    assert.equal(jointIds.length, 1);
    const near = { y: 0, z: -1 }, far = { y: 0, z: length + 1 };
    for (const [from, to] of [[near, far], [far, near]] as const) {
      const crossing = requireArchetypeFixture(walk(place, from, to));
      assert.ok(Math.abs(crossing.length - length - 2) < PLACED);
      for (const angle of [35, 70]) {
        const raised = walk(place, from, to, [{ path: ["model"], state: { [jointIds[0]!]: [angle] } }]);
        assert.equal(raised.success, false);
        assert.deepEqual(raised.errors.map(({ kind }) => kind), ["blocked"], JSON.stringify(raised.errors));
      }
    }
  });

  test("routes the walker only along the declared escalator direction", () => {
    for (const runs of ["up", "down"] as const) {
      const { place, head } = climbed(runs);
      const lower = { y: 0, z: -2 };
      const upper = { y: RISE, z: head + 1 };
      const [start, finish] = runs === "up" ? [lower, upper] as const : [upper, lower] as const;
      const over = requireArchetypeFixture(walk(place, start, finish));
      assert.ok(Math.abs(over.pieces.at(-1)!.to.position.y - finish.y) < PLACED);
      assert.ok(Math.abs(over.length - head - 3) < PLACED, String(over.length));

      // The named way carries the direction. Walking between world positions checks physical support.
      const [from, to] = runs === "up" ? ["yard/near", "yard/far"] as const : ["yard/far", "yard/near"] as const;
      const forward = compiler.environment.linkRoute({ environment: place, from, to, body: walker });
      assert.ok(forward.success, JSON.stringify(!forward.success && forward.errors));
      assert.deepEqual(forward.value.pieces.map(({ connectorId }) => connectorId), ["yard/model/steps"]);
      const reverse = compiler.environment.linkRoute({ environment: place, from: to, to: from, body: walker });
      assert.equal(reverse.success, false, runs);
      assert.deepEqual(reverse.errors.map(({ kind }) => kind), ["disconnected"], runs);
    }
  });

  test("checks a tall walker's headroom on both escalator directions", () => {
    const tall = {
      ...walker,
      shapes: [{
        id: "body", material: "", kind: "capsule", radius: 0.2, halfLength: 0.85,
        transform: { position: { x: 0, y: 1.05, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } },
      }],
    } as const;
    for (const runs of ["up", "down"] as const) {
      const [from, to] = runs === "up" ? ["yard/near", "yard/far"] as const : ["yard/far", "yard/near"] as const;
      const low = climbed(runs, 2).place;
      const high = climbed(runs, 2.3).place;
      for (const [environment, body] of [[low, walker], [high, tall]] as const) {
        const route = compiler.environment.linkRoute({ environment, from, to, body });
        assert.ok(route.success, JSON.stringify(!route.success && route.errors));
        assert.deepEqual(route.value.pieces.map(({ connectorId }) => connectorId), ["yard/model/steps"]);
      }
      const blocked = compiler.environment.linkRoute({ environment: low, from, to, body: tall });
      assert.equal(blocked.success, false);
      assert.equal(blocked.errors.length, 1);
      const error = blocked.errors[0]!;
      assert.equal(error.kind, "headroom");
      assert.equal(error.connectorId, "yard/model/steps");
      assert.equal(error.measured, 2);
      assert.equal(error.bound, 2.1);
    }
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
      assert.ok(Math.abs((top.y - foot.y) / (top.z - foot.z) - AutoMovieGeometryMath.tan(Math.PI / 6)) < PLACED);
    }
  });
});
