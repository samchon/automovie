import type { IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";

import { assertTriple } from "../archetypes/assertTriple";
import { readObjects } from "./readObjects";

/**
 * Check that controls without an end, such as the pegs of an instrument, turn one by one.
 *
 * Each goes a quarter turn about its own axis in place, while every other one stays.
 *
 * @param part The object.
 * @param controls The names of its endless controls, all of them.
 */
export function assertTurnsAlone(
  part: IAutoMoviePartAssembly,
  controls: readonly string[],
): void {
  // A draw may forward controls from a nested mechanism. Count even unexported hinges.
  const endless = (assembly: IAutoMoviePartAssembly): string[] => [
    ...Object.entries(assembly.joins).flatMap(([name, join]) =>
      join.type === "hinge" && join.range === "endless" ? [name] : [],
    ),
    ...Object.values(assembly.uses).flatMap(({ part: child }) =>
      child.type === "assembly" ? endless(child) : [],
    ),
  ];
  assert.deepEqual(endless(part).sort(), [...controls].sort());
  readObjects({ object: part }, ({ port }) => {
    for (const control of controls)
      for (const other of controls) {
        const rest = port("object", `joint:${other}`);
        const turned = port("object", `joint:${other}`, { [control]: 90 });
        assertTriple(turned.at, rest.at, `${other} by ${control} stays in place`);
        assertTriple(turned.out, rest.out, `the axis of ${other} by ${control}`);
        const [x, y, z] = rest.along;
        const alike: number = x * turned.along[0] + y * turned.along[1] + z * turned.along[2];
        assert.ok(
          Math.abs(alike - (other === control ? 0 : 1)) <= 1e-9,
          `${other} turns by ${control}: ${alike}`,
        );
      }
  });
}
