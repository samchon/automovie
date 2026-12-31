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
import { AutoMovieArchetypeFlex } from "../../../templates/AutoMovieArchetypeFlex";
import type { AutoMovieArchetypeTensionMechanism } from "../../../templates/AutoMovieArchetypeTensionMechanism";

type RefMap = Record<string, IAutoMoviePartAssembly.IRef | IAutoMoviePartAssembly.ICourseRef>;
type BandMap = NonNullable<NonNullable<AutoMovieArchetypeTensionMechanism.Publish>["bands"]>;
type ControlMap = Record<string, IAutoMoviePartAssembly.Control>;
type LineMap = Record<string, NonNullable<IAutoMoviePartAssembly["lines"]>[string]>;
type RigChannels = NonNullable<NonNullable<AutoMovieArchetypeTensionMechanism.Publish["rig"]>["channels"]>;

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
  follows: AutoMovieArchetypeTensionMechanism.IRatio | AutoMovieArchetypeTensionMechanism.IStroke | undefined,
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
  follows: AutoMovieArchetypeTensionMechanism.IRatio | AutoMovieArchetypeTensionMechanism.IStroke,
): IAutoMovieModelDeclaration.IBind<IAutoMovieModelCoupling, string> {
  const pair = { id: joinName + "Follows", leader: follows.leader, follower: joinName };
  return "ratio" in follows
    ? AutoMovieArchetypeCoupling.follow(pair, follows.ratio, follows.offset)
    : AutoMovieArchetypeCoupling.stroke(pair, follows.stroke === true ? undefined : follows.stroke);
}

/** Compose flexing limbs with routed lines, mounted linkages and couplings. */
export function declareTensionMechanism(
  input: AutoMovieArchetypeTensionMechanism.IInput,
): IAutoMoviePartAssembly {
  const flex = AutoMovieArchetypeFlex.from({
    base: input.base,
    body: input.body,
    ...(input.drive === undefined ? {} : { drive: input.drive }),
    members: input.limbs ?? {},
    ...(input.publish === undefined ? {} : { publish: input.publish }),
  });
  const uses: Record<string, IAutoMoviePartUse> = { ...flex.uses };
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = { ...flex.joins };
  const controls: ControlMap = { ...(flex.controls ?? {}) };
  const ports: RefMap = { ...(flex.ports ?? {}) };
  const sites: RefMap = { ...(flex.sites ?? {}) };
  const bands: BandMap = { ...(flex.bands ?? {}) };
  const lines: LineMap = { ...(flex.lines ?? {}) };
  const variants: IAutoMoviePartAssembly.IVariant[] = [...(flex.variants ?? [])];
  const couplings: IAutoMovieModelDeclaration.IBind<IAutoMovieModelCoupling, string>[] = [
    ...(flex.rig?.couplings ?? []),
  ];
  const channels: RigChannels[number][] = [];
  for (const channel of flex.rig?.channels ?? [])
    channels.push(channel as unknown as RigChannels[number]);
  for (const channel of input.channels ?? [])
    channels.push(channel as unknown as RigChannels[number]);

  const add = <Map extends object>(
    map: Map,
    field: "ports" | "sites" | "controls" | "bands" | "lines" | "uses" | "joins",
    name: string,
    value: unknown,
  ): void => {
    const record = map as Record<string, unknown>;
    if (Object.hasOwn(record, name)) {
      variants.push({ when: [], [field]: { [name]: value } } as IAutoMoviePartAssembly.IVariant);
    } else {
      Object.defineProperty(record, name, { value, enumerable: true, writable: true, configurable: true });
    }
  };

  const mount = (name: string, slot: AutoMovieArchetypeTensionMechanism.ILink): void => {
    add(uses, "uses", name, withDemand(slot.part, slot.demand));
    const joinName = slot.joinName ?? name;
    add(joins, "joins", joinName, axisOf(
      slot.joint,
      slot.at,
      AutoMovieArchetypePart.ref(name, slot.joinPort ?? slot.demand.mount),
      slot.follows,
    ));
    add(controls, "controls", joinName, { joint: joinName });
    if (slot.follows !== undefined) couplings.push(couplingOf(joinName, slot.follows));
    for (const [out, own] of Object.entries(slot.publish?.ports ?? {}))
      add(ports, "ports", out, AutoMovieArchetypePart.ref(name, own));
    for (const [out, own] of Object.entries(slot.publish?.sites ?? {}))
      add(sites, "sites", out, AutoMovieArchetypePart.ref(name, own));
    for (const [out, own] of Object.entries(slot.publish?.controls ?? {}))
      add(controls, "controls", out, AutoMovieArchetypePart.ref(name, own));
    for (const [out, own] of Object.entries(slot.publish?.bands ?? {}))
      add(bands, "bands", out, AutoMovieArchetypePart.ref(name, own));
  };

  for (const [name, slot] of Object.entries(input.catches ?? {})) mount(name, slot);
  for (const [name, slot] of Object.entries(input.triggers ?? {})) mount(name, slot);
  for (const [name, slot] of Object.entries(input.cranks ?? {})) mount(name, slot);
  for (const [name, line] of Object.entries(input.lines ?? {})) {
    add(lines, "lines", name, line);
  }
  couplings.push(...(input.couplings ?? []));

  const appendRig = channels.length === 0 && couplings.length === 0;
  const rig = appendRig
    ? flex.rig
    : {
        ...flex.rig,
        ...(channels.length ? { channels } : {}),
        ...(couplings.length ? { couplings } : {}),
      };

  return {
    ...flex,
    uses,
    joins,
    ...(Object.keys(ports).length ? { ports } : {}),
    ...(Object.keys(sites).length ? { sites } : {}),
    ...(Object.keys(controls).length ? { controls } : {}),
    ...(Object.keys(bands).length ? { bands } : {}),
    ...(Object.keys(lines).length ? { lines } : {}),
    ...(rig === undefined ? {} : { rig }),
    ...(input.draw === undefined ? {} : { draw: input.draw }),
    ...(input.ground === undefined ? {} : { ground: input.ground }),
    ...(variants.length ? { variants } : {}),
  };
}
