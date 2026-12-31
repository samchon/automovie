import type {
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartPort,
  IAutoMoviePartSlot,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeFlex } from "../../templates/mechanisms/AutoMovieArchetypeFlex";

type Frame = IAutoMoviePartPort["frame"];
type ExportRefs = Record<string, IAutoMoviePartAssembly.IRef | IAutoMoviePartAssembly.ICourseRef>;
type ExportBands = Record<
  string,
  NonNullable<NonNullable<AutoMovieArchetypeFlex.IBetweenInput["publish"]>["bands"]>[string]
>;

const IDENTITY: Frame = { type: "turns", xyz: [0, 0, 0], turns: [] };

/** One sagging span for each entry of `spans`. */
export function declareFlexBetween(input: AutoMovieArchetypeFlex.IBetweenInput): IAutoMoviePartAssembly {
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
  const bends: IAutoMoviePartAssembly.IBend[] = [];

  for (const [spanKey, span] of Object.entries(input.spans)) {
    const sag = `${spanKey}Sag`;
    const center = `flex/${spanKey}/center`;
    const centerPorts: Record<string, IAutoMoviePartPort> = {
      base: identityPort(),
    };

    for (const [memberKey, placed] of Object.entries(span.members)) {
      const mount = placed.joinPort ?? placed.demand.mount;
      uses[memberKey] = asUse(placed.part, placed.demand);
      centerPorts[`mount/${memberKey}`] = portOf(placed.place ?? IDENTITY);
      joins[placed.joinName ?? memberKey] = AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref(memberKey, mount),
        AutoMovieArchetypePart.ref(center, `mount/${memberKey}`),
      );
      publish(placed, memberKey, ports, sites, controls, bands);
      bends.push({ part: memberKey, by: sag, form: span.form });
    }
    for (const [carryKey, placed] of Object.entries(span.carries ?? {})) {
      const mount = placed.joinPort ?? placed.demand.mount;
      uses[carryKey] = asUse(placed.part, placed.demand);
      centerPorts[`mount/${carryKey}`] = portOf(placed.place ?? IDENTITY);
      joins[placed.joinName ?? carryKey] = AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref(carryKey, mount),
        AutoMovieArchetypePart.ref(center, `mount/${carryKey}`),
      );
      publish(placed, carryKey, ports, sites, controls, bands);
    }

    uses[center] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(centerPorts));
    joins[sag] = AutoMovieArchetypePart.slide(span.at, AutoMovieArchetypePart.ref(center, "base"), span.sag);
    controls[sag] = { joint: sag };
  }

  return AutoMovieArchetypePart.assemble({
    base: input.base,
    uses,
    joins,
    ...(bends.length ? { bends } : {}),
    ...(Object.keys(ports).length ? { ports } : {}),
    ...(Object.keys(sites).length ? { sites } : {}),
    ...(Object.keys(controls).length ? { controls } : {}),
    ...(Object.keys(bands).length ? { bands } : {}),
    ...(input.publish?.draw === undefined ? {} : { draw: input.publish.draw }),
    ...(input.publish?.ground === undefined ? {} : { ground: input.publish.ground }),
    ...(input.publish?.totalKg === undefined ? {} : { totalKg: input.publish.totalKg }),
    ...(input.publish?.rig === undefined ? {} : { rig: input.publish.rig }),
  });
}

function identityPort(): IAutoMoviePartPort {
  return { frame: IDENTITY, accepts: "base" };
}

function portOf(frame: Frame): IAutoMoviePartPort {
  return { frame, accepts: "base" };
}

function asUse(
  part: IAutoMoviePart | IAutoMoviePartUse,
  demand?: AutoMovieArchetypeFlex.Placed["demand"],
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
  placed: AutoMovieArchetypeFlex.Placed,
  key: string,
  ports: ExportRefs,
  sites: ExportRefs,
  controls: Record<string, IAutoMoviePartAssembly.Control>,
  bands: ExportBands,
): void {
  for (const [out, own] of Object.entries(placed.publish?.ports ?? {}))
    ports[out] = AutoMovieArchetypePart.ref(key, own);
  for (const [out, own] of Object.entries(placed.publish?.sites ?? {}))
    sites[out] = AutoMovieArchetypePart.ref(key, own);
  for (const [out, own] of Object.entries(placed.publish?.controls ?? {}))
    controls[out] = AutoMovieArchetypePart.ref(key, own);
  for (const [out, own] of Object.entries(placed.publish?.bands ?? {}))
    bands[out] = AutoMovieArchetypePart.ref(key, own);
}
