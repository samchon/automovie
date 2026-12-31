import type {
  IAutoMovieModelCoupling,
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartRef,
  IAutoMoviePartSlot,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeCoupling } from "../../../primitives/physics/AutoMovieArchetypeCoupling";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeVesselHull } from "../../../templates/mechanisms/AutoMovieArchetypeVesselHull";

type RefMap = Record<string, IAutoMoviePartAssembly.IRef | IAutoMoviePartAssembly.ICourseRef>;
type BandMap = NonNullable<NonNullable<AutoMovieArchetypeVesselHull.Publish>["bands"]>;
type ControlMap = Record<string, IAutoMoviePartAssembly.Control>;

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
  follows: AutoMovieArchetypeVesselHull.IRatio | AutoMovieArchetypeVesselHull.IStroke | undefined,
): IAutoMoviePartAxis {
  const options = {
    ...(joint.home === undefined ? {} : { home: joint.home }),
    ...(joint.stops === undefined ? {} : { stops: joint.stops }),
    ...(joint.when === undefined ? {} : { when: joint.when }),
    drive: follows === undefined ? (joint.drive ?? "independent") : "follower" as const,
  };
  return joint.type === "hinge"
    ? AutoMovieArchetypePart.hinge(from, to, joint.range, options)
    : joint.range === "endless"
      ? { ...options, type: "slide", from, to, range: "endless" }
      : AutoMovieArchetypePart.slide(from, to, joint.range, options);
}

function couplingOf(
  joinName: string,
  follows: AutoMovieArchetypeVesselHull.IRatio | AutoMovieArchetypeVesselHull.IStroke,
): IAutoMovieModelDeclaration.IBind<IAutoMovieModelCoupling, string> {
  const pair = { id: joinName + "Follows", leader: follows.leader, follower: joinName };
  return "ratio" in follows
    ? AutoMovieArchetypeCoupling.follow(pair, follows.ratio, follows.offset)
    : AutoMovieArchetypeCoupling.stroke(pair, follows.stroke === true ? undefined : follows.stroke);
}

/** Compose hull control surfaces, propulsion, deck/cabin sites and mooring/tether ports. */
export function declareVesselHull(input: AutoMovieArchetypeVesselHull.IInput): IAutoMoviePartAssembly {
  const uses: Record<string, IAutoMoviePartUse> = {
    [input.base]: asUse(input.body),
  };
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const controls: ControlMap = { ...(input.publish?.controls ?? {}) };
  const ports: RefMap = { ...(input.publish?.ports ?? {}) };
  const sites: RefMap = { ...(input.publish?.sites ?? {}) };
  const bands: BandMap = { ...(input.publish?.bands ?? {}) };
  const variants: IAutoMoviePartAssembly.IVariant[] = [];
  const couplings: IAutoMovieModelDeclaration.IBind<IAutoMovieModelCoupling, string>[] = [
    ...(input.publish?.rig?.couplings ?? []),
  ];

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

  const publish = (name: string, slot: AutoMovieArchetypeVesselHull.ISlot): void => {
    for (const [out, own] of Object.entries(slot.publish?.ports ?? {}))
      addRef(ports, "ports", out, AutoMovieArchetypePart.ref(name, own));
    for (const [out, own] of Object.entries(slot.publish?.sites ?? {}))
      addRef(sites, "sites", out, AutoMovieArchetypePart.ref(name, own));
    for (const [out, own] of Object.entries(slot.publish?.controls ?? {}))
      addControl(out, AutoMovieArchetypePart.ref(name, own));
    for (const [out, own] of Object.entries(slot.publish?.bands ?? {}))
      addBand(out, AutoMovieArchetypePart.ref(name, own));
  };

  for (const [name, slot] of Object.entries(input.controls ?? {})) {
    addUse(name, withDemand(slot.part, slot.demand));
    const joinName = slot.joinName ?? name;
    addJoin(
      joinName,
      axisOf(
        slot.joint,
        slot.at,
        AutoMovieArchetypePart.ref(name, slot.joinPort ?? slot.demand.mount),
        slot.follows,
      ),
    );
    addControl(joinName, { joint: joinName });
    if (slot.follows !== undefined) couplings.push(couplingOf(joinName, slot.follows));
    publish(name, slot);
  }

  for (const [name, slot] of Object.entries(input.propulsion ?? {})) {
    addUse(name, withDemand(slot.part, slot.demand));
    const joinName = slot.joinName ?? name;
    if (slot.joint === undefined) {
      addJoin(
        joinName,
        AutoMovieArchetypePart.fixed(
          slot.at,
          AutoMovieArchetypePart.ref(name, slot.joinPort ?? slot.demand.mount),
        ),
      );
    } else {
      addJoin(
        joinName,
        axisOf(
          slot.joint,
          slot.at,
          AutoMovieArchetypePart.ref(name, slot.joinPort ?? slot.demand.mount),
          slot.follows,
        ),
      );
      addControl(joinName, { joint: joinName });
      if (slot.follows !== undefined) couplings.push(couplingOf(joinName, slot.follows));
    }
    publish(name, slot);
  }

  for (const [out, own] of Object.entries(input.deckSites ?? {}))
    addRef(sites, "sites", out, AutoMovieArchetypePart.ref(input.base, own));
  for (const [out, own] of Object.entries(input.cabinSites ?? {}))
    addRef(sites, "sites", out, AutoMovieArchetypePart.ref(input.base, own));
  for (const [out, own] of Object.entries(input.mooringPorts ?? {}))
    addRef(ports, "ports", out, AutoMovieArchetypePart.ref(input.base, own));
  for (const [out, own] of Object.entries(input.tetherPorts ?? {}))
    addRef(ports, "ports", out, AutoMovieArchetypePart.ref(input.base, own));

  const baseCouplings = input.publish?.rig?.couplings ?? [];
  const rig = couplings.length === baseCouplings.length
    ? input.publish?.rig
    : { ...input.publish?.rig, couplings };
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
