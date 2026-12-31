import type {
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeChain } from "../../../templates/mechanisms/AutoMovieArchetypeChain";
import type { AutoMovieArchetypeArticulatedBody } from "../../../templates/mechanisms/AutoMovieArchetypeArticulatedBody";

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

  const addRef = (
    map: RefMap,
    field: "ports" | "sites",
    name: string,
    value: RefMap[string],
  ): void => {
    if (Object.hasOwn(map, name)) {
      variants.push(
        field === "ports"
          ? { when: [], ports: { [name]: value } }
          : { when: [], sites: { [name]: value } },
      );
    } else {
      Object.defineProperty(map, name, { value, enumerable: true, writable: true, configurable: true });
    }
  };

  const addControl = (name: string, value: ControlMap[string]): void => {
    if (Object.hasOwn(controls, name)) {
      variants.push({ when: [], controls: { [name]: value } });
    } else {
      Object.defineProperty(controls, name, { value, enumerable: true, writable: true, configurable: true });
    }
  };

  const addBand = (name: string, value: BandMap[string]): void => {
    if (Object.hasOwn(bands, name)) {
      variants.push({ when: [], bands: { [name]: value } });
    } else {
      Object.defineProperty(bands, name, { value, enumerable: true, writable: true, configurable: true });
    }
  };

  const addUse = (name: string, use: IAutoMoviePartUse): void => {
    if (Object.hasOwn(uses, name)) {
      variants.push({ when: [], uses: { [name]: use } });
    } else {
      Object.defineProperty(uses, name, { value: use, enumerable: true, writable: true, configurable: true });
    }
  };

  const addJoin = (name: string, join: IAutoMoviePartAssembly["joins"][string]): void => {
    if (Object.hasOwn(joins, name)) {
      variants.push({ when: [], joins: { [name]: join } });
    } else {
      Object.defineProperty(joins, name, { value: join, enumerable: true, writable: true, configurable: true });
    }
  };

  const buildArm = (
    links: AutoMovieArchetypeArticulatedBody.IChain["links"],
  ): IAutoMoviePartAssembly => {
    const carrierPort: IAutoMoviePartPort = {
      frame: { type: "turns", xyz: [0, 0, 0], turns: [] },
      accepts: "both",
    };
    const carrier = AutoMovieArchetypePart.frame({ socket: carrierPort });
    return AutoMovieArchetypeChain.arm({
      base: "carrier",
      body: carrier,
      socket: "socket",
      links,
      publish: { ports: { base: AutoMovieArchetypePart.ref("carrier", "socket") } },
    });
  };

  const mountChain = (
    childName: string,
    arm: IAutoMoviePartAssembly,
    at: IAutoMoviePartRef,
    links: AutoMovieArchetypeArticulatedBody.IChain["links"],
    names: Readonly<Record<string, string>> | undefined,
    mirror: "x" | undefined,
    side: string | undefined,
  ): void => {
    addUse(childName, mirror === undefined
      ? AutoMovieArchetypePart.use(arm)
      : AutoMovieArchetypePart.use(arm, { mirror }));
    addJoin(
      `mount:${childName}`,
      AutoMovieArchetypePart.fixed(at, AutoMovieArchetypePart.ref(childName, "base")),
    );
    const publicName = (out: string): string => side === undefined ? out : out + side;
    for (const [key, link] of Object.entries(links)) {
      for (const out of Object.keys(link.publish?.ports ?? {}))
        addRef(ports, "ports", publicName(out), AutoMovieArchetypePart.ref(childName, out));
      for (const out of Object.keys(link.publish?.sites ?? {}))
        addRef(sites, "sites", publicName(out), AutoMovieArchetypePart.ref(childName, out));
      for (const out of Object.keys(link.publish?.controls ?? {}))
        addControl(publicName(out), AutoMovieArchetypePart.ref(childName, out));
      for (const out of Object.keys(link.publish?.bands ?? {}))
        addBand(publicName(out), AutoMovieArchetypePart.ref(childName, out));
      if (link.joint === undefined) continue;
      const controlId = link.joinName ?? key;
      const out = names?.[key] ?? (side === undefined ? key : key + side);
      addControl(out, AutoMovieArchetypePart.ref(childName, controlId));
    }
  };

  if (input.spine !== undefined)
    mountChain(
      "spine",
      buildArm(input.spine.links),
      input.spine.at,
      input.spine.links,
      input.spine.names,
      undefined,
      undefined,
    );

  for (const [key, chain] of Object.entries(input.chains ?? {}))
    mountChain(key, buildArm(chain.links), chain.at, chain.links, chain.names, undefined, undefined);

  for (const [key, pair] of Object.entries(input.limbs ?? {})) {
    const arm = buildArm(pair.links);
    mountChain(
      `${key}Left`,
      arm,
      pair.left,
      pair.links,
      pair.names?.left,
      undefined,
      "Left",
    );
    mountChain(
      `${key}Right`,
      arm,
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
