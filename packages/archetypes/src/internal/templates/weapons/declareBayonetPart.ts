import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { buildAssembly } from "./buildAssembly";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;

/** Declare a socket bayonet with its triangular spine-ridged blade offset over the slotted socket. */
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
  const back = input.back ?? 0.008;
  const ridge = input.ridge ?? 0.014;
  const slot = input.slot ?? 0.004;
  const outer = AutoMovieArchetypeMeasure.sum([barrelRadius, wall]);
  const halfWidth = AutoMovieArchetypeMeasure.product([0.5, width]);
  const halfBack = AutoMovieArchetypeMeasure.product([0.5, back]);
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
      socketSlot: {
        shape: { type: "box", width: slot, height: AutoMovieArchetypeMeasure.product([0.5, socket]), depth: wall },
        at: [0, AutoMovieArchetypeMeasure.product([-0.75, socket]), outer],
        material: "steel", color: socketColor, weight: { type: "drawing" },
      },
      blade: {
        shape: {
          type: "extrusion",
          outer: [
            { x: AutoMovieArchetypeMeasure.product([-1, halfWidth]), y: AutoMovieArchetypeMeasure.product([-1, halfBack]) },
            { x: halfWidth, y: AutoMovieArchetypeMeasure.product([-1, halfBack]) },
            { x: 0, y: ridge },
          ],
          depth: blade,
        },
        frame: AutoMovieArchetypeLocalFrame.turns([0, 0, crank], [{ axis: "x", degrees: -90 }]),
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
