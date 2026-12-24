import type {
  IAutoMovieEnvironmentWay,
  IAutoMovieModelDeclaration,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieArchetypeEnvironment } from "../../environments/AutoMovieArchetypeEnvironment";
import { compileEnvironment } from "../../internal/test/archetypes/compileEnvironment";
import { environmentCompiler } from "../../internal/test/archetypes/environmentCompiler";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeEscalator } from "../../models/architecture/building/AutoMovieArchetypeEscalator";
import { AutoMovieArchetypeDrawbridge } from "../../models/architecture/structure/AutoMovieArchetypeDrawbridge";

/** What rounding leaves of a placed part, metres. */
const PLACED = 1e-6;

/** A level ground 10 m square whose corner lies at a place. */
const ground = (id: string, offset: IAutoMovieVector3) => ({
  id, type: "place" as const, place: { offset },
  content: { type: "terrain" as const, width: 10, depth: 10, tolerance: 0.01,
    finish: { color: "#889900" }, relief: { type: "plane" as const } },
});

/** The model at the origin with its way from a ground before it to one behind it. */
const laid = (
  model: IAutoMovieModelDeclaration<string, string>, way: IAutoMovieEnvironmentWay,
  before: number, behind: Omit<IAutoMovieVector3, "x">,
) => requireArchetypeFixture(environmentCompiler.environment.routeGraph(requireArchetypeFixture(
  compileEnvironment({ id: "yard", entries: [
    ground("near", { x: -5, y: 0, z: before - 10 }),
    ground("far", { x: -5, ...behind }),
    { id: "model", type: "place", content: AutoMovieArchetypeEnvironment.model({ model, ways: [way] }) },
  ] }),
)));

const ENDS = { from: ["near"], to: ["far"] } as const;

describe("a way over a model", () => {
  test("joins both sides of a drawbridge at any size, and its leaf opens it", () => {
    for (const size of [{}, { length: 6, width: 3.4, pin: 0.2 }]) {
      const { length, width } = { ...AutoMovieArchetypeDrawbridge.REFERENCE, ...size };
      const { links, portals } = laid(
        AutoMovieArchetypeDrawbridge.create(size), AutoMovieArchetypeDrawbridge.way(ENDS), 0, { y: 0, z: length + 0.03 });
      assert.deepEqual(portals.map(({ spaceId }) => spaceId), ["yard/near", "yard/far"]);
      for (const portal of portals) assert.ok(Math.abs(portal.width - width) < PLACED, String(portal.width));
      assert.deepEqual(links.map(({ fixtureId }) => fixtureId), ["yard/model/deck", "yard/model/deck"]);
      for (const link of links) assert.ok(Math.abs(link.length - length) < PLACED, String(link.length));
    }
  });

  test("a raised drawbridge stands before its gate, and its heel stays", () => {
    const { length, raise } = AutoMovieArchetypeDrawbridge.REFERENCE;
    const { site, reader } = prepareArchetype(AutoMovieArchetypeDrawbridge.create());
    const up = { leaf: [raise] };
    assert.deepEqual(site("heel", up), site("heel"));
    assert.ok(Math.abs(site("toe").z - length) < PLACED && Math.abs(site("toe").y) < PLACED);
    assert.ok(site("toe", up).y > 0.9 * length, String(site("toe", up).y));
    const { min } = requireArchetypeFixture(reader.read({
      type: "extent", parts: ["leftBeam", "middleBeam", "rightBeam", "pin", "plank-0", "plank-13"],
      state: up, along: { x: 0, y: 0, z: 1 },
    }));
    assert.ok(min > -PLACED, String(min));
  });

  test("follows the steps of an escalator the way that its band runs", () => {
    const [rise, width] = [4.5, 1];
    const escalator = AutoMovieArchetypeEscalator.create({
      rise, width, incline: 30, speed: 0.5, mass: 7500, plate: 0.05, landing: 1, railOffset: 0.1, railDiameter: 0.08,
    }, 6);
    const head = prepareArchetype(escalator).site("upperLanding");
    for (const [runs, end] of [["up", "from"], ["down", "to"]] as const) {
      const { links, portals } = laid(
        escalator, AutoMovieArchetypeEscalator.way({ lower: ["near"], upper: ["far"], runs }), -1, { y: rise, z: head.z + 0.5 });
      assert.deepEqual(portals.map(({ spaceId }) => spaceId), ["yard/near", "yard/far"]);
      for (const portal of portals) assert.ok(Math.abs(portal.width - width) < PLACED, String(portal.width));
      assert.deepEqual(links.map(({ from, fixtureId }) => [from, fixtureId]), [["yard/model/steps/" + end, null]]);
      const { sections } = links[0]!;
      assert.equal(sections.length, 5);
      const straight = sections[2]!.points;
      const [foot, top] = [straight[0]!, straight.at(-1)!];
      assert.ok(Math.abs((top.y - foot.y) / (top.z - foot.z) - Math.tan(Math.PI / 6)) < PLACED);
    }
  });
});
