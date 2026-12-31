import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { buildAssembly } from "./buildAssembly";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Part = Parameters<typeof buildAssembly>[0]["parts"][string];

/** Declare a sword, sabre, katana, rapier, dagger or knife with blade and grip places. */
export function declareSwordPart(input: {
  readonly kind?: "longsword" | "armingSword" | "sabre" | "katana" | "rapier" | "dagger" | "knife";
  readonly model?: string;
  readonly bladeLength?: Measure;
  readonly bladeWidth?: Measure;
  readonly bladeKg?: Measure;
  readonly hiltLength?: Measure;
  readonly kg?: Measure;
  readonly colors?: Readonly<Partial<Record<"blade" | "guard" | "grip" | "pommel", string>>>;
  readonly [key: string]: unknown;
} = {}): IAutoMoviePartAssembly {
  const kind = input.kind ?? "longsword";
  const defaults = {
    longsword: { bladeLength: 0.8, bladeWidth: 0.052, hiltLength: 0.168, mass: 1.2, double: true, reverse: false },
    armingSword: { bladeLength: 0.8, bladeWidth: 0.046, hiltLength: 0.168, mass: 1.1, double: true, reverse: false },
    sabre: { bladeLength: 0.7, bladeWidth: 0.04, hiltLength: 0.13, mass: 0.83, double: false, reverse: false },
    katana: { bladeLength: 0.7, bladeWidth: 0.032, hiltLength: 0.265, mass: 1.05, double: false, reverse: false },
    rapier: { bladeLength: 1.0, bladeWidth: 0.026, hiltLength: 0.16, mass: 1.0, double: true, reverse: false },
    dagger: { bladeLength: 0.3, bladeWidth: 0.034, hiltLength: 0.145, mass: 0.35, double: true, reverse: true },
    knife: { bladeLength: 0.18, bladeWidth: 0.03, hiltLength: 0.1236, mass: 0.32, double: false, reverse: true },
  }[kind]!;
  const bladeLength = input.bladeLength ?? defaults.bladeLength;
  const bladeWidth = input.bladeWidth ?? defaults.bladeWidth;
  const hiltLength = input.hiltLength ?? defaults.hiltLength;
  const colors = {
    blade: input.colors?.blade ?? "#c9ccd1",
    guard: input.colors?.guard ?? "#8a8d91",
    grip: input.colors?.grip ?? "#4a3324",
    pommel: input.colors?.pommel ?? "#8a8d91",
  };
  const thickness = kind === "knife" ? 0.0045 : 0.006;
  const halfHilt = AutoMovieArchetypeMeasure.product([0.5, hiltLength]);
  const parts: Record<string, Part> = {
    blade: {
      shape: { type: "box", width: bladeWidth, height: bladeLength, depth: thickness },
      at: [0, AutoMovieArchetypeMeasure.product([0.5, bladeLength]), 0],
      material: "steel", color: colors.blade, weight: { type: "allocated" },
    },
    guard: {
      shape: { type: "box", width: AutoMovieArchetypeMeasure.product([1.2, bladeWidth]), height: 0.012, depth: 0.04 },
      at: [0, 0, 0],
      material: "steel", color: colors.guard, weight: { type: "allocated" },
    },
    grip: {
      shape: { type: "tube", stations: [{ y: 0, outer: 0.016 }, { y: hiltLength, outer: 0.016 }] },
      frame: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.product([-1, halfHilt, 2]), 0], []),
      material: "wood", color: colors.grip, weight: { type: "allocated" },
    },
    pommel: {
      shape: { type: "sphere", radius: 0.018 },
      at: [0, AutoMovieArchetypeMeasure.product([-1, halfHilt]), 0],
      material: "steel", color: colors.pommel, weight: { type: "allocated" },
    },
  };
  const sites: Record<string, IAutoMovieModelDeclaration.IBind<import("@automovie/interface").IAutoMoviePartLeaf.ISurface, string>> = {
    edge: AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.product([0.5, bladeLength]), AutoMovieArchetypeMeasure.product([0.5, bladeWidth])], [0, 0, 1], [0, 1, 0]),
    }),
    flat: AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.facing([AutoMovieArchetypeMeasure.product([0.5, thickness]), AutoMovieArchetypeMeasure.product([0.5, bladeLength]), 0], [1, 0, 0], [0, 1, 0]),
    }),
    grip: AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.product([-1, halfHilt]), 0], [0, 0, -1], [0, 1, 0]),
      length: hiltLength,
      radius: 0.016,
    }),
    tip: AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.facing([0, bladeLength, 0], [0, 1, 0], [1, 0, 0]),
    }),
  };
  if (defaults.double) {
    sites.falseEdge = AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.product([0.5, bladeLength]), AutoMovieArchetypeMeasure.product([-0.5, bladeWidth])], [0, 0, -1], [0, 1, 0]),
    });
  }
  if (defaults.reverse) {
    sites.reverseGrip = AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.product([-1, halfHilt]), 0], [0, 0, -1], [0, -1, 0]),
      length: hiltLength,
      radius: 0.016,
    });
  }
  return buildAssembly({
    parts,
    sites,
    totalKg: input.kg ?? defaults.mass,
  });
}
