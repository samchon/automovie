import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { buildAssembly } from "./buildAssembly";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Part = Parameters<typeof buildAssembly>[0]["parts"][string];

/** Declare a staff, spear or lance with its shaft, sites and head. */
export function declarePolearmPart(input: {
  readonly kind?: "staff" | "spear" | "lance";
  readonly length?: Measure;
  readonly diameter?: Measure;
  readonly headLength?: Measure;
  readonly headWidth?: Measure;
  readonly headMass?: Measure;
  readonly gripHeight?: Measure;
  readonly kg?: Measure;
  readonly colors?: Readonly<Partial<Record<"shaft" | "head", string>>>;
} = {}): IAutoMoviePartAssembly {
  const kind = input.kind ?? "spear";
  const defaults = kind === "staff"
    ? { length: 2.25, mass: 1.4, head: 0 }
    : kind === "lance"
      ? { length: 2.76, mass: 2.19, head: 0.5 }
      : { length: 3.04, mass: 1.93, head: 0.54 };
  const length = input.length ?? defaults.length;
  const diameter = input.diameter ?? 0.02;
  const radius = AutoMovieArchetypeMeasure.product([0.5, diameter]);
  const headLength = kind === "staff" ? 0 : (input.headLength ?? defaults.head);
  const shaftLength = AutoMovieArchetypeMeasure.difference(length, headLength);
  const colors = {
    shaft: input.colors?.shaft ?? "#8a6a44",
    head: input.colors?.head ?? "#8a8d91",
  };
  const parts: Record<string, Part> = {
    shaft: {
      shape: { type: "tube", stations: [{ y: 0, outer: radius }, { y: shaftLength, outer: radius }] },
      material: "wood", color: colors.shaft, weight: { type: "allocated" },
    },
  };
  if (headLength !== 0) {
    parts.head = {
      shape: { type: "box", width: input.headWidth ?? 0.04, height: headLength, depth: 0.012 },
      at: [0, AutoMovieArchetypeMeasure.sum([shaftLength, AutoMovieArchetypeMeasure.product([0.5, headLength])]), 0],
      material: "steel", color: colors.head,
      weight: input.headMass === undefined ? { type: "allocated" } : { type: "measured", kg: input.headMass },
    };
  }
  const sites: Record<string, IAutoMovieModelDeclaration.IBind<import("@automovie/interface").IAutoMoviePartLeaf.ISurface, string>> = {
    butt: AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, -1, 0], [1, 0, 0]),
    }),
    point: AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.facing([0, length, 0], [0, 1, 0], [1, 0, 0]),
    }),
    shaftGrip: AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.product([0.5, shaftLength]), 0], [0, 0, -1], [0, 1, 0]),
      length: shaftLength,
      radius,
    }),
    tip: AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.facing([0, length, 0], [0, 1, 0], [1, 0, 0]),
    }),
  };
  if (input.gripHeight !== undefined || kind === "lance") {
    const gripY = input.gripHeight ?? AutoMovieArchetypeMeasure.product([0.5, shaftLength]);
    sites.grip = AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing([0, gripY, 0], [0, 0, -1], [0, 1, 0]),
      length: 0.15,
      radius,
    });
  }
  return buildAssembly({
    parts,
    sites,
    totalKg: input.kg ?? defaults.mass,
  });
}
