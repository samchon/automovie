import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { assertRoundMass } from "../../../internal/test/parts/assertRoundMass";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypePendantLamp } from "./AutoMovieArchetypePendantLamp";

test("hangs a pendant lamp from its hook", () =>
  assertObjectPart(AutoMovieArchetypePendantLamp.part(), { kg: 1.36, foot: -1.778, size: [undefined, 1.778, undefined] }));

test("swings a pendant lamp about its hook to every side", () =>
  readObjects({ lamp: AutoMovieArchetypePendantLamp.part({ cord: 0.999, wall: 0.001 }) }, ({ site }) => {
    // The light hangs one metre under the hook.
    const [half, long]: readonly [number, number] = [0.5, Math.sqrt(3) / 2];
    const light = (values: Readonly<Record<string, number>>) => site("lamp", "light", values);
    assertTriple(light({}).at, [0, -1, 0], "light at rest");
    assertTriple(light({}).out, [0, -1, 0], "way of the light");
    assertTriple(light({ swing: 30 }).at, [0, -long, -half], "back");
    assertTriple(light({ swing: -30 }).at, [0, -long, half], "front");
    assertTriple(light({ swingSide: 30 }).at, [half, -long, 0], "left");
    assertTriple(light({ swing: 30, swingSide: 30 }).at, [half, -0.75, -long / 2], "both");
    assertTriple(site("lamp", "hook", { swing: 30 }).at, [0, 0, 0], "hook");
    assertTriple(site("lamp", "grip").at, [-0.19, -0.999 - 0.2794 * 0.95, 0], "rim");
  }));

test("weighs an author's own pendant lamp by its cord and its thin shade", () =>
  readObjects(
    { small: AutoMovieArchetypePendantLamp.part({ height: 0.2, shade: 0.3, cord: 0.5, wire: 0.008, wall: 0.002 }) },
    ({ weigh }) =>
      assertRoundMass(
        weigh("small").mass,
        Math.PI *
          (925 * 0.004 ** 2 * 0.5 +
            2712 * ((0.15 ** 2 - 0.148 ** 2) * 0.2 + 0.148 ** 2 * 0.002)),
      ),
  ));
