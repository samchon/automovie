import { vclose } from "@automovie/config";
import type {
  IAutoMovieModelPublication,
  IAutoMovieVector3,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { requireArchetypeFixture } from "../../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeNecklace } from "./AutoMovieArchetypeNecklace";

const LOCATION = {
  file: "src/models/props/equipment/AutoMovieArchetypeNecklace.test.ts",
  line: 14,
  column: 1,
} as const;

const INCH: number = AutoMovieArchetypeUnits.INCH;

function compileNecklace(
  params: Omit<AutoMovieArchetypeNecklace.IParams, "location">,
  seed?: number,
): IAutoMovieModelPublication {
  return requireArchetypeFixture(
    compiler.model.compile(
      AutoMovieArchetypeNecklace.create(
        { location: LOCATION, ...params },
        seed,
      ),
    ),
  );
}

/** The loop's centreline half-axes, measured from the opening and the thread the holds pinch. */
function loop(publication: IAutoMovieModelPublication): {
  a: number;
  b: number;
} {
  const holdLeft = publication.model.affordances.find(
    ({ id }) => id === "holdLeft",
  );
  const opening = publication.model.affordances.find(
    ({ id }) => id === "opening",
  );
  assert.ok(holdLeft !== undefined && opening !== undefined);
  const thread: number = (holdLeft.aperture ?? 0) / 2;
  return {
    a: (opening.height ?? 0) / 2 + thread,
    b: (opening.width ?? 0) / 2 + thread,
  };
}

function near(
  actual: IAutoMovieVector3,
  expected: IAutoMovieVector3,
  label: string,
): void {
  assert.ok(
    vclose(actual, expected, 1e-9),
    `${label}: ${JSON.stringify(actual)} is not ${JSON.stringify(expected)}`,
  );
}

describe("AutoMovieArchetypeNecklace", (): void => {
  test("lays an ellipse deeper than wide exactly when longer than the breadth's circle", (): void => {
    for (const length of [26 * INCH, 28 * INCH, 30 * INCH]) {
      const publication = compileNecklace({ kind: "chain", length }, 1);
      const { a, b } = loop(publication);
      assert.equal(
        a > b,
        length > 2 * Math.PI * b,
        `${length} depth against breadth`,
      );
      assert.ok(
        Math.abs((publication.model.dimensions.semiDepth ?? 0) - a) <= 1e-12,
        `${length} opening matches semiDepth`,
      );
      assert.ok(
        Math.abs((publication.model.dimensions.semiBreadth ?? 0) - b) <= 1e-12,
        `${length} opening matches semiBreadth`,
      );
    }
    for (const seed of [0, 1, 2]) {
      const { a, b } = loop(compileNecklace({ kind: "ribbon" }, seed));
      assert.ok(a > 0 && b > 0, `${seed} ribbon loop`);
    }
  });

  test("wears the back at the origin and holds the chain at the clasp angle round from the back", (): void => {
    const publication = compileNecklace({ kind: "chain" }, 2);
    const { a, b } = loop(publication);
    const wear = publication.model.affordances.find(({ id }) => id === "wear")!;
    const holdLeft = publication.model.affordances.find(
      ({ id }) => id === "holdLeft",
    )!;
    const holdRight = publication.model.affordances.find(
      ({ id }) => id === "holdRight",
    )!;
    const front = publication.model.affordances.find(
      ({ id }) => id === "front",
    )!;
    near(wear.frame.translation, { x: 0, y: 0, z: 0 }, "the back");
    const angle: number = (AutoMovieArchetypeNecklace.CLASP * Math.PI) / 180;
    near(
      holdLeft.frame.translation,
      { x: b * Math.sin(angle), y: 0, z: a * (1 - Math.cos(angle)) },
      "left hold",
    );
    near(
      holdRight.frame.translation,
      { x: -b * Math.sin(angle), y: 0, z: a * (1 - Math.cos(angle)) },
      "right hold",
    );
    assert.ok(
      front.frame.translation.z > 2 * a,
      "the pendant hangs past the loop's front",
    );
  });

  test("closes a chain with a clasp at its back whose gate swings up, and a ribbon with none", (): void => {
    const publication = compileNecklace({ kind: "chain", thread: 0.001, hold: 50 }, 2);
    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
    );
    const clasp = publication.model.affordances.find(({ id }) => id === "clasp");
    assert.ok(clasp !== undefined && clasp.travel !== undefined);
    assert.deepEqual(clasp.parts, ["claspGate"]);
    const body = archetypeExtent(reader, "x", ["claspBody"]);
    assert.ok(Math.abs(body.low + body.high) <= 1e-12, "centred on the back");
    assert.ok(
      archetypeExtent(reader, "y", ["claspGate"], { clasp: [clasp.travel] }).high >
        archetypeExtent(reader, "y", ["claspGate"]).high + 0.001,
      "the gate swings up",
    );
    const holdLeft = publication.model.affordances.find(({ id }) => id === "holdLeft");
    assert.equal(holdLeft?.aperture, 0.002);
    assert.ok(
      compileNecklace({ kind: "ribbon" }, 1).model.affordances.every(
        ({ id }) => id !== "clasp",
      ),
    );
  });

  test("restores a saved chain shorter than its breadth's circle as a shallow, wide loop", (): void => {
    const saved: Omit<AutoMovieArchetypeNecklace.IParams, "location"> =
      JSON.parse(
        '{"kind":"chain","id":"archive-chain","length":0.6604,"breadth":0.22}',
      );
    const chain = compileNecklace(saved, 1);
    assert.equal(chain.model.id, "archive-chain");
    assert.equal(chain.model.dimensions.breadth, 0.22);
    assert.equal(chain.model.dimensions.length, 0.6604);
    const opening = chain.model.affordances.find(({ id }) => id === "opening")!;
    assert.ok((opening.width ?? 0) > (opening.height ?? 0), "wider than deep");
  });

  test("facets the loop into straight pieces that shorten its perimeter by under 0.4 percent", (): void => {
    const necklaces: IAutoMovieModelPublication[] = [
      compileNecklace({ kind: "chain" }, 1),
      compileNecklace({ kind: "chain" }, 31),
      compileNecklace({ kind: "ribbon" }, 1),
    ];
    for (const length of [0.6604, 0.762])
      for (const breadth of [0.2, 0.22])
        necklaces.push(compileNecklace({ kind: "chain", length, breadth }, 1));
    for (const necklace of necklaces) {
      const pieces = necklace.model.parts.filter(({ name }): boolean =>
        name === "loop",
      );
      assert.ok(pieces.length > 0, "the loop is drawn");
      const chords: number = pieces.reduce((sum: number, { geometry }): number => {
        assert.ok(
          geometry.type === "primitive" && geometry.shape.type === "cylinder",
        );
        return sum + geometry.shape.height;
      }, 0);
      const length: number | undefined = necklace.model.dimensions.length;
      assert.ok(length !== undefined);
      const reduction: number = (length - chords) / length;
      assert.ok(reduction > 0 && reduction < 0.004, `${reduction}`);
    }
  });
});
