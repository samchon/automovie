import type {
  IAutoMovieModelCoupling,
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartFrameOnly,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypePosed } from "../../templates/mechanisms/AutoMovieArchetypePosed";
import { mountJoint } from "./mountJoint";

const IDENTITY = { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] } as const;

/** Lay bodies in one common rest frame and join them about stated axes. */
export function declarePosedPart(input: AutoMovieArchetypePosed.IInput): IAutoMoviePartAssembly {
  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const ports: Record<string, IAutoMoviePartRef> = {};
  const sites: Record<string, IAutoMoviePartRef> = {};
  const bands: Record<string, IAutoMoviePartAssembly.IRef> = {};
  const variants: IAutoMoviePartAssembly.IVariant[] = [];
  const couplings: IAutoMovieModelDeclaration.IBind<IAutoMovieModelCoupling, string>[] = [
    ...(input.publish?.rig?.couplings ?? []),
  ];

  const framePorts: Record<string, Record<string, IAutoMoviePartPort>> = {};
  const frameSites: Record<string, NonNullable<IAutoMoviePartFrameOnly["sites"]>> = {};
  const port = (body: string): Record<string, IAutoMoviePartPort> =>
    (framePorts[body] ??= {});
  const bodySite = (body: string): NonNullable<IAutoMoviePartFrameOnly["sites"]> =>
    (frameSites[body] ??= {});

  for (const [body, spec] of Object.entries(input.bodies)) {
    const own = port(body);
    if (body === input.base) own.base = { frame: IDENTITY, accepts: "both" };
    Object.assign(own, spec.ports ?? {});
    Object.assign(bodySite(body), spec.sites ?? {});
    for (const [name, member] of Object.entries(spec.members)) {
      const { part, demand, joinPort, joinName, publish, place } = member;
      const useKey = `${body}/${name}`;
      own[name] = { frame: place ?? IDENTITY, accepts: "both" };
      const source = "part" in part ? part : AutoMovieArchetypePart.use(part);
      const prior = source.slot?.demand;
      uses[useKey] = {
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
      const join = joinName ?? name;
      const from = AutoMovieArchetypePart.ref(body, name);
      const to = AutoMovieArchetypePart.ref(useKey, joinPort ?? demand.mount);
      if (Object.hasOwn(joins, join))
        variants.push({ when: [], joins: { [join]: AutoMovieArchetypePart.fixed(from, to) } });
      else joins[join] = AutoMovieArchetypePart.fixed(from, to);
      for (const [out, ownPort] of Object.entries(publish?.controls ?? {}))
        controls[out] = AutoMovieArchetypePart.ref(useKey, ownPort);
      for (const [out, ownPort] of Object.entries(publish?.ports ?? {}))
        ports[out] = AutoMovieArchetypePart.ref(useKey, ownPort);
      for (const [out, ownPort] of Object.entries(publish?.sites ?? {}))
        sites[out] = AutoMovieArchetypePart.ref(useKey, ownPort);
      for (const [out, ownPort] of Object.entries(publish?.bands ?? {}))
        bands[out] = AutoMovieArchetypePart.ref(useKey, ownPort);
    }
  }

  for (const [id, joint] of Object.entries(input.joints ?? {})) {
    const frame = joint.axis;
    const on = port(joint.on);
    const moves = port(joint.moves);
    on[`joint:${id}`] = { frame, accepts: "support" };
    moves[`joint:${id}`] = { frame, accepts: "base" };
    const from = AutoMovieArchetypePart.ref(joint.on, `joint:${id}`);
    const to = AutoMovieArchetypePart.ref(joint.moves, `joint:${id}`);
    const mounted = mountJoint({
      id,
      from,
      to,
      joint: joint.joint,
      follows: joint.follows,
      locks: joint.locks,
    });
    if (mounted.when === undefined) {
      if (Object.hasOwn(joins, id)) variants.push({ when: [], joins: { [id]: mounted.joint } });
      else joins[id] = mounted.joint;
      if (Object.hasOwn(controls, id)) variants.push({ when: [], controls: { [id]: mounted.control } });
      else controls[id] = mounted.control;
      if (mounted.coupling !== undefined) couplings.push(mounted.coupling);
    } else {
      variants.push({
        when: [mounted.when.moving],
        joins: { [id]: mounted.joint },
        controls: { [id]: mounted.control },
        ...(mounted.coupling === undefined ? {} : { rig: { couplings: [mounted.coupling] } }),
      });
      variants.push({
        when: [mounted.when.fixed],
        joins: { [id]: mounted.fixed! },
      });
    }
  }

  for (const [body] of Object.entries(input.bodies)) {
    uses[body] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(port(body), bodySite(body)));
  }

  const rig = couplings.length === 0
    ? input.publish?.rig
    : { ...input.publish?.rig, couplings };
  return AutoMovieArchetypePart.assemble({
    base: input.base,
    uses,
    joins,
    ...(Object.keys(controls).length === 0 && input.publish?.controls === undefined
      ? {}
      : { controls: { ...(input.publish?.controls ?? {}), ...controls } }),
    ports: {
      ...(input.publish?.ports ?? {}),
      base: AutoMovieArchetypePart.ref(input.base, "base"),
      ...ports,
    },
    ...(Object.keys(sites).length === 0 && input.publish?.sites === undefined
      ? {}
      : { sites: { ...(input.publish?.sites ?? {}), ...sites } }),
    ...(Object.keys(bands).length === 0 && input.publish?.bands === undefined
      ? {}
      : { bands: { ...(input.publish?.bands ?? {}), ...bands } }),
    ...(input.publish?.draw === undefined ? {} : { draw: input.publish.draw }),
    ...(input.publish?.ground === undefined ? {} : { ground: input.publish.ground }),
    ...(input.publish?.totalKg === undefined ? {} : { totalKg: input.publish.totalKg }),
    ...(rig === undefined ? {} : { rig }),
    ...(variants.length === 0 ? {} : { variants }),
  });
}
