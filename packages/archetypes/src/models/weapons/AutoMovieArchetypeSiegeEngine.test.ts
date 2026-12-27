import { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { AutoMovieArchetypePart as A } from "../core/AutoMovieArchetypePart";

import { FIREARM_SIEGE_INPUTS } from "../../executable/cases/internal/FIREARM_SIEGE_INPUTS";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeSiegeEngine } from "./AutoMovieArchetypeSiegeEngine";
import { requireDrawnFaults } from "../../executable/cases/internal/requireDrawnFaults";

const compiler = new AutoMovieCompiler({ capacity: 64 * 1024 * 1024 });
afterAll(() => compiler.close());
const TREBUCHET_INPUTS = FIREARM_SIEGE_INPUTS.siege.trebuchet;

test("takes its author's color for the wood, the iron and the cord", (): void => {
  const colors = { wood: "#010203", iron: "#040506", cord: "#070809" } as const;
  const { parts, lines } = AutoMovieArchetypeSiegeEngine.create({
    ...TREBUCHET_INPUTS,
    colors,
  });
  assert.deepEqual(
    new Set([...parts, ...lines!].map(({ color }) => color)),
    new Set(Object.values(colors)),
  );
});

test("raises the pouch from the cocked arm to the release, and the counterweight's coupled hinge keeps it plumb", (): void => {
  const publication = requireArchetypeFixture(
    compiler.model.compile(
      AutoMovieArchetypeSiegeEngine.create(
        { ...TREBUCHET_INPUTS },
        11,
      ),
    ),
  );
  const reader = requireArchetypeFixture(
    compiler.model.prepare(publication, { tables: ["pose"], sites: [] }),
  );
  const cocked: number = publication.model.dimensions.cocked!;
  const release: number = publication.model.dimensions.release!;
  const pouch = (arm: number): number =>
    requireArchetypeFixture(
      reader.read({ type: "pose", state: { arm: [arm] } }),
    ).affordances.find((site) => site.id === "pouch")!.frame.translation.y;
  assert.ok(pouch(release) > pouch(-cocked));
  for (const arm of [-cocked, release]) {
    const posed = requireArchetypeFixture(
      reader.read({ type: "pose", state: { arm: [arm] } }),
    );
    const weight = posed.parts.find(({ id }) => id === "counterweight")!;
    const up = AutoMovieGeometryQuaternion.rotateVector(
      weight.transform!.rotation,
      { x: 0, y: 1, z: 0 },
    );
    assert.ok(
      Math.abs(up.x) <= 1e-9 &&
        Math.abs(up.y - 1) <= 1e-9 &&
        Math.abs(up.z) <= 1e-9,
      `arm ${arm}: the counterweight tilts to ${JSON.stringify(up)}`,
    );
  }
});

test("reports a weightless counterweight and an arm turned past its reach", (): void => {
  const weightless = compiler.model.compile(
    AutoMovieArchetypeSiegeEngine.create({
      ...TREBUCHET_INPUTS,
      counterweight: 0,
    }),
  );
  const faults = requireDrawnFaults(weightless);
  assert.ok(
    faults.some(({ segments }) => segments.includes("counterweight")),
  );

  const publication = requireArchetypeFixture(
    compiler.model.compile(
      AutoMovieArchetypeSiegeEngine.create(
        { ...TREBUCHET_INPUTS },
        11,
      ),
    ),
  );
  const reader = requireArchetypeFixture(
    compiler.model.prepare(publication, { tables: ["pose"], sites: [] }),
  );
  const reach: number | undefined = publication.model.affordances.find(
    (site) => site.id === "arm",
  )?.travel;
  assert.ok(reach !== undefined);
  const over = reader.read({ type: "pose", state: { arm: [reach + 1] } });
  requireDrawnFaults(over);
});

test("replaces the counterweight box hinge when pull is crew", (): void => {
  const crew = requireArchetypeFixture(
    compiler.model.compile(
      AutoMovieArchetypeSiegeEngine.create(
        { ...TREBUCHET_INPUTS, pull: "crew", counterweight: 500, cocked: 30 },
        11,
      ),
    ),
  );
  assert.ok(!crew.model.affordances.some(({ id }) => id === "counterweight"));
  assert.ok(crew.model.affordances.some(({ id }) => id === "arm"));
});

test("declares pure part variants", () => {
  const session: AutoMovieCompiler = new AutoMovieCompiler();
  const changes = (root: IAutoMoviePartUse): boolean =>
    requireArchetypeFixture(session.update(A.model("siege-part", root)));
  const make = (params?: AutoMovieArchetypeSiegeEngine.IPartParams): IAutoMoviePartUse =>
    A.use(AutoMovieArchetypeSiegeEngine.part(params));
  try {
    requireArchetypeFixture(session.add(A.model("siege-part", make())));
    assert.equal(changes(make()), false);
    for (const next of [
      () => make({ kind: "trebuchet", sling: "hung", totalKg: 6000 }),
      () => make({ kind: "mangonel", pull: "crew", sling: "folded" }),
    ]) {
      assert.equal(changes(next()), true);
      assert.equal(changes(next()), false);
    }
  } finally {
    session.close();
  }
});
