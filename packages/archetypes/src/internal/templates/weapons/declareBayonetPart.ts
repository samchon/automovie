import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { buildAssembly } from "./buildAssembly";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;

/** Declare a socket bayonet with its blade offset over the slotted socket. */
export function declareBayonetPart(input: {
  readonly blade?: Measure;
  readonly socket?: Measure;
  readonly barrelRadius?: Measure;
  readonly crank?: Measure;
  readonly width?: Measure;
  readonly back?: Measure;
  readonly ridge?: Measure;
  readonly wall?: Measure;
  readonly slot?: Measure;
  readonly kg?: Measure;
  readonly colors?: Readonly<Partial<Record<"socket" | "blade", string>>>;
} = {}): IAutoMoviePartAssembly {
  const blade = input.blade ?? 0.43;
  const socket = input.socket ?? 0.1;
  const barrelRadius = input.barrelRadius ?? 0.011;
  const wall = input.wall ?? 0.0015;
  const crank = input.crank ?? 0.02;
  const width = input.width ?? 0.022;
  const outer = AutoMovieArchetypeMeasure.sum([barrelRadius, wall]);
  const socketColor = input.colors?.socket ?? "#55595f";
  const bladeColor = input.colors?.blade ?? "#9aa1a8";
  return buildAssembly({
    parts: {
      socket: {
        shape: {
          type: "tube",
          stations: [{ y: 0, outer, inner: barrelRadius }, { y: socket, outer, inner: barrelRadius }],
        },
        frame: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.product([-1, socket]), 0], []),
        material: "steel", color: socketColor, weight: { type: "allocated" },
      },
      blade: {
        shape: { type: "box", width, height: blade, depth: 0.008 },
        at: [0, AutoMovieArchetypeMeasure.product([0.5, blade]), crank],
        material: "steel", color: bladeColor, weight: { type: "allocated" },
      },
    },
    sites: {
      mount: AutoMovieArchetypeContact.round({
        frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []),
        radius: barrelRadius,
      }),
      grip: AutoMovieArchetypeContact.grip({
        frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.product([-0.5, socket]), 0], [0, 0, -1], [0, 1, 0]),
        length: socket,
        radius: outer,
      }),
      tip: AutoMovieArchetypeContact.point({
        frame: AutoMovieArchetypeLocalFrame.facing([0, blade, crank], [0, 0, 1], [0, 1, 0]),
      }),
    },
    totalKg: input.kg ?? 0.12,
  });
}
