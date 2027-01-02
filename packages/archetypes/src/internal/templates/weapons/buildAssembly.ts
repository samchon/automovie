import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartDeclaredFrame,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Point = readonly [Measure, Measure, Measure];
type Bind<Value> = IAutoMovieModelDeclaration.IBind<Value, string>;

/** Compose one frame with placed leaves, public sites, ports, bands, bends, lines, groups and controls. */
export function buildAssembly(input: {
  readonly parts: Readonly<Record<string, {
    readonly shape: Bind<IAutoMoviePartLeaf.Shape>;
    /** Name the moving leaf that carries this placement in its local frame. */
    readonly carrier?: string;
    readonly at?: Point;
    readonly frame?: Bind<IAutoMoviePartDeclaredFrame>;
    readonly material?: string;
    readonly color?: string;
    readonly roughness?: number;
    readonly opacity?: number;
    readonly hollow?: true | Measure;
    readonly weight?: Bind<IAutoMoviePartLeaf.Weight>;
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
    readonly yields?: Bind<IAutoMoviePartLeaf["yields"]>;
    readonly ports?: Readonly<Record<string, IAutoMoviePartPort>>;
    readonly sites?: Readonly<Record<string, Bind<IAutoMoviePartLeaf.ISurface>>>;
    readonly motion?:
      | {
          readonly type: "slide";
          readonly range: readonly [Measure, Measure];
          readonly home?: IAutoMoviePartAxis["home"];
          readonly drive?: IAutoMoviePartAxis["drive"];
          readonly control?: string;
        }
      | {
          readonly type: "hinge";
          readonly range: IAutoMoviePartAxis["range"];
          readonly home?: IAutoMoviePartAxis["home"];
          readonly drive?: IAutoMoviePartAxis["drive"];
          readonly control?: string;
        };
  }>>;
  readonly sites?: Readonly<Record<string, Bind<IAutoMoviePartLeaf.ISurface>>>;
  readonly partSites?: Readonly<Record<string, ReturnType<typeof AutoMovieArchetypePart.ref>>>;
  readonly ports?: Readonly<Record<string, IAutoMoviePartPort>>;
  readonly partPorts?: Readonly<Record<string, { readonly part: string; readonly port: string }>>;
  readonly bands?: IAutoMoviePartAssembly["bands"];
  readonly bends?: IAutoMoviePartAssembly["bends"];
  readonly lines?: IAutoMoviePartAssembly["lines"];
  readonly groups?: IAutoMoviePartAssembly["groups"];
  readonly totalKg?: Measure;
  readonly rig?: IAutoMoviePartAssembly["rig"];
  readonly draw?: IAutoMoviePartAssembly["draw"];
}): IAutoMoviePartAssembly {
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const framePorts: Record<string, IAutoMoviePartPort> = {
    base: { frame: identity, accepts: "both" },
  };
  const mounts = new Map<string, Record<string, IAutoMoviePartPort>>();
  mounts.set("frame", framePorts);
  for (const [name, spec] of Object.entries(input.parts)) {
    const carrier = spec.carrier ?? "frame";
    const ports: Record<string, IAutoMoviePartPort> = mounts.get(carrier) ?? {};
    mounts.set(carrier, ports);
    ports[`part:${name}`] = {
      frame: spec.frame ?? AutoMovieArchetypeLocalFrame.turns(spec.at ?? [0, 0, 0], []),
      accepts: "support",
    };
  }
  for (const [name, port] of Object.entries(input.ports ?? {})) framePorts[name] = port;
  const measured = input.sites ?? {};
  for (const [name, site] of Object.entries(measured)) {
    if (!(name in framePorts)) framePorts[name] = { frame: site.frame, accepts: "support" };
  }
  const uses: Record<string, IAutoMoviePartUse> = {
    frame: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(framePorts, measured)),
  };
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const controls: Record<string, NonNullable<IAutoMoviePartAssembly["controls"]>[string]> = {};
  for (const [name, spec] of Object.entries(input.parts)) {
    const leaf = AutoMovieArchetypePart.leaf({
      element: {
        shape: spec.shape,
        ...(spec.material === undefined ? {} : { material: spec.material }),
        ...(spec.color === undefined ? {} : { color: spec.color }),
        ...(spec.roughness === undefined ? {} : { roughness: spec.roughness }),
        ...(spec.opacity === undefined ? {} : { opacity: spec.opacity }),
        ...(spec.hollow === undefined ? {} : { hollow: spec.hollow }),
        weight: spec.weight ?? { type: "allocated" },
      },
      ports: { base: { frame: identity, accepts: "both" }, ...mounts.get(name), ...(spec.ports ?? {}) },
      ...(spec.sites === undefined ? {} : { sites: spec.sites }),
      ...(spec.drawing === undefined ? {} : { drawing: spec.drawing }),
      ...(spec.yields === undefined ? {} : { yields: spec.yields }),
    });
    uses[name] = AutoMovieArchetypePart.use(leaf);
    const from = AutoMovieArchetypePart.ref(spec.carrier ?? "frame", `part:${name}`);
    const to = AutoMovieArchetypePart.ref(name, "base");
    if (spec.motion === undefined) {
      joins[name] = AutoMovieArchetypePart.fixed(from, to);
    } else {
      const options = {
        ...(spec.motion.home === undefined ? {} : { home: spec.motion.home }),
        ...(spec.motion.drive === undefined ? {} : { drive: spec.motion.drive }),
      };
      joins[name] = spec.motion.type === "hinge"
        ? AutoMovieArchetypePart.hinge(from, to, spec.motion.range, options)
        : AutoMovieArchetypePart.slide(
            from,
            to,
            spec.motion.range,
            options,
          );
      controls[spec.motion.control ?? name] = { joint: name };
    }
  }
  const ports: Record<string, ReturnType<typeof AutoMovieArchetypePart.ref>> = {
    base: AutoMovieArchetypePart.ref("frame", "base"),
  };
  for (const name of Object.keys(input.ports ?? {})) {
    ports[name] = AutoMovieArchetypePart.ref("frame", name);
  }
  for (const [name, ref] of Object.entries(input.partPorts ?? {})) {
    ports[name] = AutoMovieArchetypePart.ref(ref.part, ref.port);
  }
  const sites: Record<string, ReturnType<typeof AutoMovieArchetypePart.ref>> = {};
  for (const name of Object.keys(measured)) {
    sites[name] = AutoMovieArchetypePart.ref("frame", name);
    if (!(name in ports)) ports[name] = AutoMovieArchetypePart.ref("frame", name);
  }
  for (const [name, ref] of Object.entries(input.partSites ?? {})) {
    sites[name] = ref;
  }
  return AutoMovieArchetypePart.assemble({
    base: "frame",
    uses,
    joins,
    ports,
    sites,
    ...(Object.keys(controls).length > 0 ? { controls } : {}),
    ...(input.bands === undefined ? {} : { bands: input.bands }),
    ...(input.bends === undefined ? {} : { bends: input.bends }),
    ...(input.lines === undefined ? {} : { lines: input.lines }),
    ...(input.groups === undefined ? {} : { groups: input.groups }),
    ...(input.totalKg === undefined ? {} : { totalKg: input.totalKg }),
    ...(input.rig === undefined ? {} : { rig: input.rig }),
    ...(input.draw === undefined ? {} : { draw: input.draw }),
  });
}
