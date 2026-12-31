import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeDeskMonitor } from "./AutoMovieArchetypeDeskMonitor";

const { single, dualStand } = AutoMovieArchetypeDeskMonitor.REFERENCE;

const monitor = (
  kind: AutoMovieArchetypeDeskMonitor.Kind,
  dimensions: Partial<Record<AutoMovieArchetypeDeskMonitor.Dimension, number>>,
): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeDeskMonitor.create({
    kind,
    ...dimensions,
  });

const compiles = (declaration: IAutoMovieModelDeclaration): boolean =>
  archetypeFamilyCompiler.model.compile(declaration).success;

describe("AutoMovieArchetypeDeskMonitor", (): void => {
  test("builds each kind from its reference layout", (): void => {
    assert.ok(compiles(monitor("single", single)));
    assert.ok(compiles(monitor("dualStand", dualStand)));
  });

  test("keeps each screen, grip, button and inlet on its own panel beyond the named pair", () => {
    const options = { kind: "dualStand", ...dualStand, panels: 4, screenGap: 0.03 } as const;
    const whole = prepareArchetype(AutoMovieArchetypeDeskMonitor.create(options));
    readObjects({ stand: AutoMovieArchetypeDeskMonitor.part(options) }, ({ site, port }) => {
      // Four 550 mm displays, on 580 mm centres. Buttons sit 192.5 mm left of centre.
      for (const [number, x] of [[3, -0.29], [4, -0.87]] as const) {
        for (const [stem, partStem] of [
          ["face", "face"], ["bezelGrip", "bezelGrip"],
          ["powerButton", "powerButtonPush"], ["powerInlet", "powerInlet"],
        ] as const) {
          const control = `${stem}${number}` as const;
          const name = `${partStem}${number}` as const;
          const expected = stem === "powerButton" ? x + 0.1925 : x;
          assertNear(whole.site(control).x, expected, control);
          assertNear(site("stand", name).at[0], expected, name);
        }
        assertNear(port("stand", `powerInlet${number}`, { height: 0.1 }).at[1], 0.293, "raised socket");
      }
    });
  });

  test("reports a gap between screens on a single panel", (): void => {
    assert.ok(!compiles(monitor("single", dualStand)));
  });

  test("reports a pair without its gap", (): void => {
    assert.ok(!compiles(monitor("dualStand", single)));
  });
});
