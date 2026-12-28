import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import { STOCK_ROUGHNESS } from "../authored-measures/STOCK_ROUGHNESS";
import type { IStandingBodies } from "./IStandingBodies";
import { placedPort } from "./placedPort";

/** A mounted row of identical solids. Each copy may publish its own numbered grip. */
export function standingRow(
  body: string,
  name: string,
  course: NonNullable<IAutoMoviePartUse["course"]>,
  element: IAutoMoviePartLeaf["element"],
  drawing?: IAutoMoviePartLeaf["drawing"],
  grip?: IStandingBodies.ISite,
): IAutoMoviePartAssembly {
  const use = `${body}/${name}`;
  const port = grip === undefined ? undefined : placedPort(grip);
  const contacts = grip === undefined ? {} : { [name]: { use, name, each: "copy" as const } };
  const solid = A.leaf({
    element: { roughness: STOCK_ROUGHNESS, ...element },
    drawing,
    ports: port === undefined ? {} : { [name]: port },
    ...(grip !== undefined && port !== undefined ? {
      sites: {
        [name]: { frame: port.frame, surface: grip.surface, width: grip.width, holds: grip.holds },
      },
    } : {}),
  });
  return A.assemble({
    base: "anchor",
    uses: {
      anchor: A.use(A.frame({ base: placedPort({ accepts: "base" }) })),
      [use]: A.use(solid, { course }),
    },
    joins: {},
    ports: { base: A.ref("anchor", "base"), ...contacts },
    sites: contacts,
  });
}
