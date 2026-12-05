import type {
  IAutoMovieAffordance,
  IAutoMovieVector3,
} from "@automovie/interface";

import {
  archetypeBandSweep,
} from "../../../../test/src/features/internal/archetypeBandSweep";
import {
  archetypeExtent,
} from "../../../../test/src/features/internal/archetypeExtent";
import { assert, test } from "../../../../test/src/support/unit";
import { AutoMovieArchetypeHighJump } from "../index";

test("the pole vault kind of the jump apparatus has its box sunk where the rules put it", (): void => {
  /** The World Athletics rules. */
  const WA: string = "World Athletics Technical Rules 2020";

  function vault(
    seed: number,
  ): ReturnType<typeof AutoMovieArchetypeHighJump.create> {
    return AutoMovieArchetypeHighJump.create({ kind: "poleVault" }, seed);
  }
  function row(
    name: string,
    minimum: number,
    maximum: number,
    source: string,
    measure: (seed: number) => number,
  ): archetypeBandSweep.IRow {
    return {
      name,
      minimum,
      maximum,
      source,
      measure,
      tolerance: 1e-9,
    };
  }

  // The bands.
  const findings: string[] = archetypeBandSweep([
    row(
      "crossbar length",
      4.48,
      4.52,
      `${WA} 26.7`,
      (s: number): number => archetypeExtent(vault(s), "x", ["crossbar"]).size,
    ),
    row(
      "crossbar height",
      2,
      6.3,
      "a setting",
      (s: number): number => archetypeExtent(vault(s), "y", ["crossbar"]).high,
    ),
    row("peg span", 4.28, 4.37, `${WA} 28.10`, (s: number): number => {
      const v: ReturnType<typeof AutoMovieArchetypeHighJump.create> = vault(s);
      return (
        archetypeExtent(v, "x", ["arm-left"]).low -
        archetypeExtent(v, "x", ["arm-right"]).high
      );
    }),
    row(
      "bar beyond the zero line",
      0,
      0.8,
      `${WA} Figure (c) TR28`,
      (s: number): number => vault(s).affordance("bar").frame.translation.z,
    ),
  ]);

  // The box.
  const v: ReturnType<typeof AutoMovieArchetypeHighJump.create> = vault(3);
  const socket: IAutoMovieVector3 = v.affordance("box").frame.translation;
  if (Math.abs(socket.y + 0.2) > 1e-9)
    findings.push(`the box's socket stands ${socket.y} m, -0.2 m expected`);
  const board: number = Math.hypot(socket.y, socket.z);
  if (Math.abs(board - 0.224) > 1e-3)
    findings.push(`the stop board runs ${board} m, 0.224 m expected`);

  // The standards.
  const bar: { low: number; high: number } = archetypeExtent(v, "x", [
    "crossbar",
  ]);
  if (
    !(
      archetypeExtent(v, "x", ["upright-left"]).low > bar.high &&
      archetypeExtent(v, "x", ["upright-right"]).high < bar.low
    )
  )
    findings.push("a standard stands through the bar's end");
  for (const id of ["upright-left", "upright-right"])
    if (Math.abs(archetypeExtent(v, "y", [id]).low) > 1e-3)
      findings.push(`the ${id}'s foot is off the runway`);

  // The contacts, and the high jump unchanged.
  function ids(
    archetype: ReturnType<typeof AutoMovieArchetypeHighJump.create>,
  ): string {
    return archetype.affordances
      .map((a: IAutoMovieAffordance): string => `${a.id}:${a.kind}`)
      .sort((a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0))
      .join(",");
  }
  if (ids(v) !== "bar:bar,box:socket")
    findings.push(`the pole vault declares ${ids(v)}`);
  const high: ReturnType<typeof AutoMovieArchetypeHighJump.create> =
    AutoMovieArchetypeHighJump.create({}, 3);
  if (ids(high) !== "bar:bar")
    findings.push(`the high jump declares ${ids(high)}`);
  if (archetypeExtent(high, "y").low < -1e-9)
    findings.push("the high jump has a part below the floor");
  assert.deepEqual(
    findings,
    [],
    "the pole vault's box, bar and standards follow the rules",
  );
});
