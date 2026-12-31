import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeLaptop } from "./AutoMovieArchetypeLaptop";

// Apple's specifications 122209 and 122210, metres and kilograms.
test.each([
  ["air13", 0.3041, 0.215, 0.0113, 1.24],
  ["air15", 0.3404, 0.2376, 0.0115, 1.51],
] as const)("lays the shut laptop %s at its maker's size and mass", (model, width, depth, height, kg) =>
  readObjects({ laptop: AutoMovieArchetypeLaptop.part({ model }) }, ({ extent, weigh }) => {
    const { min, max } = extent("laptop");
    assertTriple([max.x - min.x, max.y - min.y, max.z - min.z], [width, height, depth], "size");
    assert.ok(Math.abs(min.y) <= 1e-9 && Math.abs(weigh("laptop").mass - kg) <= 1e-9);
  }));

test("the margin sets the power key while the hinge stops at the stated opening", () => {
  const laptop = AutoMovieArchetypeLaptop.part({ margin: 0.01, opening: 90 });
  readObjects({ laptop }, ({ site }) => {
    const open = { hinge: 90 };
    assertTriple(site("laptop", "face", open).at, [0, 0.1128, -0.1075], "upright display");
    assertTriple(site("laptop", "powerButtonPush", open).at, [0.14705, 0.0053, -0.0975], "power key");
    assertTriple(site("laptop", "powerButtonPush", { ...open, powerButton: 0.001 }).at,
      [0.14705, 0.0043, -0.0975], "independent key travel");
  });
  readPart(laptop, (part) => part.refuses({ hinge: 91 }));
});

test("lifts the display and its grips on the lid of a laptop and leaves the keys", () => {
  const palmRest = { depth: 0.1, trackpadWidth: 0.12, trackpadDepth: 0.08 };
  readObjects({ laptop: AutoMovieArchetypeLaptop.part({ palmRest }) }, ({ site }) => {
    // The deck is 5.3 mm high, and the lid of 6 mm turns about its rear top edge.
    const open = { hinge: 90 };
    for (const [name, shut, shutOut, at, out] of [
      ["face", [0, 0.0053, 0], [0, -1, 0], [0, 0.1128, -0.1075], [0, 0, 1]],
      ["lid", [0, 0.0083, 0.1075], [0, -1, 0], [0, 0.2203, -0.1105], [0, 0, 1]],
      ["lidGrip", [0, 0.0083, 0.1075], [0, 0, 1], [0, 0.2203, -0.1105], [0, 1, 0]],
    ] as const) {
      const [rest, turned] = [site("laptop", name), site("laptop", name, open)];
      assertTriple(rest.at, shut, `${name} shut`);
      assertTriple(rest.out, shutOut, `${name} looks shut`);
      assertTriple(turned.at, at, `${name} open`);
      assertTriple(turned.out, out, `${name} looks open`);
      assertTriple(turned.along, [1, 0, 0], `${name} reads along the keys`);
    }
    // The strip of the trackpad lies between the margin of 8 mm and the last row.
    const home: number = 0.1075 - 0.008 - 0.1 - 2.5 * 0.01905;
    assertTriple(site("laptop", "a", open).at, [-5.25 * 0.01905, 0.0053, home], "A stays");
    assertTriple(site("laptop", "trackpad", open).at, [0, 0.0053, 0.0495], "trackpad stays");
    // Between the margin and the trackpad the left palm has 84.05 mm.
    assertTriple(
      site("laptop", "palmRestSteady").at,
      [-0.06 - 0.5 * 0.08405, 0.0053, 0.0495],
      "left palm",
    );
    const power = [0.14805, 0.0053, -0.0995] as const;
    assertTriple(site("laptop", "powerButtonPush").at, power, "power key flush");
    assertTriple(
      site("laptop", "powerButtonPush", { powerButton: 0.00106 }).at,
      [power[0], 0.00424, power[2]],
      "power key pressed",
    );
  });
});
