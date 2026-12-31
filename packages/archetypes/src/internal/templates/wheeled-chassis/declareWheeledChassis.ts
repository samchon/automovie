import type {
  IAutoMovieModelCoupling,
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFrameOnly,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
  IAutoMoviePartSlot,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeBandRoll } from "../../../primitives/physics/AutoMovieArchetypeBandRoll";
import { AutoMovieArchetypeCoupling } from "../../../primitives/physics/AutoMovieArchetypeCoupling";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeWheeledChassis } from "../../../templates/AutoMovieArchetypeWheeledChassis";

type RefMap = Record<string, IAutoMoviePartAssembly.IRef | IAutoMoviePartAssembly.ICourseRef>;
type BandMap = NonNullable<NonNullable<AutoMovieArchetypeWheeledChassis.Publish>["bands"]>;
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
  follows: AutoMovieArchetypeWheeledChassis.IRatio | AutoMovieArchetypeWheeledChassis.IStroke | undefined,
): IAutoMoviePartAxis {
  const options = {
    ...(joint.home === undefined ? {} : { home: joint.home }),
    ...(joint.stops === undefined ? {} : { stops: joint.stops }),
    ...(joint.when === undefined ? {} : { when: joint.when }),
    drive: follows === undefined ? (joint.drive ?? "independent") : "follower" as const,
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

function couplingOf(
  joinName: string,
  follows: AutoMovieArchetypeWheeledChassis.IRatio | AutoMovieArchetypeWheeledChassis.IStroke,
): IAutoMovieModelDeclaration.IBind<IAutoMovieModelCoupling, string> {
  const pair = { id: joinName + "Follows", leader: follows.leader, follower: joinName };
  return "ratio" in follows
    ? AutoMovieArchetypeCoupling.follow(pair, follows.ratio, follows.offset)
    : AutoMovieArchetypeCoupling.stroke(pair, follows.stroke === true ? undefined : follows.stroke);
}

/** Compose wheels, suspension, steering, bands, bays, closures, seats, lamps and controls. */
export function declareWheeledChassis(
  input: AutoMovieArchetypeWheeledChassis.IInput,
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
  const couplings: IAutoMovieModelDeclaration.IBind<IAutoMovieModelCoupling, string>[] = [
    ...(input.publish?.rig?.couplings ?? []),
  ];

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

  const publish = (name: string, slot: AutoMovieArchetypeWheeledChassis.ISlot): void => {
    for (const [out, own] of Object.entries(slot.publish?.ports ?? {}))
      add(ports, "ports", out, AutoMovieArchetypePart.ref(name, own));
    for (const [out, own] of Object.entries(slot.publish?.sites ?? {}))
      add(sites, "sites", out, AutoMovieArchetypePart.ref(name, own));
    for (const [out, own] of Object.entries(slot.publish?.controls ?? {}))
      add(controls, "controls", out, AutoMovieArchetypePart.ref(name, own));
    for (const [out, own] of Object.entries(slot.publish?.bands ?? {}))
      add(bands, "bands", out, AutoMovieArchetypePart.ref(name, own));
  };

  const mountFixed = (name: string, slot: AutoMovieArchetypeWheeledChassis.ISlot): void => {
    uses[name] = withDemand(slot.part, slot.demand);
    const joinName = slot.joinName ?? name;
    joins[joinName] = AutoMovieArchetypePart.fixed(
      slot.at,
      AutoMovieArchetypePart.ref(name, slot.joinPort ?? slot.demand.mount),
    );
    publish(name, slot);
  };

  const mountMoving = (
    name: string,
    slot: AutoMovieArchetypeWheeledChassis.IMoving,
    latches: readonly AutoMovieArchetypeWheeledChassis.Coupling[] = [],
  ): void => {
    uses[name] = withDemand(slot.part, slot.demand);
    const joinName = slot.joinName ?? name;
    joins[joinName] = axisOf(
      slot.joint,
      slot.at,
      AutoMovieArchetypePart.ref(name, slot.joinPort ?? slot.demand.mount),
      slot.follows,
    );
    add(controls, "controls", joinName, { joint: joinName });
    if (slot.follows !== undefined) couplings.push(couplingOf(joinName, slot.follows));
    for (const latch of latches) couplings.push(latch);
    publish(name, slot);
  };

  const identityPort = (accepts: IAutoMoviePartPort["accepts"]): IAutoMoviePartPort => ({
    frame: { type: "turns", xyz: [0, 0, 0], turns: [] },
    accepts,
  });

  for (const [name, wheel] of Object.entries(input.wheels)) {
    uses[name] = withDemand(wheel.part, wheel.demand);
    let source: IAutoMoviePartRef = wheel.at;

    if (wheel.suspend !== undefined) {
      const frameName = `${name}Suspension`;
      const frame: IAutoMoviePartFrameOnly = AutoMovieArchetypePart.frame({
        base: identityPort("base"),
        out: identityPort("both"),
      });
      uses[frameName] = AutoMovieArchetypePart.use(frame);
      const slideName = wheel.suspend.name ?? frameName;
      joins[slideName] = AutoMovieArchetypePart.slide(
        source,
        AutoMovieArchetypePart.ref(frameName, "base"),
        wheel.suspend.range,
        {
          ...(wheel.suspend.home === undefined ? {} : { home: wheel.suspend.home }),
          ...(wheel.suspend.stops === undefined ? {} : { stops: wheel.suspend.stops }),
          ...(wheel.suspend.follows === undefined ? {} : { drive: "follower" as const }),
        },
      );
      add(controls, "controls", slideName, { joint: slideName });
      if (wheel.suspend.follows !== undefined)
        couplings.push(couplingOf(slideName, wheel.suspend.follows));
      source = AutoMovieArchetypePart.ref(frameName, "out");
    }

    if (wheel.steer !== undefined) {
      const frameName = `${name}Steer`;
      const frame: IAutoMoviePartFrameOnly = AutoMovieArchetypePart.frame({
        kingpin: identityPort("base"),
        axle: { frame: wheel.steer.axle, accepts: "both" },
      });
      uses[frameName] = AutoMovieArchetypePart.use(frame);
      const steerName = wheel.steer.name ?? frameName;
      joins[steerName] = AutoMovieArchetypePart.hinge(
        source,
        AutoMovieArchetypePart.ref(frameName, "kingpin"),
        wheel.steer.range,
        {
          ...(wheel.steer.home === undefined ? {} : { home: wheel.steer.home }),
          ...(wheel.steer.stops === undefined ? {} : { stops: wheel.steer.stops }),
          ...(wheel.steer.follows === undefined ? {} : { drive: "follower" as const }),
        },
      );
      add(controls, "controls", steerName, { joint: steerName });
      if (wheel.steer.follows !== undefined)
        couplings.push(couplingOf(steerName, wheel.steer.follows));
      source = AutoMovieArchetypePart.ref(frameName, "axle");
    }

    const rollName = wheel.joinName ?? `${name}Roll`;
    joins[rollName] = axisOf(
      wheel.roll,
      source,
      AutoMovieArchetypePart.ref(name, wheel.joinPort ?? wheel.demand.mount),
      wheel.follows,
    );
    add(controls, "controls", rollName, { joint: rollName });
    if (wheel.follows !== undefined) couplings.push(couplingOf(rollName, wheel.follows));
    publish(name, wheel);

    if (wheel.band !== undefined) {
      const { at: atPort, ...rest } = wheel.band;
      const band = AutoMovieArchetypeBandRoll.of({
        ...rest,
        at: AutoMovieArchetypePart.ref(name, atPort),
        axis: { joint: rollName },
      });
      add(bands, "bands", name, band);
    }
  }

  for (const [name, bay] of Object.entries(input.bays ?? {})) mountFixed(name, bay);
  for (const [name, lamp] of Object.entries(input.lamps ?? {})) mountFixed(name, lamp);
  for (const [name, closure] of Object.entries(input.closures ?? {})) {
    const latch = closure.latch === undefined
      ? []
      : Array.isArray(closure.latch)
        ? [...closure.latch]
        : [closure.latch as AutoMovieArchetypeWheeledChassis.Coupling];
    mountMoving(name, closure, latch);
  }
  for (const [name, seat] of Object.entries(input.seats ?? {})) mountMoving(name, seat);
  for (const [name, control] of Object.entries(input.cockpit ?? {})) mountMoving(name, control);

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
