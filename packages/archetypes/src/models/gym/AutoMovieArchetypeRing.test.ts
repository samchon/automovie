import type { IAutoMovieModelReader } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { GYM_INPUTS } from "../../executable/cases/internal/GYM_INPUTS";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeRefused } from "../../internal/test/archetypes/assertArchetypeRefused";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../internal/test/archetypes/prepareArchetype";
import { AutoMovieArchetypeRing } from "./AutoMovieArchetypeRing";

const location = { file: "src/models/gym/AutoMovieArchetypeRing.test.ts", line: 13, column: 18 };
const gym = GYM_INPUTS.ring;
/** An author's own low training ring of three thin ropes, the highest named first. */
const training = {
  size: 4.2, platform: 0.3, apron: 0.45, postInset: 0.45, rope: 0.03, postDiameter: 0.14, mass: 640,
  levels: [0.95, 0.35, 0.65],
};

/** The middle of a part along an axis. */
function middle(reader: IAutoMovieModelReader, axis: "x" | "y" | "z", part: string): number {
  const { low, high } = archetypeExtent(reader, axis, [part]);
  return (low + high) / 2;
}

/** The middle height of one rope above the canvas. */
function above(reader: IAutoMovieModelReader, rope: string, platform: number): number {
  return middle(reader, "y", rope) - platform;
}

describe("AutoMovieArchetypeRing", (): void => {
  test("ropes the guide's four levels and spreads them with a stated top rope", (): void => {
    for (const topRope of [undefined, 1.56]) {
      const ring = prepareArchetype(AutoMovieArchetypeRing.create({ location, ...gym, topRope }, 1));
      const { platform, topRope: top } = ring.model.dimensions as Record<string, number>;
      if (topRope !== undefined) assertNear(top!, topRope, "the stated top rope");
      assertNear(ring.site("northRope").y, platform! + top!, "the top rope is the held one");
      [0.4, 0.7, 1, 1.3].forEach((level, index) =>
        assertNear(above(ring.reader, `eastRope${index + 1}`, platform!), level * top! / 1.3, `rope ${index + 1}`));
    }
  });

  test("stands the guide's posts outside the ropes and ties the ropes to them", (): void => {
    const { reader } = prepareArchetype(AutoMovieArchetypeRing.create({ location, ...gym }, 1));
    // The deck is 7.8 m square, its posts 0.35 m inside the edge, its ropes 0.85 m.
    for (const axis of ["x", "z"] as const) {
      assertNear(middle(reader, axis, "corner1Post"), 3.55, `post along ${axis}`);
      assertNear(middle(reader, axis, "corner3Post"), -3.55, `far post along ${axis}`);
      assertNear(middle(reader, axis, "corner1Tie4"), 3.3, `tie along ${axis}`);
    }
    assertNear(middle(reader, "z", "northRope4"), 3.05, "the ropes' line");
    assertNear(middle(reader, "x", "westRope1"), -3.05, "the ropes' line");
  });

  test("builds a ring of an author's own size, ropes, apron and posts", (): void => {
    const { model, reader, site, affordance } = prepareArchetype(AutoMovieArchetypeRing.create({ location, ...training }));
    assertNear(archetypeExtent(reader, "x", ["platform"]).size, 4.2 + 2 * 0.45, "the deck with both aprons");
    assertNear(site("canvas").y, 0.3, "canvas");
    assert.equal(model.parts.filter(({ id }) => /Rope\d$/.test(id)).length, 12);
    training.levels.forEach((level, index) =>
      assertNear(above(reader, `westRope${index + 1}`, 0.3), level, `rope ${index + 1}`));
    for (const side of ["northRope", "southRope", "eastRope", "westRope"] as const) {
      assertNear(site(side).y, 0.3 + 0.95, `${side} is the highest`);
      assertNear(affordance(side).aperture!, 0.03, `${side} thickness`);
      assertNear(affordance(side).length!, 4.2, `${side} length`);
    }
    assertNear(middle(reader, "x", "corner1Post"), 2.1, "a post stands at the ropes' corner");
    assertNear(model.properties!.mass, 640, "mass");
  });

  test("refuses a post inside the ropes or beyond the deck", (): void => {
    assertArchetypeRefused(
      AutoMovieArchetypeRing.create({ location, ...training, postInset: 0.5 }),
      /posts stand at the ropes' corners or outside them/,
    );
    assertArchetypeRefused(
      AutoMovieArchetypeRing.create({ location, ...training, postDiameter: 1 }),
      /corner\dPost reaches .* over the edge of a face of platform/,
    );
  });
});
