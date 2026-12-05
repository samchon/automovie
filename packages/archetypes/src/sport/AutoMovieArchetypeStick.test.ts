import type { IAutoMovieAffordance } from "@automovie/interface";

import {
  archetypeBandSweep,
} from "../../../../test/src/features/internal/archetypeBandSweep";
import {
  archetypeExtent,
} from "../../../../test/src/features/internal/archetypeExtent";
import { assert, test } from "../../../../test/src/support/unit";
import { AutoMovieArchetypeStick } from "../index";

test("sizes equipment within sport rules and places shaft and striking affordances", (): void => {
  /** A millimetre, the tolerance of #3368 for a placed contact. */
  const MM: number = 1e-3;

  const findings: string[] = [];
  function near(what: string, got: number, wanted: number): void {
    if (!(Math.abs(got - wanted) <= MM))
      findings.push(`${what}: ${got}, ${wanted} expected`);
  }

  // The ice hockey stick.
  findings.push(
    ...archetypeBandSweep([
      {
        name: "ice hockey blade height",
        measure: (seed: number): number =>
          archetypeExtent(
            AutoMovieArchetypeStick.create({ kind: "iceHockey" }, seed),
            "y",
            ["blade"],
          ).size,
        minimum: 0.05,
        maximum: 0.076,
        source: "IIHF Rule 10.1",
      },
    ]),
  );
  const hockey: ReturnType<typeof AutoMovieArchetypeStick.create> =
    AutoMovieArchetypeStick.create({ kind: "iceHockey" }, 3);
  near(
    "the ice hockey stick's length",
    archetypeExtent(hockey, "y").high,
    1.63,
  );
  near(
    "the ice hockey blade's length",
    archetypeExtent(hockey, "x", ["blade"]).size,
    0.32,
  );

  // The field hockey stick.
  const field: ReturnType<typeof AutoMovieArchetypeStick.create> =
    AutoMovieArchetypeStick.create({ kind: "fieldHockey" }, 3);
  near(
    "the field hockey stick's length",
    archetypeExtent(field, "y").high,
    1.05,
  );
  for (const axis of ["x", "z"] as const)
    if (!(archetypeExtent(field, axis, ["shaft"]).size <= 0.051 + 1e-9))
      findings.push(
        `the field hockey shaft does not pass the 51 mm ring along ${axis}`,
      );

  // The cricket bat.
  const bat: ReturnType<typeof AutoMovieArchetypeStick.create> =
    AutoMovieArchetypeStick.create({ kind: "cricketBat" }, 3);
  near("the bat's length", archetypeExtent(bat, "y").high, 0.9652);
  near("the bat's width", archetypeExtent(bat, "x", ["blade"]).size, 0.108);
  near("the bat's depth", archetypeExtent(bat, "z", ["blade"]).size, 0.067);
  near(
    "the bat's handle",
    archetypeExtent(bat, "y", ["handle"]).size,
    0.52 * 0.9652,
  );

  // The contacts.
  for (const [name, stick, shaft, end] of [
    ["ice hockey", hockey, "shaft", "blade"],
    ["field hockey", field, "shaft", "head"],
    ["cricket", bat, "handle", "blade"],
  ] as const) {
    const grip: IAutoMovieAffordance = stick.affordance("grip");
    const y: { low: number; high: number; size: number } = archetypeExtent(
      stick,
      "y",
      [shaft],
    );
    near(
      `the ${name} grip's middle`,
      grip.frame.translation.y,
      (y.low + y.high) / 2,
    );
    near(`the ${name} grip's length`, grip.length!, y.size);
    const blade: IAutoMovieAffordance = stick.affordance("blade");
    near(
      `the ${name} face`,
      blade.frame.translation.z,
      archetypeExtent(stick, "z", [end]).high,
    );
  }
  assert.deepEqual(findings, [], "sticks and bats stand at their rules");
});
