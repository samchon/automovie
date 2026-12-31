import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { buildAssembly } from "./buildAssembly";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Part = Parameters<typeof buildAssembly>[0]["parts"][string];

/** Declare a percussion rifle with barrel, stock, hammer, nipple, ramrod and trigger. */
export function declarePercussionRiflePart(input: {
  readonly length?: Measure;
  readonly barrel?: Measure;
  readonly depth?: Measure;
  readonly width?: Measure;
  readonly kg?: Measure;
  readonly cap?: boolean;
  readonly colors?: Readonly<Partial<Record<"stock" | "steel" | "lock" | "cap", string>>>;
} = {}): IAutoMoviePartAssembly {
  const length = input.length ?? 1.102;
  const barrel = input.barrel ?? 0.702;
  const depth = input.depth ?? 0.12;
  const width = input.width ?? 0.045;
  const stockLength = AutoMovieArchetypeMeasure.difference(length, barrel);
  const stockColor = input.colors?.stock ?? "#6b4a2f";
  const steel = input.colors?.steel ?? "#55595f";
  const lockColor = input.colors?.lock ?? steel;
  const breech = stockLength;
  const parts: Record<string, Part> = {
    stock: {
      shape: { type: "box", width, height: depth, depth: stockLength },
      at: [0, AutoMovieArchetypeMeasure.difference(0.02, AutoMovieArchetypeMeasure.product([0.5, depth])), AutoMovieArchetypeMeasure.product([0.5, stockLength])],
      material: "wood", color: stockColor, weight: { type: "allocated" },
    },
    foreStock: {
      shape: { type: "box", width: AutoMovieArchetypeMeasure.product([0.6, width]), height: AutoMovieArchetypeMeasure.product([0.5, depth]), depth: barrel },
      at: [0, -0.02, AutoMovieArchetypeMeasure.sum([stockLength, AutoMovieArchetypeMeasure.product([0.5, barrel])])],
      material: "wood", color: stockColor, weight: { type: "allocated" },
    },
    barrel: {
      shape: { type: "tube", stations: [{ y: 0, outer: 0.0114 / 2 + 0.004 }, { y: barrel, outer: 0.0114 / 2 + 0.004 }] },
      frame: AutoMovieArchetypeLocalFrame.turns([0, 0.02, stockLength], [{ axis: "x", degrees: 90 }]),
      material: "steel", color: steel, weight: { type: "allocated" },
    },
    trigger: {
      shape: { type: "box", width: 0.008, height: 0.02, depth: 0.006 },
      at: [0, -0.038, 0.34],
      material: "steel", color: steel, weight: { type: "allocated" },
      motion: { type: "slide", range: [0, 0.006], control: "trigger" },
    },
    hammer: {
      shape: { type: "box", width: 0.01, height: 0.02, depth: 0.02 },
      at: [-0.014, 0.044, AutoMovieArchetypeMeasure.difference(breech, 0.03)],
      material: "steel", color: lockColor, weight: { type: "allocated" },
      motion: { type: "hinge", range: [0, 55], control: "cock" },
    },
    nipple: {
      shape: { type: "tube", stations: [{ y: 0, outer: 0.003 }, { y: 0.008, outer: 0.003 }] },
      at: [-0.012, 0.016, AutoMovieArchetypeMeasure.sum([breech, 0.01])],
      material: "steel", color: lockColor, weight: { type: "allocated" },
    },
    ramrod: {
      shape: { type: "tube", stations: [{ y: 0, outer: 0.004 }, { y: AutoMovieArchetypeMeasure.difference(barrel, 0.03), outer: 0.004 }] },
      frame: AutoMovieArchetypeLocalFrame.turns([0, -0.0193, AutoMovieArchetypeMeasure.sum([stockLength, 0.03])], [{ axis: "x", degrees: 90 }]),
      material: "steel", color: lockColor, weight: { type: "allocated" },
      motion: { type: "slide", range: [0, AutoMovieArchetypeMeasure.difference(barrel, 0.05)], control: "ramrod" },
    },
  };
  if (input.cap === true) {
    parts.cap = {
      shape: { type: "tube", stations: [{ y: 0, outer: 0.0045 }, { y: 0.004, outer: 0.0045 }] },
      at: [-0.012, 0.024, AutoMovieArchetypeMeasure.sum([breech, 0.01])],
      material: "brass", color: input.colors?.cap ?? "#b87333", weight: { type: "drawing" },
    };
  }
  const sites: Record<string, IAutoMovieModelDeclaration.IBind<import("@automovie/interface").IAutoMoviePartLeaf.ISurface, string>> = {
    butt: AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.difference(0.02, AutoMovieArchetypeMeasure.product([0.5, depth])), 0], []) }),
    cock: AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([-0.014, 0.044, AutoMovieArchetypeMeasure.difference(breech, 0.03)], []) }),
    foreEnd: AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing([0, -0.02, AutoMovieArchetypeMeasure.sum([stockLength, AutoMovieArchetypeMeasure.product([0.5, barrel])])], [0, -1, 0], [0, 0, 1]),
      length: AutoMovieArchetypeMeasure.product([0.4, barrel]),
      radius: 0.02,
    }),
    grip: AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing([0, -0.038, 0.34], [0, 0, -1], [0, 1, 0]),
      length: 0.1,
      radius: 0.018,
    }),
    hammer: AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([-0.014, 0.044, AutoMovieArchetypeMeasure.difference(breech, 0.03)], []) }),
    mouth: AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.facing([0, 0.02, length], [0, 0, 1], [0, 1, 0]) }),
    nipple: AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([-0.012, 0.016, AutoMovieArchetypeMeasure.sum([breech, 0.01])], []) }),
    ramrod: AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([0, -0.0193, AutoMovieArchetypeMeasure.difference(length, 0.01)], []) }),
    slingFront: AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([0, -0.045, AutoMovieArchetypeMeasure.product([0.8, barrel])], []) }),
    slingRear: AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([0, -0.096, 0.04], []) }),
    trigger: AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([0, -0.038, 0.34], []) }),
    triggerFace: AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.facing([0, -0.038, 0.34], [0, 0, 1], [0, 1, 0]) }),
  };
  return buildAssembly({
    parts,
    sites,
    totalKg: input.kg ?? 3.6571,
  });
}
