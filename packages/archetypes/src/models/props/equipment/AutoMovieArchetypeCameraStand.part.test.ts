import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeCameraStand as Stand } from "./AutoMovieArchetypeCameraStand";

// A foot of 6.3 mm radius stands 300 mm out, and one leg points to `-Z`. The clamp of 116 mm
// stands on the head at 1.114 m, and the ring of 355 mm there too. The flat sectors of the rounds
// leave at most 0.1 mm of a foot and 2.7 mm of the ring.
test.each([
  ["tripod", 1.2, 1.23, 1e-3],
  ["ringLightStand", 1.6, 1.469, 3e-3],
] as const)("stands the camera stand %s on its feet and moves it to every limit", (kind, kg, height, tolerance) =>
  assertObjectPart(Stand.part({ kind }), {
    kg,
    size: [2 * (0.3 * Math.sin(Math.PI / 3) + 0.0063), height, 0.45 + 2 * 0.0063],
    tolerance,
    bare: ["clampOpening"],
  }));

test("raises, pans and tilts the clamp of the camera stand one after another", () =>
  readObjects({ stand: Stand.part() }, ({ site }) => {
    // The jaw's top is 22 mm over the head's middle, which stands at 1.1 m.
    assertTriple(site("stand", "mount").at, [0, 1.122, 0], "clamp at rest");
    assertTriple(site("stand", "mount", { height: 0.2 }).at, [0, 1.322, 0], "clamp raised");
    const turned = { height: 0.2, pan: 90, tilt: 30 };
    const [lean, rise] = [Math.sin(Math.PI / 6), Math.cos(Math.PI / 6)];
    const mount = site("stand", "mount", turned);
    assertTriple(mount.at, [0.022 * lean, 1.3 + 0.022 * rise, 0], "clamp turned");
    assertTriple(mount.out, [lean, rise, 0], "it nods to the way it faces");
    const lens = site("stand", "lensTarget", turned);
    assertTriple(lens.at, [0.052 * lean, 1.3 + 0.052 * rise, 0], "lens turned");
    assertTriple(lens.out, [rise, -lean, 0], "it looks down to `+X`");
    // The collar's grip and the switch stand on the sleeve, which nothing moves.
    assertTriple(site("stand", "heightCollar", turned).at, [0, 0.725, 0], "collar stays");
    assertTriple(site("stand", "powerSwitch", turned).at, [0, 0.58875, 0.0213], "switch stays");
    assertTriple(
      site("stand", "powerSwitch", { powerSwitch: 0.001 }).at,
      [0, 0.58875, 0.0203],
      "switch pressed",
    );
  }));

test("folds and shortens each leg of the camera stand apart from the others", () =>
  readObjects({ stand: Stand.part() }, ({ site }) => {
    // The pivot is 350 mm high and 28 mm out, and the middle of the foot 6.3 mm high.
    const [out, down] = [0.272, 0.3437];
    const angle: number = (38 * Math.PI) / 180;
    const folded = 0.028 + out * Math.cos(angle) - 0.35 * Math.sin(angle);
    const low = 0.35 - 0.35 * Math.cos(angle) - out * Math.sin(angle);
    const share: number = 0.14 / Math.hypot(out, down);
    const [side, front] = [0.3 * Math.sin(Math.PI / 3), 0.15];
    const feet = [[0, 0, -0.3], [-side, 0, front], [side, 0, front]] as const;
    for (const [index, at] of feet.entries()) {
      const name = `foot${index}`;
      const rest = site("stand", name);
      assertTriple(rest.at, at, `${name} at rest`);
      assertTriple(rest.out, [0, -1, 0], `${name} bears on the ground`);
      for (const other of [0, 1, 2]) {
        const [fold, push] = [
          site("stand", name, { [`legFold${other}`]: 38 }).at,
          site("stand", name, { [`legSection${other}`]: 0.4 * 0.35 }).at,
        ];
        /** The foot at another distance from the axis and another height. */
        const moved = (away: number, height: number) =>
          other === index
            ? ([(at[0] * away) / 0.3, height, (at[2] * away) / 0.3] as const)
            : at;
        assertTriple(fold, moved(folded, low), `${name} while leg ${other} folds in`);
        assertTriple(
          push,
          moved(0.3 - share * out, share * down),
          `${name} while leg ${other} is pushed in`,
        );
      }
    }
  }));
