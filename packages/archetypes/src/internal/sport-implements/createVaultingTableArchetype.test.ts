import { archetypeBandSweep } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeBandSweep";
import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieArchetypeRefusal } from "../../core/AutoMovieArchetypeRefusal";
import { createVaultingTableArchetype } from "./createVaultingTableArchetype";

/** The FIG apparatus norms as Wikipedia's Vault (gymnastics) gives them, metres, each to 1 cm: the men's and women's heights, the length and the width. */
const HEIGHT = { men: [1.34, 1.36], women: [1.24, 1.26] } satisfies Record<string, [number, number]>;
const LENGTH: readonly [number, number] = [1.19, 1.21];
const WIDTH: readonly [number, number] = [0.89, 0.91];
const KINDS = ["men", "women"] satisfies ("men" | "women")[];

describe("createVaultingTableArchetype", (): void => {
  test("draws each table's height, length and width across the norms' bands", (): void => {
    assert.deepEqual(
      archetypeBandSweep(
        KINDS.flatMap((kind) => [
          {
            name: `${kind}'s table height`,
            minimum: HEIGHT[kind][0],
            maximum: HEIGHT[kind][1],
            source: "FIG apparatus norms",
            measure: (s: number): number => archetypeExtent(createVaultingTableArchetype({ kind }, s), "y").high,
          },
          {
            name: `${kind}'s table length`,
            minimum: LENGTH[0],
            maximum: LENGTH[1],
            source: "FIG apparatus norms",
            measure: (s: number): number => archetypeExtent(createVaultingTableArchetype({ kind }, s), "z", ["top"]).size,
          },
          {
            name: `${kind}'s table width`,
            minimum: WIDTH[0],
            maximum: WIDTH[1],
            source: "FIG apparatus norms",
            measure: (s: number): number => archetypeExtent(createVaultingTableArchetype({ kind }, s), "x", ["top"]).size,
          },
        ]),
      ),
      [],
    );
  });

  test("stands the base on the floor and joins base, column and top without gaps", (): void => {
    const table = createVaultingTableArchetype({ kind: "women" }, 2);
    assert.equal(archetypeExtent(table, "y", ["base"]).low, 0);
    assert(Math.abs(archetypeExtent(table, "y", ["column"]).low - archetypeExtent(table, "y", ["base"]).high) <= 1e-12);
    assert(Math.abs(archetypeExtent(table, "y", ["column"]).high - archetypeExtent(table, "y", ["top"]).low) <= 1e-12);
  });

  test("lays the vaulting surface over the whole top", (): void => {
    const table = createVaultingTableArchetype({ kind: "men" }, 2);
    const surface = table.affordance("surface");
    assert(Math.abs(surface.frame.translation.y - archetypeExtent(table, "y").high) <= 1e-12);
    assert(surface.width !== undefined && Math.abs(surface.width - archetypeExtent(table, "x", ["top"]).size) <= 1e-12);
    assert(surface.depth !== undefined && Math.abs(surface.depth - archetypeExtent(table, "z", ["top"]).size) <= 1e-12);
  });

  test("refuses a women's table at the men's height", (): void => {
    assert.throws((): unknown => createVaultingTableArchetype({ kind: "women", height: 1.35 }, 1), AutoMovieArchetypeRefusal);
  });
});
