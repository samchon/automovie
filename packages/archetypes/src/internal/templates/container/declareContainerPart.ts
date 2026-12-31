import type {
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartRef,
  IAutoMoviePartSlot,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeContainer } from "../../../templates/AutoMovieArchetypeContainer";

type RefMap = Record<string, IAutoMoviePartAssembly.IRef | IAutoMoviePartAssembly.ICourseRef>;
type BandMap = NonNullable<NonNullable<AutoMovieArchetypeContainer.Publish>["bands"]>;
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

/** Compose a container body with its optional lid, handle, contents, pour and fracture. */
export function declareContainerPart(input: AutoMovieArchetypeContainer.IInput): IAutoMoviePartAssembly {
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

  const publish = (name: string, slot: AutoMovieArchetypeContainer.ISlot): void => {
    for (const [out, own] of Object.entries(slot.publish?.ports ?? {}))
      add(ports, "ports", out, AutoMovieArchetypePart.ref(name, own));
    for (const [out, own] of Object.entries(slot.publish?.sites ?? {}))
      add(sites, "sites", out, AutoMovieArchetypePart.ref(name, own));
    for (const [out, own] of Object.entries(slot.publish?.controls ?? {}))
      add(controls, "controls", out, AutoMovieArchetypePart.ref(name, own));
    for (const [out, own] of Object.entries(slot.publish?.bands ?? {}))
      add(bands, "bands", out, AutoMovieArchetypePart.ref(name, own));
  };

  const mountFixed = (name: string, slot: AutoMovieArchetypeContainer.ISlot): void => {
    uses[name] = withDemand(slot.part, slot.demand);
    const joinName = slot.joinName ?? name;
    joins[joinName] = AutoMovieArchetypePart.fixed(
      slot.at,
      AutoMovieArchetypePart.ref(name, slot.joinPort ?? slot.demand.mount),
    );
    publish(name, slot);
  };

  if (input.lid !== undefined) {
    const lid = input.lid;
    uses.lid = withDemand(lid.part, lid.demand);
    const name = lid.joinName ?? "lid";
    joins[name] = axisOf(
      lid.joint,
      lid.at,
      AutoMovieArchetypePart.ref("lid", lid.joinPort ?? lid.demand.mount),
    );
    add(controls, "controls", name, { joint: name });
    publish("lid", lid);
  }
  if (input.handle !== undefined) mountFixed("handle", input.handle);
  if (input.contents !== undefined) {
    uses.contents = asUse(input.contents);
    joins.contents = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref(input.base, "base"),
      AutoMovieArchetypePart.ref("contents", "base"),
    );
  }
  if (input.pour !== undefined) mountFixed("pour", input.pour);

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
    ...(input.publish?.rig === undefined ? {} : { rig: input.publish.rig }),
    ...(input.fragments === undefined ? {} : { fragments: input.fragments }),
    ...(input.fracture === undefined
      ? {}
      : { flight: AutoMovieArchetypeMatter.fracture(input.fracture) }),
    ...(variants.length ? { variants } : {}),
  });
}
