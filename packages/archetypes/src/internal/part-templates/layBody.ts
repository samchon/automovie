import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartFixed,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
  IAutoMoviePartSurface,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypePart as A } from "../../models/core/AutoMovieArchetypePart";
import { STOCK_ROUGHNESS } from "../authored-measures/STOCK_ROUGHNESS";
import type { IStandingBodies } from "./IStandingBodies";
import { placedPort } from "./placedPort";

/**
 * Lay the solids, ports and sites of one rigid body on a frame of its name.
 *
 * @param name The body, unique in its assembly.
 * @param body What it is made of, in its own coordinates.
 * @param own Further ports of the frame, which the assembly keeps to itself.
 */
export function layBody(
  name: string,
  body: IStandingBodies.IBody,
  own: Readonly<Record<string, IAutoMoviePartPort>>,
): {
  readonly uses: Readonly<Record<string, IAutoMoviePartUse>>;
  readonly joins: Readonly<Record<string, IAutoMoviePartFixed>>;
  readonly ports: Readonly<Record<string, IAutoMoviePartRef>>;
  readonly sites: Readonly<Record<string, IAutoMoviePartRef>>;
} {
  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartFixed> = {};
  const ports: Record<string, IAutoMoviePartRef> = {};
  const sites: Record<string, IAutoMoviePartRef> = {};
  const framePorts: Record<string, IAutoMoviePartPort> = { ...own };
  const frameSites: Record<
    string,
    IAutoMovieModelDeclaration.IBind<IAutoMoviePartSurface, string>
  > = {};
  for (const [key, solid] of Object.entries(body.solids ?? {})) {
    const use: string = `${name}/${key}`;
    framePorts[`solid/${key}`] = placedPort({ at: solid.at, turn: solid.turn });
    uses[use] = A.use(
      A.leaf({
        element: {
          shape: solid.shape,
          ...(solid.material !== undefined ? { material: solid.material } : {}),
          ...(solid.color !== undefined ? { color: solid.color } : {}),
          roughness: solid.roughness ?? STOCK_ROUGHNESS,
          ...(solid.opacity === undefined ? {} : { opacity: solid.opacity }),
          ...(solid.hollow !== undefined ? { hollow: solid.hollow } : {}),
          weight:
            "share" in solid
              ? { type: "allocated", share: solid.share }
              : solid.weight,
        },
        ports: { origin: placedPort({ at: solid.origin, accepts: "base" }) },
        ...(solid.yields === undefined && solid.drawing !== undefined
          ? { drawing: solid.drawing }
          : {}),
        ...(solid.yields !== undefined ? { yields: solid.yields } : {}),
      }),
    );
    joins[use] = A.fixed(A.ref(name, `solid/${key}`), A.ref(use, "origin"));
  }
  for (const [key, { at, turn, ...site }] of Object.entries(body.sites ?? {})) {
    const port: IAutoMoviePartPort = {
      ...placedPort({ at, turn }),
      ...(site.when !== undefined ? { when: site.when } : {}),
    };
    framePorts[key] = port;
    frameSites[key] = { frame: port.frame, ...site };
    ports[key] = A.ref(name, key);
    sites[key] = A.ref(name, key);
  }
  for (const [key, stated] of Object.entries(body.ports ?? {})) {
    framePorts[key] = placedPort(stated);
    ports[key] = A.ref(name, key);
  }
  uses[name] = A.use(A.frame(framePorts, frameSites));
  return { uses, joins, ports, sites };
}
