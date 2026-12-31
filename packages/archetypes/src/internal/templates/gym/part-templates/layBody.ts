import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
  IAutoMoviePartSurface,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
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
  readonly framePorts: Readonly<Record<string, IAutoMoviePartPort>>;
  readonly frameSites: NonNullable<IAutoMoviePartLeaf["sites"]>;
  readonly groups: readonly IAutoMoviePartAssembly.IGroup[];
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
  // A sibling may be named before or after the piece it carries.
  const solids = Object.entries(body.solids ?? {});
  let supports: Map<string, Record<string, IAutoMoviePartLeaf.IPort>> | undefined;
  for (const [key, { at, turn, mount }] of solids) {
    const port = placedPort({ at, turn });
    if (mount === undefined) framePorts[`solid/${key}`] = port;
    else {
      supports ??= new Map();
      const on: Record<string, IAutoMoviePartLeaf.IPort> = supports.get(mount.solid) ?? {};
      on[`solid/${key}`] = { ...port, project: mount.project };
      supports.set(mount.solid, on);
    }
  }
  for (const [key, solid] of solids) {
    const use: string = `${name}/${key}`;
    const leafPorts: Record<string, IAutoMoviePartLeaf.IPort> = {
      origin: placedPort({ at: solid.origin, accepts: "base" }),
      ...supports?.get(key),
    };
    const leafSites: Record<string, IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>> = {};
    for (const [id, { at, turn, ...site }] of Object.entries(solid.sites ?? {})) {
      const { frame } = placedPort({ at, turn });
      leafPorts[id] = {
        frame, accepts: "support",
        ...(site.project === undefined ? {} : { project: site.project }),
        ...(site.when === undefined ? {} : { when: site.when }),
      };
      leafSites[id] = { frame, ...site };
      const ref: IAutoMoviePartRef = AutoMovieArchetypePart.ref(use, id);
      ports[id] = ref;
      sites[id] = ref;
    }
    uses[use] = AutoMovieArchetypePart.use(
      AutoMovieArchetypePart.leaf({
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
        ports: leafPorts,
        ...(solid.sites === undefined ? {} : { sites: leafSites }),
        ...(solid.drawing !== undefined
          ? { drawing: solid.drawing }
          : {}),
        ...(solid.yields !== undefined ? { yields: solid.yields } : {}),
      }),
    );
    const support = solid.mount === undefined ? name : `${name}/${solid.mount.solid}`;
    joins[use] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(support, `solid/${key}`), AutoMovieArchetypePart.ref(use, "origin"));
  }
  for (const [key, { at, turn, ...site }] of Object.entries(body.sites ?? {})) {
    const port: IAutoMoviePartPort = {
      ...placedPort({ at, turn }),
      ...(site.when !== undefined ? { when: site.when } : {}),
    };
    framePorts[key] = port;
    frameSites[key] = { frame: port.frame, ...site };
    ports[key] = AutoMovieArchetypePart.ref(name, key);
    sites[key] = AutoMovieArchetypePart.ref(name, key);
  }
  for (const [key, stated] of Object.entries(body.ports ?? {})) {
    framePorts[key] = placedPort(stated);
    ports[key] = AutoMovieArchetypePart.ref(name, key);
  }
  uses[name] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(framePorts, frameSites));
  const members = (row: IStandingBodies.IBody): IAutoMoviePartAssembly.IGroupBody => {
    const laid = layBody(name, row, {});
    const { [name]: _frame, ...pieces } = laid.uses;
    return {
      uses: pieces,
      joins: laid.joins,
      ports: laid.ports,
      sites: laid.sites,
      childPorts: { [name]: laid.framePorts },
      ...(row.sites && { childSites: { [name]: laid.frameSites } }),
    };
  };
  const groups = (body.solidGroups ?? []).map(
    ({ solids, sites, atFirst, even, odd, ...scope }): IAutoMoviePartAssembly.IGroup => ({
      ...scope,
      ...((solids || sites) && { each: members({ solids, sites }) }),
      ...(atFirst && { atFirst: members({ solids: atFirst }) }),
      ...(even && { even: members({ solids: even }) }),
      ...(odd && { odd: members({ solids: odd }) }),
    }),
  );
  return { uses, joins, ports, sites, framePorts, frameSites, groups };
}
