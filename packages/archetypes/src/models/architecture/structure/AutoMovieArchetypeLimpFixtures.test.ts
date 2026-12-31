import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeHandhold } from "./AutoMovieArchetypeHandhold";
import { AutoMovieArchetypeRopeStanchions } from "./AutoMovieArchetypeRopeStanchions";
import { AutoMovieArchetypeSandbag } from "./AutoMovieArchetypeSandbag";

describe("fixtures that hang or give", (): void => {
  test("a sandbag sags by its control only where its author states how far", (): void => {
    const bag = { length: 0.55, height: 0.14, width: 0.33, edge: 0.04, mass: 22 };
    readPart(AutoMovieArchetypeSandbag.part(bag), (rigid) => {
      rigid.omits("sandbagSag");
    });
    readPart(AutoMovieArchetypeSandbag.part({ ...bag, sag: 0.1 }), (limp) => {
      assert.ok(Math.abs(limp.port("top").at[1] - 0.14) < 1e-6, "straight at rest");
      for (const sag of [0.05, 0.1, 0]) {
        const state = { sandbagSag: sag };
        limp.shifts("top", state, [0, -sag, 0]);
        limp.shifts("edge", state, [0, -sag, 0]);
        limp.shifts("leftEnd", state, [0, 0, 0]);
        limp.shifts("rightEnd", state, [0, 0, 0]);
      }
      limp.refuses({ sandbagSag: 0.101 });
      limp.omits("bend");
      assert.ok(Math.abs(limp.weigh().mass - 22) < 1e-9);
    });
  });

  test("the sandbag mesh bends at the centre and stays fixed at each end", () => {
    const part = AutoMovieArchetypeSandbag.part({ length: 0.55, sag: 0.1 });
    const fixture = openPartFixture({ bag: AutoMovieArchetypePart.use(part, { detail: "high" }) });
    try {
      const { parts } = requireArchetypeFixture(fixture.compiler.parts.appearance("bag"));
      const sections = new Set<number>();
      for (const { geometry } of parts) {
        if (geometry.type !== "mesh") continue;
        const { positions, targets } = geometry.mesh;
        for (const target of targets ?? []) {
          assert.equal(target.positions.length, positions.length);
          for (let i = 0; i < positions.length; i += 3) {
            const x = Math.round(1000 * positions[i]!);
            const drop = target.positions[i + 1]!;
            sections.add(x);
            assert.ok(Math.abs(drop + (x === 0 ? 0.1 : 0)) < 1e-6);
          }
        }
      }
      assert.deepEqual(sections, new Set([-275, 0, 275]));
    } finally {
      fixture.close();
    }
  });

  test("a rope between stanchions anchors at both posts with its stated sag", (): void => {
    const set = {
      length: 1.8,
      height: 1,
      post: 0.07,
      base: 0.37,
      ropeDiameter: 0.04,
      plate: 0.03,
      mass: 20,
      sag: 0.25,
    };
    readPart(AutoMovieArchetypeRopeStanchions.part(set), (stanchions) => {
      for (const [id, x] of [
        ["leftEnd", 0.9 - 0.035],
        ["rightEnd", 0.035 - 0.9],
      ] as const) {
        const end = stanchions.port(id).at;
        assert.ok(Math.abs(end[0] - x) < 1e-3 && Math.abs(end[1] - 0.98) < 1e-6, id);
      }
    });
  });

  test("a strap's loop hangs straight at rest below its overhead rail", (): void => {
    readPart(
      AutoMovieArchetypeHandhold.part({
        kind: "strap",
        sizes: "specimen",
        height: 1.9,
        diameter: 0.035,
        length: 0.5,
        mass: 0.12,
        run: 0.4,
        tape: 0.025,
      }),
      (strap) => {
        assert.ok(Math.abs(strap.port("strap").at[1] - 1.4) < 1e-6, "straight at rest");
      },
    );
  });
});
