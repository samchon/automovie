import type { IAutoMovieAffordance } from "@automovie/interface";

import {
  archetypeBandSweep,
} from "../../../../test/src/features/internal/archetypeBandSweep";
import {
  archetypeExtent,
} from "../../../../test/src/features/internal/archetypeExtent";
import { assert, test } from "../../../../test/src/support/unit";
import { AutoMovieArchetypeBall, AutoMovieArchetypeUnits } from "../index";

test("matches regulation sports-ball sizes and their middle grips", (): void => {
  /** A millimetre, the tolerance of #3368 for a placed contact. */
  const MM: number = 1e-3;

  const findings: string[] = [];
  function size(
    kind: AutoMovieArchetypeBall.Kind,
    axis: "x" | "y" | "z",
    minimum: number,
    maximum: number,
    source: string,
  ): archetypeBandSweep.IRow {
    return {
      name: `${kind} along ${axis}`,
      measure: (seed: number): number =>
        archetypeExtent(AutoMovieArchetypeBall.create({ kind }, seed), axis)
          .size,
      minimum,
      maximum,
      source,
    };
  }

  // to 3. The sizes.
  findings.push(
    ...archetypeBandSweep([
      size("cricket", "x", 0.224 / Math.PI, 0.229 / Math.PI, "MCC Law 4"),
      size(
        "bowling",
        "y",
        8.5 * AutoMovieArchetypeUnits.INCH,
        8.595 * AutoMovieArchetypeUnits.INCH,
        "USBC",
      ),
      size("rugby", "x", 0.28, 0.3, "World Rugby Law 2"),
      size("rugby", "z", 0.58 / Math.PI, 0.62 / Math.PI, "World Rugby Law 2"),
      size(
        "americanFootball",
        "x",
        11 * AutoMovieArchetypeUnits.INCH,
        11.25 * AutoMovieArchetypeUnits.INCH,
        "NFL Rule 2",
      ),
      size(
        "americanFootball",
        "y",
        (21 * AutoMovieArchetypeUnits.INCH) / Math.PI,
        (21.25 * AutoMovieArchetypeUnits.INCH) / Math.PI,
        "NFL Rule 2",
      ),
    ]),
  );
  const puck: ReturnType<typeof AutoMovieArchetypeBall.create> =
    AutoMovieArchetypeBall.create({ kind: "puck" }, 3);
  if (!(Math.abs(archetypeExtent(puck, "x").size - 0.076) <= MM))
    findings.push("the puck is not 7.6 cm across");
  if (!(Math.abs(archetypeExtent(puck, "y").size - 0.025) <= MM))
    findings.push("the puck is not 2.5 cm thick and flat");

  // The contacts.
  for (const kind of [
    "cricket",
    "bowling",
    "rugby",
    "americanFootball",
    "puck",
  ] as const)
    for (const seed of [0, 12]) {
      const ball: ReturnType<typeof AutoMovieArchetypeBall.create> =
        AutoMovieArchetypeBall.create({ kind }, seed);
      const y: { low: number; high: number; size: number } = archetypeExtent(
        ball,
        "y",
      );
      const grip: IAutoMovieAffordance = ball.affordance("grip");
      if (
        !(
          Math.abs(grip.frame.translation.y - (y.low + y.high) / 2) <= MM &&
          Math.abs(grip.aperture! - y.size) <= MM &&
          Math.abs(y.low) <= MM &&
          Math.abs(ball.affordance("top").frame.translation.y - y.high) <= MM
        )
      )
        findings.push(`${kind} ${seed}: its grip or top is off the ball`);
    }
  assert.deepEqual(findings, [], "the new balls are their rules' sizes");
});
