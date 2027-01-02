import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { buildAssembly } from "./buildAssembly";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;

const BAYONET_BUILD = {
  blade: 0.43,
  socket: 0.1,
  crank: 0.02,
  crankHeight: 0.02,
  width: 0.022,
  back: 0.008,
  ridge: 0.014,
  wall: 0.0015,
  gap: 0.0005,
  slot: 0.004,
  slotEnd: 0.026,
  mass: 0.12,
} as const;

/** Declare a socket bayonet with its triangular spine-ridged blade offset over the slotted socket. */
export function declareBayonetPart(input: {
  readonly blade?: Measure;
  readonly socket?: Measure;
  readonly barrelRadius?: Measure;
  readonly crank?: Measure;
  readonly crankHeight?: Measure;
  readonly width?: Measure;
  readonly back?: Measure;
  readonly ridge?: Measure;
  readonly wall?: Measure;
  readonly gap?: Measure;
  readonly slot?: Measure;
  readonly slotEnd?: Measure;
  readonly kg?: Measure;
  readonly colors?: Readonly<Partial<Record<"socket" | "blade", string>>>;
} = {}): IAutoMoviePartAssembly {
  const blade = input.blade ?? BAYONET_BUILD.blade;
  const socket = input.socket ?? BAYONET_BUILD.socket;
  const barrelRadius = input.barrelRadius ?? 0.011;
  const wall = input.wall ?? BAYONET_BUILD.wall;
  const gap = input.gap ?? BAYONET_BUILD.gap;
  const crank = input.crank ?? BAYONET_BUILD.crank;
  const crankHeight = input.crankHeight ?? BAYONET_BUILD.crankHeight;
  const width = input.width ?? BAYONET_BUILD.width;
  const back = input.back ?? BAYONET_BUILD.back;
  const ridge = input.ridge ?? BAYONET_BUILD.ridge;
  const slot = input.slot ?? BAYONET_BUILD.slot;
  const slotEnd = input.slotEnd ?? BAYONET_BUILD.slotEnd;
  const inner = AutoMovieArchetypeMeasure.sum([barrelRadius, gap]);
  const outer = AutoMovieArchetypeMeasure.sum([inner, wall]);
  const halfWidth = AutoMovieArchetypeMeasure.product([0.5, width]);
  const halfBack = AutoMovieArchetypeMeasure.product([0.5, back]);
  const slotHeight = AutoMovieArchetypeMeasure.difference(socket, slotEnd);
  const slotMidY = AutoMovieArchetypeMeasure.product([-0.5, AutoMovieArchetypeMeasure.sum([socket, slotEnd])]);
  const socketColor = input.colors?.socket ?? "#55595f";
  const bladeColor = input.colors?.blade ?? "#9aa1a8";
  return buildAssembly({
    parts: {
      socket: {
        shape: {
          type: "tube",
          stations: [{ y: 0, outer, inner }, { y: socket, outer, inner }],
        },
        frame: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.product([-1, socket]), 0], []),
        material: "steel", color: socketColor, weight: { type: "allocated" },
      },
      socketSlot: {
        shape: { type: "box", width: slot, height: slotHeight, depth: wall },
        at: [0, slotMidY, outer],
        material: "steel", color: socketColor, weight: { type: "drawing" },
      },
      crankNeck: {
        shape: { type: "box", width: back, height: crankHeight, depth: crank },
        at: [0, AutoMovieArchetypeMeasure.product([-0.5, crankHeight]), AutoMovieArchetypeMeasure.product([0.5, crank])],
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
    totalKg: input.kg ?? BAYONET_BUILD.mass,
  });
}
