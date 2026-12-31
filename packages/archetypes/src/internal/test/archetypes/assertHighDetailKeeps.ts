import { AutoMovieGeometryModel } from "@automovie/geometry";
import type { IAutoMovieModel, IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { IPartFixture } from "./IPartFixture";
import { assertDrawnExtent } from "./assertDrawnExtent";
import { openPartFixture } from "./openPartFixture";
import { requireArchetypeFixture } from "./requireArchetypeFixture";
import { tallyPartColors } from "./tallyPartColors";

/**
 * Draw each part plain and in high detail: its weight and places are the same, it is drawn as
 * large to within 3 percent of its size, and every plain piece states its color.
 *
 * @param absent The public ports that the inputs of each part leave out, by its name, as the test
 *   works them out. Neither detail may have one of them, and both must have every other port.
 */
export function assertHighDetailKeeps(
  parts: Readonly<Record<string, IAutoMoviePartAssembly>>,
  inspect?: (fixture: IPartFixture, name: string, appearance: IAutoMovieModel) => void,
  absent: Readonly<Record<string, readonly string[]>> = {},
): void {
  const entries = Object.entries(parts);
  const expanded = new Map(entries.map(([name, assembly]) => [
    name,
    AutoMovieGeometryModel.expandPartGroups(assembly, (finding) => assert.fail(JSON.stringify(finding))),
  ] as const));
  for (const [name, left] of Object.entries(absent))
    for (const port of left)
      assert.ok(Object.hasOwn(expanded.get(name)?.ports ?? {}, port), `${name} declares no port ${port}`);
  const fixture: IPartFixture = openPartFixture(
    Object.fromEntries(
      entries.flatMap(([name, part]) => [
        [name, AutoMovieArchetypePart.use(part)],
        [`${name}/high`, AutoMovieArchetypePart.use(part, { detail: "high" })],
      ]),
    ),
  );
  try {
    const misses: string[] = [];
    for (const [name, part] of expanded) {
      assert.deepEqual(fixture.weigh(`${name}/high`), fixture.weigh(name), name);
      const sites = fixture.sites(name);
      assert.deepEqual(fixture.sites(`${name}/high`), sites, `${name} sites`);
      const left = absent[name] ?? [];
      if (left.length)
        for (const id of [name, `${name}/high`]) {
          const refused = fixture.compiler.parts.prepare(id, { ports: left, controls: [] });
          assert.deepEqual(
            refused.success ? [] : refused.errors.map(({ reason }) => reason),
            left.map((port) => `Unknown public port "${port}" on model "${id}".`),
            `${id} has a port that its inputs leave out`,
          );
        }
      const ports = Object.entries(part.ports ?? {}).flatMap(([port, ref]) => {
        if (left.includes(port)) return [];
        if (!("each" in ref) || ref.each !== "copy") return [port];
        const copies = sites.filter((site) => site.startsWith(port));
        assert.ok(copies.length, `${name} lacks copies of ${port}`);
        return copies;
      });
      const places = (id: string) => {
        const reader = requireArchetypeFixture(fixture.compiler.parts.prepare(id, { ports, controls: [] }));
        try {
          return requireArchetypeFixture(reader.pose({})).ports;
        } finally {
          reader.close();
        }
      };
      if (ports.length) assert.deepEqual(places(`${name}/high`), places(name), `${name} ports`);
      const { appearance } = assertDrawnExtent(fixture, name, `${name}/high`, name, misses);
      assert.equal(tallyPartColors(fixture, name).none, undefined, `${name} has a grey piece`);
      inspect?.(fixture, name, appearance);
    }
    assert.equal(misses.length, 0, misses.join("\n"));
  } finally {
    fixture.close();
  }
}
