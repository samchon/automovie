import type { IAutoMoviePartAssembly } from "@automovie/interface";

import type { IPartFixture } from "../archetypes/IPartFixture";
import { openPartFixture } from "../archetypes/openPartFixture";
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
      site: (id, name, values, from) => fixture.port(id, `site:${name}`, values, from),
    });
  } finally {
    fixture.close();
  }
}
