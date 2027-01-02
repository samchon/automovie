import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartPort } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { buildAssembly } from "./buildAssembly";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;

const RACK_BUILD = {
  seat: { width: 0.07, depth: 0.07, recess: 0.01 },
  notch: { width: 0.05, depth: 0.012 },
  slots: 6,
} as const;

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
  const slots = input.slots ?? RACK_BUILD.slots;
  const material = input.material ?? "wood";
  const color = input.color ?? "#5a3e2b";
  const halfDepth = AutoMovieArchetypeMeasure.product([0.5, depth]);
  const halfBase = AutoMovieArchetypeMeasure.product([0.5, base]);
  const topY = AutoMovieArchetypeMeasure.sum([halfBase, height]);
  const ports: Record<string, IAutoMoviePartPort> = {};
  const sites: Record<string, IAutoMovieModelDeclaration.IBind<import("@automovie/interface").IAutoMoviePartLeaf.ISurface, string>> = {};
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
  for (let index = 0; index < slots; index += 1) {
    const x: Measure = slots > 1
      ? AutoMovieArchetypeMeasure.product([
          0.8,
          AutoMovieArchetypeMeasure.difference(
            AutoMovieArchetypeMeasure.ratio(index, AutoMovieArchetypeMeasure.difference(slots, 1)),
            0.5,
          ),
          width,
        ])
      : 0;
    sites[`slot${index + 1}`] = AutoMovieArchetypeContact.pad({
      frame: AutoMovieArchetypeLocalFrame.turns([x, halfBase, 0], []),
      width: RACK_BUILD.seat.width,
      depth: RACK_BUILD.seat.depth,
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
    parts[`seat${index + 1}`] = {
      shape: { type: "box", width: RACK_BUILD.seat.width, height: RACK_BUILD.seat.recess, depth: RACK_BUILD.seat.depth },
      at: [x, AutoMovieArchetypeMeasure.difference(halfBase, AutoMovieArchetypeMeasure.product([0.5, RACK_BUILD.seat.recess])), 0],
      material, color, weight: { type: "drawing" },
    };
    parts[`notch${index + 1}`] = {
      shape: { type: "box", width: RACK_BUILD.notch.width, height: 0.04, depth: RACK_BUILD.notch.depth },
      at: [x, topY, AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.difference(0, halfDepth), 0.02])],
      material, color, weight: { type: "drawing" },
    };
  }
  return buildAssembly({
    parts,
    sites,
    ports,
    draw: AutoMovieArchetypeDraw.draw<"slots">({
      family: "weaponRack",
      units: { slots: "" },
      fixed: { slots },
      limits: {
        slots: AutoMovieArchetypeDraw.limitCount(1, "Weapon rack has at least one slot."),
      },
    }),
    totalKg: input.kg ?? 14,
  });
}
