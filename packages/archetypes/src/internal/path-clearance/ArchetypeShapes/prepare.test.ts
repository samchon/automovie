import { AutoMovieEnginePhysicalHullFaces } from "@automovie/engine";
import type {
  IAutoMoviePhysicalShape,
  IAutoMovieVector3,
} from "@automovie/interface";

import { assert, test } from "../../../../../../test/src/support/unit";
import {
  type AutoMovieArchetype,
  AutoMovieArchetypeBuilder,
  AutoMovieArchetypeDrawSession,
} from "../../../index";
import { prepare } from "./prepare";

test("shares prepared collider hulls and gives each read its own points", (): void => {
  const corners: IAutoMovieVector3[] = [];
  for (const x of [-0.1, 0.1])
    for (const y of [-0.1, 0.1])
      for (const z of [-0.1, 0.1]) corners.push({ x, y, z });
  const model: AutoMovieArchetype<never, never> = new AutoMovieArchetypeBuilder<
    never,
    never
  >({
    name: "cube and short rod",
    material: "steel",
    draw: new AutoMovieArchetypeDrawSession<never>("hulls", {}, undefined),
  })
    .convex("cell", corners, { x: 0, y: 0.1, z: 0 })
    .rod("stub", 0.1, { x: 0.5, y: 0, z: 0 }, { x: 0.5, y: 0.2, z: 0 })
    .build(1);

  const read: () => IAutoMoviePhysicalShape[] = prepare(
    model.parts,
    model.convexCells,
  )(model.parts, model.parts);
  const first: IAutoMoviePhysicalShape[] = read();
  const second: IAutoMoviePhysicalShape[] = read();
  assert.deepEqual(
    first.map((shape: IAutoMoviePhysicalShape): string => shape.id),
    ["cell", "stub"],
  );
  assert.equal(second.length, first.length);

  // The cube has six faces. The short rod has two rims and twelve sides.
  for (const [index, faces, vertices] of [
    [0, 6, 8],
    [1, 14, 24],
  ] as const) {
    const a: IAutoMoviePhysicalShape | undefined = first[index];
    const b: IAutoMoviePhysicalShape | undefined = second[index];
    assert.ok(a?.kind === "hull");
    assert.ok(b?.kind === "hull");
    assert.equal(a.id, b.id);
    assert.ok(a.hull);
    assert.equal(a.hull, b.hull);
    assert.notEqual(a.points, b.points);
    assert.deepEqual(a.hull, AutoMovieEnginePhysicalHullFaces.build(a.points));
    assert.equal(a.hull.faces.length, faces);
    assert.equal(a.hull.vertices.length, vertices);
  }
});
