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

/** Compose one frame with placed leaves, public sites, ports and optional driven parts. */
export function buildAssembly(input: {
  readonly draw?: IAutoMoviePartAssembly["draw"];
  readonly parts: Readonly<Record<string, {
    readonly shape: Bind<IAutoMoviePartLeaf.Shape>;
    readonly at?: Point;
    readonly frame?: Bind<IAutoMoviePartDeclaredFrame>;
    readonly baseFrame?: Bind<IAutoMoviePartDeclaredFrame>;
    readonly material?: string;
    readonly color?: string;
    readonly roughness?: number;
    readonly opacity?: number;
    readonly hollow?: true | Measure;
    readonly weight?: Bind<IAutoMoviePartLeaf.Weight>;
    readonly drawing?: IAutoMoviePartLeaf["drawing"];
    readonly yields?: Bind<IAutoMoviePartLeaf["yields"]>;
    readonly sites?: Readonly<Record<string, Bind<IAutoMoviePartLeaf.ISurface>>>;
    readonly ports?: Readonly<Record<string, IAutoMoviePartPort>>;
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
  readonly ports?: Readonly<Record<string, IAutoMoviePartPort>>;
  readonly groups?: IAutoMoviePartAssembly["groups"];
  readonly forwardGroups?: IAutoMoviePartAssembly["forwardGroups"];
  readonly extraUses?: Readonly<Record<string, IAutoMoviePartUse>>;
  readonly extraJoins?: Readonly<Record<string, IAutoMoviePartAssembly["joins"][string]>>;
  readonly extraPorts?: Readonly<Record<string, IAutoMoviePartAssembly.IRef>>;
  readonly extraSites?: Readonly<Record<string, IAutoMoviePartAssembly.IRef>>;
  readonly extraControls?: Readonly<Record<string, IAutoMoviePartAssembly.Control>>;
  readonly totalKg?: Measure;
  readonly rig?: IAutoMoviePartAssembly["rig"];
}): IAutoMoviePartAssembly {
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const framePorts: Record<string, IAutoMoviePartPort> = {
    base: { frame: identity, accepts: "both" },
  };
  for (const [name, spec] of Object.entries(input.parts)) {
    framePorts[`part:${name}`] = {
      frame: spec.frame ?? AutoMovieArchetypeLocalFrame.turns(spec.at ?? [0, 0, 0], []),
      accepts: "support",
    };
  }
  for (const [name, port] of Object.entries(input.ports ?? {})) framePorts[name] = port;
  const measured = input.sites ?? {};
  const uses: Record<string, IAutoMoviePartUse> = {
    frame: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(framePorts, measured)),
    ...(input.extraUses ?? {}),
  };
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {
    ...(input.extraJoins ?? {}),
  };
  const controls: Record<string, NonNullable<IAutoMoviePartAssembly["controls"]>[string]> = {
    ...(input.extraControls ?? {}),
  };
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
      ports: {
        base: { frame: spec.baseFrame ?? identity, accepts: "both" },
        ...(spec.ports ?? {}),
      },
      ...(spec.sites === undefined ? {} : { sites: spec.sites }),
      ...(spec.drawing === undefined ? {} : { drawing: spec.drawing }),
      ...(spec.yields === undefined ? {} : { yields: spec.yields }),
    });
    uses[name] = AutoMovieArchetypePart.use(leaf);
    const from = AutoMovieArchetypePart.ref("frame", `part:${name}`);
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
    ...(input.extraPorts ?? {}),
  };
  for (const name of Object.keys(input.ports ?? {})) {
    ports[name] = AutoMovieArchetypePart.ref("frame", name);
  }
  const sites: Record<string, ReturnType<typeof AutoMovieArchetypePart.ref>> = {
    ...(input.extraSites ?? {}),
  };
  for (const name of Object.keys(measured)) {
    sites[name] = AutoMovieArchetypePart.ref("frame", name);
  }
  return AutoMovieArchetypePart.assemble({
    ...(input.draw === undefined ? {} : { draw: input.draw }),
    base: "frame",
    uses,
    ...(input.groups === undefined ? {} : { groups: input.groups }),
    ...(input.forwardGroups === undefined ? {} : { forwardGroups: input.forwardGroups }),
    joins,
    ports,
    sites,
    ...(Object.keys(controls).length > 0 ? { controls } : {}),
    ...(input.totalKg === undefined ? {} : { totalKg: input.totalKg }),
    ...(input.rig === undefined ? {} : { rig: input.rig }),
  });
}
