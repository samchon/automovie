import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { AutoMovieCompiler } from "@automovie/compiler";

import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypePourVessel } from "./AutoMovieArchetypePourVessel";

const compiler = new AutoMovieCompiler({ capacity: 64 * 1024 * 1024 });
afterAll(() => compiler.close());
const KINDS = ["cup", "pitcher"] as const;

const WALL: readonly string[] = ["wall"];

function near(
  got: number,
  wanted: number,
  label: string,
  within: number = 1e-12,
): void {
  assert.ok(
    Math.abs(got - wanted) <= within,
    `${label}: ${got}, ${wanted} expected`,
  );
}

test("stands the floor on the ground, closes the wall on it and opens the mouth at the rim", (): void => {
  for (const kind of KINDS) {
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypePourVessel.create({ kind }, 1),
      ),
    );
    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
    );
    const floor = archetypeExtent(reader, "y", ["floor"]);
    const wall = archetypeExtent(reader, "y", WALL);
    const mouth = publication.model.affordances.find(
      (site) => site.id === "mouth",
    )!;
    near(floor.low, 0, `${kind} floor on the ground`);
    near(wall.low, floor.high, `${kind} wall on the floor`, 1e-10);
    near(mouth.frame.translation.y, wall.high, `${kind} mouth at the rim`, 1e-10);
  }
});

test("pours a pitcher over its spout's outer tip, at the rim's height", (): void => {
  const publication = requireArchetypeFixture(
    compiler.model.compile(
      AutoMovieArchetypePourVessel.create(
        { kind: "pitcher" },
        1,
      ),
    ),
  );
  const reader = requireArchetypeFixture(
    compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
  );
  const lip = publication.model.affordances.find((site) => site.id === "lip")!
    .frame.translation;
  near(lip.z, archetypeExtent(reader, "z", WALL).high, "the spout's tip", 1e-10);
  near(lip.y, archetypeExtent(reader, "y", WALL).high, "at the rim", 1e-10);
});

test("hooks the handle's loop behind the vessel at mid-height, its stubs reaching into the wall", (): void => {
  for (const kind of KINDS) {
    const publication = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypePourVessel.create({ kind }, 1),
      ),
    );
    const reader = requireArchetypeFixture(
      compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
    );
    const height: number = archetypeExtent(reader, "y", WALL).high;
    const bar = (axis: "x" | "y" | "z") =>
      archetypeExtent(reader, axis, ["handle"]);
    const handle = publication.model.affordances.find(
      (site) => site.id === "grip",
    )!;
    near(handle.frame.translation.y, height / 2, `${kind} at mid-height`, 1e-10);
    near(
      handle.frame.translation.z,
      (bar("z").low + bar("z").high) / 2,
      `${kind} on the bar`,
    );
    assert.ok(
      handle.frame.translation.z < archetypeExtent(reader, "z", WALL).low,
      `${kind} behind the wall`,
    );
    near(handle.aperture!, bar("x").size, `${kind} closes round the bar`);
    // The loop's clear height lies between the two stubs.
    const low = archetypeExtent(reader, "y", ["handle-low"]);
    const high = archetypeExtent(reader, "y", ["handle-high"]);
    near(
      handle.length!,
      high.low - low.high,
      `${kind} loop between the stubs`,
      1e-10,
    );
    for (const stub of ["handle-low", "handle-high"]) {
      const z = archetypeExtent(reader, "z", [stub]);
      near(
        z.low,
        (bar("z").low + bar("z").high) / 2,
        `${kind} ${stub} meets the bar's axis`,
        1e-10,
      );
      assert.ok(
        z.high > archetypeExtent(reader, "z", WALL).low,
        `${kind} ${stub} reaches into the wall`,
      );
    }
  }
});

test("publishes filling and pouring outputs only when contents are stated", (): void => {
  const empty = AutoMovieArchetypePourVessel.create({ kind: "pitcher" }, 1);
  const emptyScene = requireArchetypeFixture(
    compiler.model.product(empty, { type: "scene" }),
  );
  assert.deepEqual(emptyScene.outputs ?? [], []);
  const filled = AutoMovieArchetypePourVessel.create(
    {
      kind: "pitcher",
      contents: {
        share: 0.6,
        color: "#4a3020",
        density: 1000,
        stream: { flow: 0.00005, speed: 0.5, falls: 0.15 },
      },
    },
    1,
  );
  const filledScene = requireArchetypeFixture(
    compiler.model.product(filled, { type: "scene" }),
  );
  const outputs = filledScene.outputs ?? [];
  const fill = outputs.find(({ to }) => to.type === "fill");
  assert.ok(fill && fill.to.type === "fill");
  near(fill.to.share, 0.6, "fill share");
  assert.equal(fill.to.density, 1000);
  const stream = outputs.find(({ to }) => to.type === "stream");
  assert.ok(stream && stream.channel === "pouring");
  near(stream.factor ?? 0, 0.00005, "stream flow");
});
