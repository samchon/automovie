import type {
  IAutoMovieModelCoupling,
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartDeclaredFrame,
  IAutoMoviePartFrameOnly,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
  IAutoMoviePartSlot,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeEnclosure } from "../../../templates/AutoMovieArchetypeEnclosure";

type RefMap = Record<string, IAutoMoviePartAssembly.IRef | IAutoMoviePartAssembly.ICourseRef>;
type BandMap = NonNullable<NonNullable<AutoMovieArchetypeEnclosure.Publish>["bands"]>;
type ControlMap = Record<string, IAutoMoviePartAssembly.Control>;
const IDENTITY: IAutoMoviePartDeclaredFrame = { type: "turns", xyz: [0, 0, 0], turns: [] };
const BASE_PORT: IAutoMoviePartPort = { frame: IDENTITY, accepts: "base" };

function asUse(part: IAutoMoviePart | IAutoMoviePartUse): IAutoMoviePartUse {
  return "part" in part ? part : AutoMovieArchetypePart.use(part);
}

function withDemand(
  part: IAutoMoviePart | IAutoMoviePartUse,
  demand: IAutoMoviePartSlot.IDemand & { readonly mount: string },
): IAutoMoviePartUse {
  const source = asUse(part);
  const prior = source.slot?.demand;
  return {
    ...source,
    slot: {
      ...source.slot,
      demand: prior === undefined
        ? demand
        : {
            ...prior,
            ...demand,
            ...(prior.ports && { ports: { ...prior.ports, ...demand.ports } }),
            ...(prior.controls && { controls: { ...prior.controls, ...demand.controls } }),
            ...(prior.sites && { sites: { ...prior.sites, ...demand.sites } }),
            ...(prior.maxSize && { maxSize: { ...prior.maxSize, ...demand.maxSize } }),
          },
    },
  };
}

function axisOf(
  joint: Omit<IAutoMoviePartAxis, "from" | "to">,
  from: IAutoMoviePartRef,
  to: IAutoMoviePartRef,
): IAutoMoviePartAxis {
  const options = {
    ...(joint.home === undefined ? {} : { home: joint.home }),
    ...(joint.drive === undefined ? {} : { drive: joint.drive }),
    ...(joint.stops === undefined ? {} : { stops: joint.stops }),
    ...(joint.when === undefined ? {} : { when: joint.when }),
  };
  return joint.type === "hinge"
    ? AutoMovieArchetypePart.hinge(from, to, joint.range, options)
    : AutoMovieArchetypePart.slide(
        from,
        to,
        joint.range as Exclude<IAutoMoviePartAxis["range"], "endless">,
        options,
      );
}

function couplingList(
  value: AutoMovieArchetypeEnclosure.Coupling | readonly AutoMovieArchetypeEnclosure.Coupling[] | undefined,
): readonly IAutoMovieModelDeclaration.IBind<IAutoMovieModelCoupling, string>[] {
  if (value === undefined) return [];
  return Array.isArray(value) ? [...value] : [value as AutoMovieArchetypeEnclosure.Coupling];
}

/** Compose one framed opening with its leaves, hardware, aperture and couplings. */
export function declareEnclosurePart(input: AutoMovieArchetypeEnclosure.IInput): IAutoMoviePartAssembly {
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

  const publish = (name: string, slot: AutoMovieArchetypeEnclosure.ISlot): void => {
    for (const [out, own] of Object.entries(slot.publish?.ports ?? {}))
      add(ports, "ports", out, AutoMovieArchetypePart.ref(name, own));
    for (const [out, own] of Object.entries(slot.publish?.sites ?? {}))
      add(sites, "sites", out, AutoMovieArchetypePart.ref(name, own));
    for (const [out, own] of Object.entries(slot.publish?.controls ?? {}))
      add(controls, "controls", out, AutoMovieArchetypePart.ref(name, own));
    for (const [out, own] of Object.entries(slot.publish?.bands ?? {}))
      add(bands, "bands", out, AutoMovieArchetypePart.ref(name, own));
  };

  const mountFixed = (name: string, slot: AutoMovieArchetypeEnclosure.ISlot): void => {
    uses[name] = withDemand(slot.part, slot.demand);
    const joinName = slot.joinName ?? name;
    joins[joinName] = AutoMovieArchetypePart.fixed(
      slot.at,
      AutoMovieArchetypePart.ref(name, slot.joinPort ?? slot.demand.mount),
    );
    publish(name, slot);
  };

  for (const [key, leaf] of Object.entries(input.leaves ?? {})) {
    uses[key] = withDemand(leaf.part, leaf.demand);
    const name = leaf.joinName ?? key;
    joins[name] = axisOf(
      leaf.joint,
      leaf.at,
      AutoMovieArchetypePart.ref(key, leaf.joinPort ?? leaf.demand.mount),
    );
    add(controls, "controls", name, { joint: name });
    publish(key, leaf);
  }

  for (const [key, pair] of Object.entries(input.hardware ?? {})) {
    mountFixed(`${key}Exterior`, pair.exterior);
    mountFixed(`${key}Interior`, pair.interior);
  }

  const aperture: IAutoMoviePartFrameOnly = AutoMovieArchetypePart.frame(
    { base: BASE_PORT },
    {
      clear: AutoMovieArchetypeContact.of({
        frame: IDENTITY,
        shape: input.aperture.shape,
        ...(input.aperture.material === undefined ? {} : { material: input.aperture.material }),
        ...(input.aperture.holds === undefined ? {} : { holds: input.aperture.holds }),
      }),
    },
  );
  uses.aperture = AutoMovieArchetypePart.use(aperture);
  joins["apertureMount"] = AutoMovieArchetypePart.fixed(
    input.aperture.at,
    AutoMovieArchetypePart.ref("aperture", "base"),
  );
  add(sites, "sites", "aperture", AutoMovieArchetypePart.ref("aperture", "clear"));

  const additions = [
    ...couplingList(input.latch),
    ...couplingList(input.deadbolt),
  ];
  const rig = additions.length === 0
    ? input.publish?.rig
    : {
        ...input.publish?.rig,
        couplings: [...(input.publish?.rig?.couplings ?? []), ...additions],
      };

  return AutoMovieArchetypePart.assemble({
    base: input.base,
    uses,
    joins,
    ...(Object.keys(ports).length ? { ports } : {}),
    ...(Object.keys(sites).length ? { sites } : {}),
    ...(Object.keys(controls).length ? { controls } : {}),
    ...(Object.keys(bands).length ? { bands } : {}),
    ...(input.draw === undefined ? {} : { draw: input.draw }),
    ...(input.ground === undefined ? {} : { ground: input.ground }),
    ...(input.publish?.totalKg === undefined ? {} : { totalKg: input.publish.totalKg }),
    ...(rig === undefined ? {} : { rig }),
    ...(variants.length ? { variants } : {}),
  });
}
