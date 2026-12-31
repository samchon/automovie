import type {
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import { STOCK_ROUGHNESS } from "../authored-measures/STOCK_ROUGHNESS";
import type { IStandingBodies } from "./IStandingBodies";
import { placedPort } from "./placedPort";
import { repeatedRow } from "./repeatedRow";

/** A mounted row of identical solids. Each copy may publish its own numbered grip. */
export function standingRow(
  body: string,
  name: string,
  course: NonNullable<IAutoMoviePartUse["course"]>,
  element: IAutoMoviePartLeaf["element"],
  drawing?: IAutoMoviePartLeaf["drawing"],
  grip?: IStandingBodies.ISite,
): IAutoMoviePartAssembly {
  const port = grip === undefined ? undefined : placedPort(grip);
  const solid = AutoMovieArchetypePart.leaf({
    element: { roughness: STOCK_ROUGHNESS, ...element },
    drawing,
    ports: port === undefined ? {} : { [name]: port },
    ...(grip !== undefined && port !== undefined ? {
      sites: {
        [name]: { frame: port.frame, surface: grip.surface, width: grip.width, holds: grip.holds },
      },
    } : {}),
  });
  return repeatedRow(`${body}/${name}`, solid, course, grip === undefined ? [] : [name]);
}
