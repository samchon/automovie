import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { buildAssembly } from "./buildAssembly";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Part = Parameters<typeof buildAssembly>[0]["parts"][string];

/** Declare a matchlock gun with its stock, barrel, pan, serpentine and trigger. */
export function declareMatchlockPart(input: {
  readonly length?: Measure;
  readonly barrel?: Measure;
  readonly depth?: Measure;
  readonly width?: Measure;
  readonly kg?: Measure;
  readonly colors?: Readonly<Partial<Record<"stock" | "steel" | "lock" | "cord", string>>>;
  readonly [key: string]: unknown;
} = {}): IAutoMoviePartAssembly {
  const length = input.length ?? 1.14;
  const barrel = input.barrel ?? 0.811;
  const depth = input.depth ?? 0.142;
  const width = input.width ?? 0.071;
  const stockLength = AutoMovieArchetypeMeasure.difference(length, barrel);
  const stockColor = input.colors?.stock ?? "#6b4a2f";
  const steel = input.colors?.steel ?? "#55595f";
  const parts: Record<string, Part> = {
    stock: {
      shape: { type: "box", width, height: depth, depth: stockLength },
      at: [0, AutoMovieArchetypeMeasure.difference(0.02, AutoMovieArchetypeMeasure.product([0.5, depth])), AutoMovieArchetypeMeasure.product([0.5, stockLength])],
      material: "wood", color: stockColor, weight: { type: "allocated" },
    },
    barrel: {
      shape: { type: "tube", stations: [{ y: 0, outer: 0.013 }, { y: barrel, outer: 0.013 }] },
      frame: AutoMovieArchetypeLocalFrame.turns([0, 0.02, stockLength], [{ axis: "x", degrees: 90 }]),
      material: "steel", color: steel, weight: { type: "allocated" },
    },
    pan: {
      shape: { type: "box", width: 0.02, height: 0.01, depth: 0.03 },
      at: [-0.02, 0.009, AutoMovieArchetypeMeasure.sum([stockLength, 0.02])],
      material: "steel", color: input.colors?.lock ?? steel, weight: { type: "allocated" },
    },
    trigger: {
      shape: { type: "box", width: 0.008, height: 0.02, depth: 0.006 },
      at: [0, -0.045, 0.334],
      material: "steel", color: steel, weight: { type: "allocated" },
      motion: { type: "slide", range: [0, 0.006], control: "trigger" },
    },
  };
  if (input.lock !== undefined) {
    parts.serpentine = {
      shape: { type: "box", width: 0.01, height: 0.06, depth: 0.01 },
      at: [-0.02, 0.04, AutoMovieArchetypeMeasure.difference(stockLength, 0.04)],
      material: "steel", color: input.colors?.lock ?? steel, weight: { type: "allocated" },
      motion: { type: "hinge", range: [0, 40], control: "cock" },
    };
    parts.match = {
      shape: { type: "box", width: 0.004, height: 0.004, depth: 0.082 },
      at: [-0.022, 0.012, AutoMovieArchetypeMeasure.sum([stockLength, 0.02])],
      material: "cord", color: input.colors?.cord ?? "#3b2a1e", weight: { type: "allocated" },
    };
  } else {
    parts.serpentine = {
      shape: { type: "box", width: 0.01, height: 0.06, depth: 0.01 },
      at: [-0.02, 0.04, AutoMovieArchetypeMeasure.difference(stockLength, 0.04)],
      material: "steel", color: input.colors?.lock ?? steel, weight: { type: "allocated" },
      motion: { type: "hinge", range: [0, 40], control: "cock" },
    };
  }
  const breech = stockLength;
  const sites: Record<string, IAutoMovieModelDeclaration.IBind<import("@automovie/interface").IAutoMoviePartLeaf.ISurface, string>> = {
    butt: AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.difference(0.02, AutoMovieArchetypeMeasure.product([0.5, depth])), 0], []) }),
    cock: AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([-0.02, 0.04, AutoMovieArchetypeMeasure.difference(stockLength, 0.04)], []) }),
    foreEnd: AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing([0, 0, AutoMovieArchetypeMeasure.sum([stockLength, AutoMovieArchetypeMeasure.product([0.5, barrel])])], [0, -1, 0], [0, 0, 1]),
      length: AutoMovieArchetypeMeasure.product([0.4, barrel]),
      radius: 0.025,
    }),
    grip: AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing([0, -0.01, AutoMovieArchetypeMeasure.product([0.4, stockLength])], [0, 0, -1], [0, 1, 0]),
      length: 0.12,
      radius: 0.02,
    }),
    match: AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([-0.022, 0.012, AutoMovieArchetypeMeasure.sum([breech, 0.02])], []) }),
    mouth: AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.facing([0, 0.02, length], [0, 0, 1], [0, 1, 0]) }),
    pan: AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([-0.02, 0.009, AutoMovieArchetypeMeasure.sum([breech, 0.02])], []) }),
    serpentine: AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([-0.02, 0.04, AutoMovieArchetypeMeasure.difference(stockLength, 0.04)], []) }),
    slingFront: AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([0, -0.05, AutoMovieArchetypeMeasure.sum([stockLength, AutoMovieArchetypeMeasure.product([0.8, barrel])])], []) }),
    slingRear: AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([0, -0.09, 0.07], []) }),
    trigger: AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([0, -0.045, 0.334], []) }),
    triggerFace: AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.facing([0, -0.045, 0.334], [0, 0, 1], [0, 1, 0]) }),
  };
  if (input.lock !== undefined) {
    sites.jaw = AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.turns([-0.026, 0.04, 0.279], []),
    });
  }
  return buildAssembly({
    parts,
    sites,
    totalKg: input.kg ?? 4.5,
  });
}
