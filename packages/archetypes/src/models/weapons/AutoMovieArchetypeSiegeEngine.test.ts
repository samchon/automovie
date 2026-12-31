import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { requireDrawnFaults } from "../../executable/cases/internal/requireDrawnFaults";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypePart } from "../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeSiegeEngine } from "./AutoMovieArchetypeSiegeEngine";

const compiler = new AutoMovieCompiler({ capacity: 64 * 1024 * 1024 });
afterAll(() => compiler.close());

test("raises the pouch from the cocked arm to the release, and the counterweight's coupled hinge keeps it plumb", (): void => {
  const trebuchet = AutoMovieArchetypeSiegeEngine.part({ kind: "trebuchet" });
  const publication = requireArchetypeFixture(
    compiler.model.compile(AutoMovieArchetypePart.model("trebuchet", AutoMovieArchetypePart.use(trebuchet, { seed: 11 }))),
  );
  const reader = requireArchetypeFixture(
    compiler.model.prepare(publication, { tables: ["pose"], sites: [] }),
  );
  const [lowArm, highArm] = reader.joints.find(({ id }) => id === "arm")!.axes[0]!.range!;
  const release: number = 90;
  const pinTravel = reader.joints.find(({ id }) => id === "pin")!.axes[0]!.range![1]!;
  readObjects({ trebuchet }, ({ site, compiler: partsCompiler }) => {
    assert.ok(
      site("trebuchet", "pouch", { pin: pinTravel, arm: release }).at[1] >
        site("trebuchet", "pouch", { pin: pinTravel, arm: lowArm }).at[1],
    );
    const partReader = requireArchetypeFixture(
      partsCompiler.parts.prepare("trebuchet", {
        ports: [],
        controls: ["pin", "arm", "counterweight"],
      }),
    );
    try {
      for (const arm of [lowArm, release, highArm]) {
        const posed = requireArchetypeFixture(
          partReader.pose({ pin: pinTravel, arm }),
        );
        // Counterweight hinge turns equal and opposite to the throwing arm, keeping the box plumb.
        assert.ok(
          Math.abs(posed.values.counterweight! + arm) <= 1e-9,
          `arm ${arm}: counterweight stays plumb`,
        );
      }
    } finally {
      partReader.close();
    }
  });
  assertPartDualDetail({ trebuchet });
});

test("reports an arm turned past its reach", (): void => {
  const publication = requireArchetypeFixture(
    compiler.model.compile(
      AutoMovieArchetypePart.model("trebuchet-reach", AutoMovieArchetypePart.use(AutoMovieArchetypeSiegeEngine.part({ kind: "trebuchet" }), { seed: 11 })),
    ),
  );
  const reader = requireArchetypeFixture(
    compiler.model.prepare(publication, { tables: ["pose"], sites: [] }),
  );
  const reach: number = reader.joints.find(({ id }) => id === "arm")!.axes[0]!.range![1]!;
  const over = reader.read({ type: "pose", state: { arm: [reach + 1] } });
  requireDrawnFaults(over);
});

test("replaces the counterweight box hinge when pull is crew", (): void => {
  const mangonel = AutoMovieArchetypeSiegeEngine.part({
    kind: "mangonel",
    pull: "crew",
    cocked: 30,
  });
  const crew = requireArchetypeFixture(
    compiler.model.compile(AutoMovieArchetypePart.model("crew-siege", AutoMovieArchetypePart.use(mangonel, { seed: 11 }))),
  );
  const reader = requireArchetypeFixture(
    compiler.model.prepare(crew, { tables: ["pose"], sites: [] }),
  );
  assert.ok(!reader.joints.some(({ id }) => id === "counterweight"));
  assert.ok(reader.joints.some(({ id }) => id === "arm"));
  assertPartDualDetail({ mangonel });
});

test("declares pure part variants", () => {
  const session: AutoMovieCompiler = new AutoMovieCompiler();
  const changes = (root: IAutoMoviePartUse): boolean =>
    requireArchetypeFixture(session.update(AutoMovieArchetypePart.model("siege-part", root)));
  const make = (params?: AutoMovieArchetypeSiegeEngine.IPartParams): IAutoMoviePartUse =>
    AutoMovieArchetypePart.use(AutoMovieArchetypeSiegeEngine.part(params));
  try {
    requireArchetypeFixture(session.add(AutoMovieArchetypePart.model("siege-part", make())));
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
