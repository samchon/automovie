import { vclose } from "@automovie/config";
import type { IAutoMovieModelPlace, IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeNecklace } from "./AutoMovieArchetypeNecklace";

const INCH: number = AutoMovieArchetypeUnits.INCH;

/** The loop's centreline half-axes, measured from the opening and the thread the holds pinch. */
function loop(affordances: readonly IAutoMovieModelPlace[]): {
  a: number;
  b: number;
} {
  const holdLeft = affordances.find(({ id }) => id === "leftGrip");
  const opening = affordances.find(({ id }) => id === "mouth");
  assert.ok(
    holdLeft !== undefined &&
      holdLeft.surface?.type === "line" &&
      opening !== undefined &&
      opening.surface?.type === "patch",
  );
  const thread: number = holdLeft.surface.radius;
  const xs = opening.surface.outline.map(({ x }) => x);
  const zs = opening.surface.outline.map(({ z }) => z);
  const width: number = Math.max(...xs) - Math.min(...xs);
  const depth: number = Math.max(...zs) - Math.min(...zs);
  return {
    a: depth / 2 + thread,
    b: width / 2 + thread,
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
    const lengths = [26 * INCH, 28 * INCH, 30 * INCH] as const;
    const fixture = openPartFixture({
      ...Object.fromEntries(
        lengths.map((length, i) => [
          `c${i}`,
          AutoMovieArchetypeNecklace.part({ kind: "chain", length }),
        ]),
      ),
      ribbon: AutoMovieArchetypeNecklace.part({ kind: "ribbon" }),
    });
    try {
      lengths.forEach((length, i) => {
        const affordances = requireArchetypeFixture(
          fixture.compiler.model.product(
            { type: "reference", target: "part-model", id: `c${i}` },
            { type: "affordances" },
          ),
        );
        const { a, b } = loop(affordances);
        assert.equal(a > b, length > 2 * Math.PI * b, `${length} depth against breadth`);
      });
      const ribbonAffordances = requireArchetypeFixture(
        fixture.compiler.model.product(
          { type: "reference", target: "part-model", id: "ribbon" },
          { type: "affordances" },
        ),
      );
      const { a, b } = loop(ribbonAffordances);
      assert.ok(a > 0 && b > 0, "ribbon loop");
    } finally {
      fixture.close();
    }
  });

  test("wears the back at the origin and holds the chain at the clasp angle round from the back", (): void => {
    const fixture = openPartFixture({
      chain: AutoMovieArchetypeNecklace.part({ kind: "chain" }),
    });
    try {
      const affordances = requireArchetypeFixture(
        fixture.compiler.model.product(
          { type: "reference", target: "part-model", id: "chain" },
          { type: "affordances" },
        ),
      );
      const { a, b } = loop(affordances);
      const wear = affordances.find(({ id }) => id === "wear")!;
      const holdLeft = affordances.find(({ id }) => id === "leftGrip")!;
      const holdRight = affordances.find(({ id }) => id === "rightGrip")!;
      const front = affordances.find(({ id }) => id === "face")!;
      near(wear.frame.translation, { x: 0, y: 0, z: 0 }, "the back");
      const angle: number = (AutoMovieArchetypeNecklace.SIZES.chain.hold! * Math.PI) / 180;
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
      assert.ok(front.frame.translation.z > 2 * a, "the pendant hangs past the loop's front");
    } finally {
      fixture.close();
    }
  });

  test("closes a chain with a clasp at its back whose gate swings up, and a ribbon with none", (): void => {
    const fixture = openPartFixture({
      chain: AutoMovieArchetypeNecklace.part({ kind: "chain", thread: 0.001, hold: 50 }),
      ribbon: AutoMovieArchetypeNecklace.part({ kind: "ribbon" }),
    });
    try {
      const ref = { type: "reference", target: "part-model", id: "chain" } as const;
      const scene = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "scene" }),
      );
      const joints = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "joints" }),
      );
      const affordances = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "affordances" }),
      );
      const reader = requireArchetypeFixture(
        fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }),
      );
      const partsOf = (name: string): string[] =>
        scene.parts.map(({ id }) => id).filter((id) => id === name || id.startsWith(`${name}:`));
      const clasp = joints.find(({ id }) => id === "clasp");
      assert.ok(clasp !== undefined && clasp.axes[0]?.range !== null);
      assert.deepEqual(clasp.parts.map((id) => id.split(":")[0]!), ["claspGate"]);
      const body = archetypeExtent(reader, "x", partsOf("claspBody"));
      assert.ok(Math.abs(body.low + body.high) <= 1e-12, "centred on the back");
      const travel: number = clasp.axes[0]!.range![1];
      assert.ok(
        archetypeExtent(reader, "y", partsOf("claspGate"), { clasp: [travel] }).high >
          archetypeExtent(reader, "y", partsOf("claspGate")).high + 0.001,
        "the gate swings up",
      );
      const holdLeft = affordances.find(({ id }) => id === "leftGrip");
      assert.ok(holdLeft !== undefined && holdLeft.surface?.type === "line");
      assert.equal(2 * holdLeft.surface.radius, 0.002);
      const ribbonJoints = requireArchetypeFixture(
        fixture.compiler.model.product(
          { type: "reference", target: "part-model", id: "ribbon" },
          { type: "joints" },
        ),
      );
      assert.ok(ribbonJoints.every(({ id }) => id !== "clasp"));
    } finally {
      fixture.close();
    }
  });

  test("restores a saved chain shorter than its breadth's circle as a shallow, wide loop", (): void => {
    const saved: AutoMovieArchetypeNecklace.IPartParams = JSON.parse(
      '{"kind":"chain","length":0.6604,"breadth":0.22}',
    );
    const fixture = openPartFixture({
      "archive-chain": AutoMovieArchetypeNecklace.part(saved),
    });
    try {
      const affordances = requireArchetypeFixture(
        fixture.compiler.model.product(
          { type: "reference", target: "part-model", id: "archive-chain" },
          { type: "affordances" },
        ),
      );
      const { a, b } = loop(affordances);
      assert.ok(Math.abs(2 * b - 0.22) <= 1e-12);
      assert.ok(b > a, "wider than deep");
    } finally {
      fixture.close();
    }
  });
});
