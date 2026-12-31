import type {
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeChain } from "../../../templates/AutoMovieArchetypeChain";
import type { AutoMovieArchetypeArticulatedBody } from "../../../templates/AutoMovieArchetypeArticulatedBody";

type RefMap = Record<string, IAutoMoviePartAssembly.IRef | IAutoMoviePartAssembly.ICourseRef>;
type BandMap = NonNullable<NonNullable<AutoMovieArchetypeArticulatedBody.Publish>["bands"]>;
type ControlMap = Record<string, IAutoMoviePartAssembly.Control>;

function asUse(part: IAutoMoviePart | IAutoMoviePartUse): IAutoMoviePartUse {
  return "part" in part ? part : AutoMovieArchetypePart.use(part);
}

/** Compose chains, mirrored limb pairs and skin declarations on one articulated body. */
export function declareArticulatedBody(
  input: AutoMovieArchetypeArticulatedBody.IInput,
): IAutoMoviePartAssembly {
  const uses: Record<string, IAutoMoviePartUse> = {
    [input.base]: asUse(input.body),
  };
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const controls: ControlMap = { ...(input.publish?.controls ?? {}) };
  const ports: RefMap = { ...(input.publish?.ports ?? {}) };
  const sites: RefMap = { ...(input.publish?.sites ?? {}) };
  const bands: BandMap = { ...(input.publish?.bands ?? {}) };
  const variants: IAutoMoviePartAssembly.IVariant[] = [];

  const add = (
    map: RefMap | BandMap | ControlMap,
    field: "ports" | "sites" | "controls" | "bands",
    name: string,
    value: RefMap[string] | BandMap[string] | ControlMap[string],
  ): void => {
    if (Object.hasOwn(map, name)) {
      variants.push({ when: [], [field]: { [name]: value } } as IAutoMoviePartAssembly.IVariant);
    } else {
      Object.defineProperty(map, name, { value, enumerable: true, writable: true, configurable: true });
    }
  };

  const addUse = (name: string, use: IAutoMoviePartUse): void => {
    if (Object.hasOwn(uses, name)) {
      variants.push({ when: [], uses: { [name]: use } });
    } else {
      uses[name] = use;
    }
  };

  const mountChain = (
    childName: string,
    at: IAutoMoviePartRef,
    links: AutoMovieArchetypeArticulatedBody.IChain["links"],
    names: Readonly<Record<string, string>> | undefined,
    mirror: "x" | undefined,
    side: string | undefined,
  ): void => {
    const carrierPort: IAutoMoviePartPort = {
      frame: { type: "turns", xyz: [0, 0, 0], turns: [] },
      accepts: "base",
    };
    const carrier = AutoMovieArchetypePart.frame({ socket: carrierPort });
    const arm = AutoMovieArchetypeChain.arm({
      base: "carrier",
      body: carrier,
      socket: "socket",
      links,
      publish: { ports: { base: AutoMovieArchetypePart.ref("carrier", "socket") } },
    });
    addUse(childName, mirror === undefined
      ? AutoMovieArchetypePart.use(arm)
      : AutoMovieArchetypePart.use(arm, { mirror }));
    joins[`mount:${childName}`] = AutoMovieArchetypePart.fixed(
      at,
      AutoMovieArchetypePart.ref(childName, "base"),
    );
    const publicName = (out: string): string => side === undefined ? out : out + side;
    for (const [key, link] of Object.entries(links)) {
      for (const out of Object.keys(link.publish?.ports ?? {}))
        add(ports, "ports", publicName(out), AutoMovieArchetypePart.ref(childName, out));
      for (const out of Object.keys(link.publish?.sites ?? {}))
        add(sites, "sites", publicName(out), AutoMovieArchetypePart.ref(childName, out));
      for (const out of Object.keys(link.publish?.controls ?? {}))
        add(controls, "controls", publicName(out), AutoMovieArchetypePart.ref(childName, out));
      for (const out of Object.keys(link.publish?.bands ?? {}))
        add(bands, "bands", publicName(out), AutoMovieArchetypePart.ref(childName, out));
      if (link.joint === undefined) continue;
      const controlId = link.joinName ?? key;
      const out = names?.[key] ?? (side === undefined ? key : key + side);
      add(controls, "controls", out, AutoMovieArchetypePart.ref(childName, controlId));
    }
  };

  if (input.spine !== undefined)
    mountChain(
      "spine",
      input.spine.at,
      input.spine.links,
      input.spine.names,
      undefined,
      undefined,
    );

  for (const [key, chain] of Object.entries(input.chains ?? {}))
    mountChain(key, chain.at, chain.links, chain.names, undefined, undefined);

  for (const [key, pair] of Object.entries(input.limbs ?? {})) {
    mountChain(
      `${key}Left`,
      pair.left,
      pair.links,
      pair.names?.left,
      undefined,
      "Left",
    );
    mountChain(
      `${key}Right`,
      pair.right,
      pair.links,
      pair.names?.right,
      "x",
      "Right",
    );
  }

  return AutoMovieArchetypePart.assemble({
    base: input.base,
    uses,
    joins,
    ...(Object.keys(ports).length ? { ports } : {}),
    ...(Object.keys(sites).length ? { sites } : {}),
    ...(Object.keys(controls).length ? { controls } : {}),
    ...(Object.keys(bands).length ? { bands } : {}),
    ...(input.cages === undefined ? {} : { cages: input.cages }),
    ...(input.webs === undefined ? {} : { webs: input.webs }),
    ...(input.covers === undefined ? {} : { covers: input.covers }),
    ...(input.wearerSurface === undefined ? {} : { wearerSurface: input.wearerSurface }),
    ...(input.wearerRings === undefined ? {} : { wearerRings: input.wearerRings }),
    ...(input.draw === undefined ? {} : { draw: input.draw }),
    ...(input.ground === undefined ? {} : { ground: input.ground }),
    ...(input.publish?.totalKg === undefined ? {} : { totalKg: input.publish.totalKg }),
    ...(input.publish?.rig === undefined ? {} : { rig: input.publish.rig }),
    ...(variants.length ? { variants } : {}),
  });
}
