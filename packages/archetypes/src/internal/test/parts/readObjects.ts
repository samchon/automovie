import type { IAutoMoviePartAssembly } from "@automovie/interface";
import assert from "node:assert/strict";

import type { IPartFixture } from "../archetypes/IPartFixture";
import { openPartFixture } from "../archetypes/openPartFixture";
import { requireArchetypeFixture } from "../archetypes/requireArchetypeFixture";
import { portSites } from "./portSites";

/** A fixture that also reads where a public site stands in a pose. */
export interface IObjectFixture extends IPartFixture {
  readonly site: IPartFixture["port"];
}

/** Compile objects by name, read them and close their session. */
export function readObjects(
  objects: Readonly<Record<string, IAutoMoviePartAssembly>>,
  read: (fixture: IObjectFixture) => void,
): void {
  const fixture: IPartFixture = openPartFixture(
    Object.fromEntries(Object.entries(objects).map(([id, part]) => [id, portSites(part)])),
  );
  try {
    read({
      ...fixture,
      site: (id, name, values, from) => {
        if (
          (values === undefined || Object.keys(values).length === 0) &&
          (from === undefined || Object.keys(from).length === 0)
        ) {
          const affordances = requireArchetypeFixture(
            fixture.compiler.model.product(
              { type: "reference", target: "part-model", id },
              { type: "affordances" },
            ),
          );
          const found = affordances.find((entry) => entry.id === name);
          assert.ok(found !== undefined, `${id} has no site ${name}`);
          const { translation: t, rotation: r } = found.frame;
          const { x, y, z, w } = r;
          return {
            at: [t.x, t.y, t.z],
            out: [2 * (x * y - z * w), 1 - 2 * (x * x + z * z), 2 * (y * z + x * w)],
            along: [1 - 2 * (y * y + z * z), 2 * (x * y + z * w), 2 * (x * z - y * w)],
          };
        }
        return fixture.port(id, `site:${name}`, values, from);
      },
    });
  } finally {
    fixture.close();
  }
}
