import type { IAutoMovieTransform } from "@automovie/interface";

import { assert, test } from "../../../../../test/src/support/unit";
import { AutoMovieArchetypeBuilder } from "../../core/AutoMovieArchetypeBuilder";
import { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { prepareAssemblyRest } from "./prepareAssemblyRest";

const size = { x: 1, y: 1, z: 1 };
const origin = { x: 0, y: 0, z: 0 };
const atRest: IAutoMovieTransform = {
  translation: origin,
  rotation: { x: 0, y: 0, z: 0, w: 1 },
  scale: size,
};

test("adopts the heavier member's acoustic class in either member order", (): void => {
  const cover = new AutoMovieArchetypeBuilder<never, never>({
    name: "wood cover",
    material: "wood",
    draw: new AutoMovieArchetypeDrawSession<never>("block", {}, undefined),
  })
    .box("wood", size, origin)
    .build(2);
  const ballast = new AutoMovieArchetypeBuilder<never, never>({
    name: "metal ballast",
    material: "steel",
    draw: new AutoMovieArchetypeDrawSession<never>("block", {}, undefined),
  })
    .box("steel", size, origin)
    .build(7);

  const light = { archetype: cover, placement: atRest };
  const heavy = {
    archetype: ballast,
    placement: { ...atRest, translation: { x: 2, y: 0, z: 0 } },
  };
  assert.equal(cover.acoustic, "wood");
  assert.equal(ballast.acoustic, "metal");
  for (const members of [{ light, heavy }, { heavy, light }]) {
    const [assembled] = prepareAssemblyRest("unit", "block", "mixed block", members);
    assert.equal(assembled.properties.mass, 9);
    assert.equal(assembled.acoustic, "metal");
  }
});
