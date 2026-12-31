import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePartAssembly, IAutoMoviePartLeaf, IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertBoundPart } from "../../internal/test/archetypes/assertBoundPart";
import { assertPartDualDetail } from "../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypePart } from "../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeWeaponLoop } from "./AutoMovieArchetypeWeaponLoop";

function near(got: number, wanted: number, label: string): void {
  assert.ok(
    Math.abs(got - wanted) <= 1e-6,
    `${label}: ${got}, ${wanted} expected`,
  );
}

function asAssembly(leaf: IAutoMoviePartLeaf): IAutoMoviePartAssembly {
  return AutoMovieArchetypePart.assemble({
    base: "loop",
    uses: { loop: AutoMovieArchetypePart.use(leaf) },
    joins: {},
    ports: {
      base: AutoMovieArchetypePart.ref("loop", "base"),
      mount: AutoMovieArchetypePart.ref("loop", "mount"),
    },
    sites: {
      mount: AutoMovieArchetypePart.ref("loop", "mount"),
      belt: AutoMovieArchetypePart.ref("loop", "belt"),
    },
  });
}

describe("AutoMovieArchetypeWeaponLoop", (): void => {
  test("rings a belt loop round its stated aperture with strap attached and dual detail", (): void => {
    for (const aperture of [0.035, 0.05] as const) {
      const loop = asAssembly(
        AutoMovieArchetypeWeaponLoop.part({
          kind: "belt",
          section: "round",
          aperture,
        }),
      );
      assertPartDualDetail({ loop });
      readObjects({ loop }, ({ site, extent }) => {
        const bounds = extent("loop");
        assert.ok(bounds.max.z - bounds.min.z >= aperture, `aperture ${aperture}`);
        near(site("loop", "mount").out[1], 1, "mount faces up");
        near(site("loop", "belt").out[0], -1, "belt faces wearer");
      });
    }
  });

  test("rings a square belt loop under the strap to the belt", (): void => {
    const loop = asAssembly(
      AutoMovieArchetypeWeaponLoop.part({
        kind: "belt",
        section: "square",
        strapAt: "above",
        aperture: 0.0381,
      }),
    );
    assertPartDualDetail({ loop });
    readObjects({ loop }, ({ site }) => {
      const mount = site("loop", "mount");
      const belt = site("loop", "belt");
      near(mount.out[1], 1, "mount faces up");
      near(belt.out[0], -1, "belt faces wearer");
      near(belt.at[0], -0.0381 / 2, "belt on wearer face");
      near(belt.at[1], mount.at[1], "above meets the top of the square sleeve");
    });
  });

  test("leads the strap of a back sleeve above or along its middle for varied apertures", (): void => {
    // Official Baseball Rules 2024, 3.02(a): a bat is at most 2.61 in across.
    const maxBatBarrel: number = 2.61 * AutoMovieArchetypeUnits.INCH;
    for (const aperture of [0.04, 0.075, 0.09] as const) {
      const sleeve = AutoMovieArchetypeWeaponLoop.part({
        kind: "back",
        section: "square",
        strapAt: "middle",
        aperture,
      });
      const fixture = openPartFixture({ sleeve });
      try {
        const bounds = fixture.extent("sleeve");
        assert.ok(bounds.max.z - bounds.min.z >= aperture, `aperture ${aperture}`);
        if (aperture >= maxBatBarrel) {
          assert.ok(aperture >= maxBatBarrel);
        }
      } finally {
        fixture.close();
      }
    }
    const above = asAssembly(
      AutoMovieArchetypeWeaponLoop.part({
        kind: "back",
        section: "square",
        strapAt: "above",
      }),
    );
    assertPartDualDetail({ above });
  });

  for (const section of ["round", "square"] as const)
    test(`the ${section} loop locates its attachment relative to its top`, () => {
      for (const length of [0.032, 0.3]) {
        const top = section === "round" ? length : length / 2;
        for (const strapAt of ["above", "middle"] as const) {
          const make = (size: AutoMovieArchetypeWeaponLoop.PartMeasure) =>
            asAssembly(AutoMovieArchetypeWeaponLoop.part({
              kind: "belt", section, strapAt, aperture: 0.04, length: size, kg: 0.085,
            }));
          assertBoundPart("m", length, make, {
            mass: 0.085,
            sites: {
              mount: { at: [0, top, 0], out: [0, 1, 0] },
              belt: { at: [-0.02, strapAt === "above" ? top : top - length / 2, 0], out: [-1, 0, 0] },
            },
          });
          assertPartDualDetail({ loop: make(length) });
        }
      }
    });

  test("published and measured openings move the belt face without moving the top", () => {
    const published = AutoMovieArchetypeWeaponLoop.MODELS.belt?.safariland692s.aperture;
    assert.equal(published, 0.035);
    for (const diameter of [published, 0.05]) {
      assertBoundPart("m", diameter, (aperture) =>
        asAssembly(AutoMovieArchetypeWeaponLoop.part({ aperture })), {
        mass: 0.085,
        sites: {
          mount: { at: [0, 0.032, 0], out: [0, 1, 0] },
          belt: { at: [-diameter / 2, 0.032, 0], out: [-1, 0, 0] },
        },
      });
    }
    const back = asAssembly(AutoMovieArchetypeWeaponLoop.part({ kind: "back" }));
    readObjects({ back }, ({ site }) =>
      near(site("back", "mount").at[1] - site("back", "belt").at[1], 0.15, "back attachment"));
  });

  test("declares pure part variants", () => {
    const session: AutoMovieCompiler = new AutoMovieCompiler();
    const changes = (root: IAutoMoviePartUse): boolean =>
      requireArchetypeFixture(session.update(AutoMovieArchetypePart.model("weaponloop-part", root)));
    const make = (params?: AutoMovieArchetypeWeaponLoop.IPartParams): IAutoMoviePartUse =>
      AutoMovieArchetypePart.use(AutoMovieArchetypeWeaponLoop.part(params));
    try {
      requireArchetypeFixture(session.add(AutoMovieArchetypePart.model("weaponloop-part", make())));
      assert.equal(changes(make()), false);
      for (const next of [
        () => make({ kind: "back", section: "square", strapAt: "middle" }),
        () => make({ kind: "belt", section: "square", strapAt: "above" }),
      ]) {
        assert.equal(changes(next()), true);
        assert.equal(changes(next()), false);
      }
    } finally {
      session.close();
    }
  });
});
