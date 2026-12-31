import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartPort } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { buildAssembly } from "./buildAssembly";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;

/** Declare a floor weapon rack with numbered slot and rail places for detachable props. */
export function declareWeaponRackPart(input: {
  readonly model?: "medievalExtreme" | "gladney";
  readonly width?: Measure;
  readonly depth?: Measure;
  readonly height?: Measure;
  readonly slots?: number;
  readonly kg?: Measure;
  readonly material?: string;
  readonly color?: string;
} = {}): IAutoMoviePartAssembly {
  const model = input.model ?? "medievalExtreme";
  const defaults = model === "gladney"
    ? { width: 0.695, depth: 0.22, height: 0.66, base: 0.03 }
    : { width: 0.66, depth: 0.23, height: 0.84, base: 0.03 };
  const width = input.width ?? defaults.width;
  const depth = input.depth ?? defaults.depth;
  const height = input.height ?? defaults.height;
  const base = defaults.base;
  const slots = input.slots ?? 6;
  const material = input.material ?? "wood";
  const color = input.color ?? "#5a3e2b";
  const halfDepth = AutoMovieArchetypeMeasure.product([0.5, depth]);
  const topY = AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([0.5, base]), height]);
  const ports: Record<string, IAutoMoviePartPort> = {};
  const sites: Record<string, IAutoMovieModelDeclaration.IBind<import("@automovie/interface").IAutoMoviePartLeaf.ISurface, string>> = {};
  const halfBase = AutoMovieArchetypeMeasure.product([0.5, base]);
  for (let index = 0; index < slots; index += 1) {
    const fraction = slots > 1 ? (index / (slots - 1) - 0.5) * 0.8 : 0;
    const x = AutoMovieArchetypeMeasure.product([fraction, width]);
    sites[`slot${index + 1}`] = AutoMovieArchetypeContact.pad({
      frame: AutoMovieArchetypeLocalFrame.turns([x, halfBase, 0], []),
      width: 0.07,
      depth: 0.07,
    });
    sites[`rail${index + 1}`] = AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.turns([x, topY, 0], []),
    });
    ports[`slot${index + 1}`] = {
      frame: AutoMovieArchetypeLocalFrame.turns([x, halfBase, 0], []),
      accepts: "support",
    };
    ports[`rail${index + 1}`] = {
      frame: AutoMovieArchetypeLocalFrame.turns([x, topY, 0], []),
      accepts: "support",
    };
  }
  const parts: Record<string, Parameters<typeof buildAssembly>[0]["parts"][string]> = {
    base: {
      shape: { type: "box", width, height: base, depth },
      at: [0, 0, 0],
      material, color, weight: { type: "allocated" },
    },
    rail: {
      shape: { type: "box", width, height: 0.04, depth: 0.04 },
      at: [0, topY, AutoMovieArchetypeMeasure.difference(0, halfDepth)],
      material, color, weight: { type: "allocated" },
    },
    backPost: {
      shape: { type: "box", width: 0.04, height, depth: 0.04 },
      at: [AutoMovieArchetypeMeasure.product([-0.5, width]), AutoMovieArchetypeMeasure.sum([halfBase, AutoMovieArchetypeMeasure.product([0.5, height])]), halfDepth],
      material, color, weight: { type: "allocated" },
    },
    frontPost: {
      shape: { type: "box", width: 0.04, height, depth: 0.04 },
      at: [AutoMovieArchetypeMeasure.product([0.5, width]), AutoMovieArchetypeMeasure.sum([halfBase, AutoMovieArchetypeMeasure.product([0.5, height])]), halfDepth],
      material, color, weight: { type: "allocated" },
    },
  };
  return buildAssembly({
    parts,
    sites,
    ports,
    totalKg: input.kg ?? 14,
  });
}
