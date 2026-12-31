import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartSlot,
  IAutoMoviePartUse,
  IAutoMovieRigChannel,
} from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeFlex } from "../../templates/mechanisms/AutoMovieArchetypeFlex";

type ExportRefs = Record<string, IAutoMoviePartAssembly.IRef | IAutoMoviePartAssembly.ICourseRef>;
type ExportBands = Record<
  string,
  NonNullable<NonNullable<AutoMovieArchetypeFlex.IFromInput["publish"]>["bands"]>[string]
>;
type BoundSpec = IAutoMovieModelDeclaration.IBind<
  IAutoMoviePartAssembly.IFreeBend.ISpec,
  string
>;

/** Bending members fixed to a carrier, driven together or by their free hinges. */
export function declareFlexFrom(input: AutoMovieArchetypeFlex.IFromInput): IAutoMoviePartAssembly {
  const uses: Record<string, IAutoMoviePartUse> = {
    [input.base]: asUse(input.body),
  };
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {
    ...(input.publish?.controls ?? {}),
  };
  const ports: ExportRefs = { ...(input.publish?.ports ?? {}) };
  const sites: ExportRefs = { ...(input.publish?.sites ?? {}) };
  const bands: ExportBands = { ...(input.publish?.bands ?? {}) };
  const bends: IAutoMoviePartAssembly.IFreeBend[] = [];
  const addedChannels: IAutoMovieRigChannel[] = [];
  let by: BoundSpec["by"];

  if (input.drive !== undefined) {
    if ("name" in input.drive) {
      const name = input.drive.name;
      addedChannels.push({
        id: name,
        unit: "share",
        range: { least: input.drive.bothWays === true ? -1 : 0, most: 1 },
        rest: 0,
      });
      controls[name] = { channel: name };
      by = { coordinate: { of: name }, full: 1 };
    } else {
      const name = input.drive.by;
      if (!Object.hasOwn(controls, name)) controls[name] = { channel: name };
      by = { coordinate: { of: input.drive.by }, full: input.drive.full };
    }
  }

  for (const [key, entry] of Object.entries(input.members)) {
    const { member, bend } = entry;
    const mount = member.joinPort ?? member.demand.mount;
    uses[key] = asUse(member.part, member.demand);
    if ("use" in member.at)
      joins[member.joinName ?? key] = AutoMovieArchetypePart.fixed(
        member.at,
        AutoMovieArchetypePart.ref(key, mount),
      );
    publish(member, key, ports, sites, controls, bands);
    const spec: BoundSpec = by === undefined ? bend : { ...bend, by };
    bends.push({ form: "free", part: key, bend: spec });
  }

  const rig = input.publish?.rig === undefined
    ? addedChannels.length
      ? { channels: addedChannels }
      : undefined
    : addedChannels.length
      ? {
          ...input.publish.rig,
          channels: [...(input.publish.rig.channels ?? []), ...addedChannels],
        }
      : input.publish.rig;

  return AutoMovieArchetypePart.assemble({
    base: input.base,
    uses,
    joins,
    ...(bends.length ? { bends } : {}),
    ...(Object.keys(ports).length ? { ports } : {}),
    ...(Object.keys(sites).length ? { sites } : {}),
    ...(Object.keys(controls).length ? { controls } : {}),
    ...(Object.keys(bands).length ? { bands } : {}),
    ...(rig === undefined ? {} : { rig }),
    ...(input.publish?.draw === undefined ? {} : { draw: input.publish.draw }),
    ...(input.publish?.ground === undefined ? {} : { ground: input.publish.ground }),
    ...(input.publish?.totalKg === undefined ? {} : { totalKg: input.publish.totalKg }),
  });
}

function asUse(
  part: IAutoMoviePart | IAutoMoviePartUse,
  demand?: AutoMovieArchetypeFlex.IFromInput["members"][string]["member"]["demand"],
): IAutoMoviePartUse {
  const source: IAutoMoviePartUse = "part" in part ? part : AutoMovieArchetypePart.use(part);
  if (demand === undefined) return source;
  const prior: IAutoMoviePartSlot["demand"] = source.slot?.demand;
  return {
    ...source,
    slot: {
      ...source.slot,
      demand: prior === undefined ? demand : {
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

function publish(
  member: AutoMovieArchetypeFlex.IFromInput["members"][string]["member"],
  key: string,
  ports: ExportRefs,
  sites: ExportRefs,
  controls: Record<string, IAutoMoviePartAssembly.Control>,
  bands: ExportBands,
): void {
  for (const [out, own] of Object.entries(member.publish?.ports ?? {}))
    ports[out] = AutoMovieArchetypePart.ref(key, own);
  for (const [out, own] of Object.entries(member.publish?.sites ?? {}))
    sites[out] = AutoMovieArchetypePart.ref(key, own);
  for (const [out, own] of Object.entries(member.publish?.controls ?? {}))
    controls[out] = AutoMovieArchetypePart.ref(key, own);
  for (const [out, own] of Object.entries(member.publish?.bands ?? {}))
    bands[out] = AutoMovieArchetypePart.ref(key, own);
}
