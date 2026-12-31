import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartPort } from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";

type M = IAutoMovieModelDeclaration.IExpression<string>;

const BANDED_BAR = AutoMovieArchetypeFinish.turned({
  meridian: [
    [0.8, 0], [1, 0, 0.2], [1, 0.2], [0.95, 0.201], [0.95, 0.4],
    [1, 0.401], [1, 0.599], [0.95, 0.6], [0.95, 0.799], [1, 0.8],
    [1, 1, -0.2], [0.8, 1],
  ],
});

/** Declare a crossbar lying along X with half-round end pieces flat at y = 0 and its bar site at the origin. */
export function declareCrossbarPart(input: {
  readonly kind?: "highJump" | "poleVault";
  readonly length?: M;
  readonly diameter?: M;
  readonly endLength?: M;
  readonly endWidth?: M;
  readonly barKg?: M;
  readonly colors?: Readonly<Partial<Record<"bar" | "end", string>>>;
} = {}): IAutoMoviePartAssembly {
  const kind = input.kind ?? "highJump";
  const length = input.length ?? (kind === "poleVault" ? 4.5 : 4);
  const diameter = input.diameter ?? 0.03;
  const endLength = input.endLength ?? 0.15;
  const endWidth = input.endWidth ?? 0.03;
  const barKg = input.barKg ?? (kind === "poleVault" ? 1.8 : 2);
  const colors = { bar: "#e8c547", end: "#2c2f33", ...input.colors };

  const radius = AutoMovieArchetypeMeasure.product([0.5, diameter]);
  const half = AutoMovieArchetypeMeasure.product([0.5, endWidth]);
  const rodLength = AutoMovieArchetypeMeasure.difference(length, AutoMovieArchetypeMeasure.product([2, endLength]));
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);

  const rodLeaf = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "tube", stations: [{ y: 0, outer: radius }, { y: rodLength, outer: radius }] },
      material: "composite",
      color: colors.bar,
      weight: { type: "allocated" },
    },
    ports: { base: { frame: identity, accepts: "both" } },
    drawing: BANDED_BAR,
  });

  const makeEnd = () => AutoMovieArchetypePart.leaf({
    element: {
      shape: {
        type: "extrusion",
        outer: [{ center: { x: 0, y: 0 }, radii: { x: half, y: half }, from: 0, to: 180 }],
        depth: endLength,
      },
      material: "composite",
      color: colors.end,
      weight: { type: "allocated" },
    },
    ports: { base: { frame: identity, accepts: "both" } },
  });

  const site = AutoMovieArchetypeContact.grip({
    frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []),
    length,
    radius,
    holds: { turnX: { type: "open" } },
  });

  const endOffset = AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.difference(length, endLength)]);
  const ports: Record<string, IAutoMoviePartPort> = {
    base: { frame: identity, accepts: "both" },
    rodMount: {
      frame: AutoMovieArchetypeLocalFrame.turns(
        [AutoMovieArchetypeMeasure.difference(endLength, AutoMovieArchetypeMeasure.product([0.5, length])), 0, 0],
        [{ axis: "z", degrees: -90 }],
      ),
      accepts: "support",
    },
    leftEndMount: { frame: AutoMovieArchetypeLocalFrame.facing([endOffset, 0, 0], [0, 1, 0], [0, 0, 1]), accepts: "support" },
    rightEndMount: { frame: AutoMovieArchetypeLocalFrame.facing([AutoMovieArchetypeMeasure.product([-1, endOffset]), 0, 0], [0, 1, 0], [0, 0, 1]), accepts: "support" },
    bar: { frame: site.frame, accepts: "support" },
  };
  const frame = AutoMovieArchetypePart.frame(ports, { bar: site });

  return AutoMovieArchetypePart.assemble({
    base: "frame",
    uses: {
      frame: AutoMovieArchetypePart.use(frame),
      rod: AutoMovieArchetypePart.use(rodLeaf),
      leftEnd: AutoMovieArchetypePart.use(makeEnd()),
      rightEnd: AutoMovieArchetypePart.use(makeEnd()),
    },
    joins: {
      rod: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "rodMount"), AutoMovieArchetypePart.ref("rod", "base")),
      leftEnd: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "leftEndMount"), AutoMovieArchetypePart.ref("leftEnd", "base")),
      rightEnd: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "rightEndMount"), AutoMovieArchetypePart.ref("rightEnd", "base")),
    },
    ports: { base: AutoMovieArchetypePart.ref("frame", "base"), bar: AutoMovieArchetypePart.ref("frame", "bar") },
    sites: { bar: AutoMovieArchetypePart.ref("frame", "bar") },
    totalKg: barKg,
  });
}
