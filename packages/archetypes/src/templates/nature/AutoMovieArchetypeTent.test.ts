import { AutoMovieCompiler } from "@automovie/compiler";
import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";
import { AutoMovieArchetypeTent } from "./AutoMovieArchetypeTent";

const compiler = new AutoMovieCompiler();
afterAll(() => compiler.close());

test("tent declares hollow structure, bounds, door passages, mirror symmetry and flap swing", () => {
  const sizes = {
    width: 4,
    base: 6.6,
    wall: 1.25,
    centre: 2.2,
    ridge: 4,
    door: 1.4,
    doorWidth: 1.3,
    canvas: 0.001,
  } as const;
  const open = readPartProducts(compiler, AutoMovieArchetypeTent.part({ ...sizes, massKg: 50 }));
  assert.deepEqual(open.errors, []);
  assert.ok(open.weight !== null && open.bounds !== null && open.ports !== null && open.controls !== null);
  assertNear(open.weight.mass, 50, "tent mass");
  assertNear(open.bounds.min.y, 0, "ground");
  assert.ok(nclose(open.bounds.max.y, 2.2, 0.002), "ridge");
  assert.ok(nclose(open.bounds.max.z, 3.3, 0.002), "front vestibule");
  assert.ok(nclose(open.bounds.min.z, -3.3, 0.002), "back vestibule");
  assert.ok(nclose(open.bounds.max.x, 3.25, 0.006), "pegs");
  assert.ok(["frontDoor", "backDoor", "frontInnerDoor", "backInnerDoor", "inside"].every((id) => (open.sites ?? []).some((site) => site.id === id)));
  assert.ok(["frontLeftFlapEdge", "frontLeftFlapSeam", "backRightFlapEdge", "backRightFlapSeam"].every((name) => name in open.ports!));
  assert.ok((open.symmetries ?? []).some(({ id }) => id === "mirror"), "mirror symmetry published");

  const shut = readPartProducts(
    compiler,
    AutoMovieArchetypeTent.part({ ...sizes, massKg: 50 }),
    { frontLeftFlap: 90, frontRightFlap: 90, backLeftFlap: 90, backRightFlap: 90 },
  );
  assert.deepEqual(shut.errors, []);
  for (const [end, z] of [["front", 1], ["back", -1]] as const) {
    for (const [side, x] of [["Left", 1], ["Right", -1]] as const) {
      const flap = `${end}${side}Flap`;
      const edgeOpen = open.ports![`${flap}Edge`].xyz;
      const edgeShut = shut.ports![`${flap}Edge`].xyz;
      assertNear(edgeOpen[0], 0.6505 * x, `${flap} edge open x`);
      assertNear(edgeOpen[2], (3.299 - 0.65) * z, `${flap} edge open z`);
      assertNear(edgeShut[0], 0, `${flap} edge shut x`);
      assertNear(edgeShut[2], (3.299 - 0.0005) * z, `${flap} edge shut z`);
    }
  }
});

test("tent reports faulty dimensions and inner-cabin clearance constraints", () => {
  const faulty = readPartProducts(compiler, AutoMovieArchetypeTent.part({ width: -4 }));
  assert.ok(faulty.errors.length > 0, "negative width reports a finding");
  const base = {
    width: 3, ridge: 2, centre: 1.8, wall: 0.9, base: 4, endWidth: 1.2, door: 1, doorWidth: 1,
    cabinWidth: 2.7, cabinLength: 1.9, cabinCentre: 1.65, cabinWall: 0.8,
    innerWidth: 0.8, innerHeight: 1.3, canvas: 0.001, massKg: 15,
  };
  for (const override of [{ cabinLength: 3 }, { innerHeight: 1.5 }, { cabinWidth: 3 }]) {
    const bad = readPartProducts(compiler, AutoMovieArchetypeTent.part({ ...base, ...override }));
    assert.ok(bad.errors.length > 0, `expected fault for ${JSON.stringify(override)}`);
  }
});
