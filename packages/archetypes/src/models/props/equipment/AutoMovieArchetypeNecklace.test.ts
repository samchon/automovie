import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { vclose } from "@automovie/config";
import { AutoMovieCoreGeometry } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { AutoMovieArchetypeNecklace } from "./AutoMovieArchetypeNecklace";

const INCH: number = AutoMovieArchetypeUnits.INCH;

type Necklace = AutoMovieArchetype<AutoMovieArchetypeNecklace.Affordance, AutoMovieArchetypeNecklace.Dimension>;

/** The loop's centreline half-axes, measured from the opening and the thread the holds pinch. */
function loop(necklace: Necklace): { a: number; b: number } {
  const thread: number = (necklace.affordance("holdLeft").aperture ?? 0) / 2;
  const opening = necklace.affordance("opening");
  return { a: (opening.height ?? 0) / 2 + thread, b: (opening.width ?? 0) / 2 + thread };
}

function near(actual: IAutoMovieVector3, expected: IAutoMovieVector3, label: string): void {
  assert.ok(vclose(actual, expected, 1e-9), `${label}: ${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`);
}

describe("AutoMovieArchetypeNecklace", (): void => {
  test("lays an ellipse whose Ramanujan perimeter is the given length, deeper than wide exactly when longer than the breadth's circle", (): void => {
    for (const length of [26 * INCH, 28 * INCH, 30 * INCH]) {
      const { a, b } = loop(requireArchetypeFixture(AutoMovieArchetypeNecklace.create({ kind: "chain", length }, 1)));
      assert.equal(a > b, length > 2 * Math.PI * b, `${length} depth against breadth`);
      assert.ok(Math.abs(AutoMovieCoreGeometry.ellipsePerimeterRamanujan1(a, b) - length) <= 1e-9, `${length} perimeter`);
    }
    for (const seed of [0, 1, 2]) {
      const { a, b } = loop(requireArchetypeFixture(AutoMovieArchetypeNecklace.create({ kind: "ribbon" }, seed)));
      assert.ok(a > 0 && b > 0, `${seed} ribbon loop`);
    }
  });

  test("wears the back at the origin and holds the chain at the clasp angle round from the back", (): void => {
    const necklace = requireArchetypeFixture(AutoMovieArchetypeNecklace.create({ kind: "chain" }, 2));
    const { a, b } = loop(necklace);
    near(necklace.affordance("wear").frame.translation, { x: 0, y: 0, z: 0 }, "the back");
    const angle: number = AutoMovieArchetypeNecklace.CLASP;
    near(necklace.affordance("holdLeft").frame.translation, { x: b * Math.sin(angle), y: 0, z: a * (1 - Math.cos(angle)) }, "left hold");
    near(necklace.affordance("holdRight").frame.translation, { x: -b * Math.sin(angle), y: 0, z: a * (1 - Math.cos(angle)) }, "right hold");
    assert.ok(necklace.affordance("front").frame.translation.z > 2 * a, "the pendant hangs past the loop's front");
  });

  test("restores a saved chain shorter than its breadth's circle as a shallow, wide loop", (): void => {
    const saved: AutoMovieArchetypeNecklace.IParams = JSON.parse('{"kind":"chain","id":"archive-chain","length":0.6604,"breadth":0.22}');
    const chain = requireArchetypeFixture(AutoMovieArchetypeNecklace.create(saved));
    assert.equal(chain.id, "archive-chain");
    assert.equal(chain.dimensions.breadth, 0.22);
    assert.equal(chain.dimensions.length, 0.6604);
    const opening = chain.affordance("opening");
    assert.ok((opening.width ?? 0) > (opening.height ?? 0), "wider than deep");
  });

  test("facets the loop into straight pieces that shorten its perimeter by under 0.4 percent, a fineness no source states", (): void => {
    const necklaces: Necklace[] = [
      requireArchetypeFixture(AutoMovieArchetypeNecklace.create({})),
      requireArchetypeFixture(AutoMovieArchetypeNecklace.create({}, 31)),
      requireArchetypeFixture(AutoMovieArchetypeNecklace.create({ kind: "ribbon" })),
    ];
    for (const length of [0.6604, 0.762])
      for (const breadth of [0.2, 0.22]) necklaces.push(requireArchetypeFixture(AutoMovieArchetypeNecklace.create({ length, breadth })));
    for (const necklace of necklaces) {
      const pieces = necklace.parts.filter(({ id }): boolean => id.startsWith("loop"));
      assert.ok(pieces.length > 0, "the loop is drawn");
      const chords: number = pieces.reduce((sum: number, { geometry }): number => {
        assert.ok(geometry.type === "primitive" && geometry.shape.type === "cylinder");
        return sum + geometry.shape.height;
      }, 0);
      const length: number | undefined = necklace.dimensions.length;
      assert.ok(length !== undefined);
      const reduction: number = (length - chords) / length;
      assert.ok(reduction > 0 && reduction < 0.004, `${reduction}`);
    }
  });
});
