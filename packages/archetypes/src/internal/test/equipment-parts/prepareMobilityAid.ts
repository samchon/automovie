import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";

import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { assertNear } from "../archetypes/assertNear";
import { prepareStationery } from "../archetypes/prepareStationery";
import { requireArchetypeFixture } from "../archetypes/requireArchetypeFixture";

/** Read a measured aid after checking its mass and the colours of the finished model. */
export function prepareMobilityAid<Color extends string>(
  declaration: IAutoMovieModelDeclaration,
  mass: number,
  colors: Readonly<Record<Color, string>>,
  members: Readonly<Record<Color, readonly string[]>>,
) {
  const fixture = prepareStationery(declaration);
  const scene = requireArchetypeFixture(archetypeFamilyCompiler.model.product(fixture.publication, { type: "scene" }));
  assert.deepEqual(new Set(scene.materials.map(({ baseColor }) => baseColor.hex)), new Set(Object.values(colors)));
  const paint = new Map(scene.materials.map(({ id, baseColor }) => [id, baseColor.hex]));
  for (const role in members)
    for (const member of members[role]) {
      const pieces = scene.parts.filter(({ id }) => id === member || id.startsWith(`["${member}",`));
      assert.ok(pieces.length > 0, member);
      for (const { id, material } of pieces) {
        assert.ok(material !== null, id);
        assert.equal(paint.get(material), colors[role], id);
      }
    }
  assert.ok(fixture.model.properties);
  assertNear(fixture.model.properties.mass, mass, declaration.id);
  return fixture;
}
