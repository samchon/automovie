import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { buildAssembly } from "./buildAssembly";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Part = Parameters<typeof buildAssembly>[0]["parts"][string];
const mul = (value: Measure, share: number): Measure =>
  AutoMovieArchetypeMeasure.product([share, value]);

/** Declare a pistol, revolver or flintlock with frame-specific parts, loaded rounds and per-chamber sites. */
export function declareHandgunPart(input: {
  readonly frame?: "fullSize" | "compact" | "revolver" | "flintlock";
  readonly loaded?: boolean;
  readonly length?: Measure;
  readonly width?: Measure;
  readonly height?: Measure;
  readonly barrel?: Measure;
  readonly triggerTravel?: Measure;
  readonly kg?: Measure;
  readonly colors?: Readonly<Partial<Record<"steel" | "grip" | "stock" | "fittings" | "magazine" | "rounds" | "ball", string>>>;
} = {}): IAutoMoviePartAssembly {
  const frame = input.frame ?? "fullSize";
  const defaults = {
    fullSize: { length: 0.202, height: 0.139, width: 0.03, mass: 0.708, barrel: 0.114 },
    compact: { length: 0.185, height: 0.128, width: 0.03, mass: 0.67, barrel: 0.1 },
    revolver: { length: 0.33, height: 0.14, width: 0.04, mass: 1.15666, barrel: 0.19 },
    flintlock: { length: 0.397, height: 0.14, width: 0.04, mass: 1.17945, barrel: 0.2286 },
  }[frame]!;
  const length = input.length ?? defaults.length;
  const height = input.height ?? defaults.height;
  const width = input.width ?? defaults.width;
  const barrel = input.barrel ?? defaults.barrel;
  const triggerTravel = input.triggerTravel ?? 0.012;
  const colors = {
    steel: input.colors?.steel ?? "#2c2f33",
    grip: input.colors?.grip ?? "#2c2f33",
    stock: input.colors?.stock ?? "#6b4a2f",
    fittings: input.colors?.fittings ?? "#55595f",
    magazine: input.colors?.magazine ?? "#3f4246",
    rounds: input.colors?.rounds ?? "#b08d57",
    ball: input.colors?.ball ?? "#6f6f72",
  };
  const h85 = mul(height, 0.85);
  const h65 = mul(height, 0.65);
  const h55 = mul(height, 0.55);
  const h27 = mul(height, 0.27);
  const h78 = mul(height, 0.78);
  const l05 = mul(length, 0.05);
  const l75 = mul(length, 0.75);
  const barRadius = mul(width, 0.35);
  const parts: Record<string, Part> = {
    barrel: {
      shape: { type: "tube", stations: [{ y: 0, outer: barRadius }, { y: barrel, outer: barRadius }] },
      frame: AutoMovieArchetypeLocalFrame.turns([0, h85, AutoMovieArchetypeMeasure.difference(0, mul(height, 0.1))], [{ axis: "x", degrees: 90 }]),
      material: "steel", color: colors.steel, weight: { type: "allocated" },
    },
    grip: {
      shape: { type: "box", width, height: h55, depth: mul(length, 0.18) },
      at: [0, h27, AutoMovieArchetypeMeasure.difference(0, l05)],
      material: frame === "flintlock" ? "wood" : "polymer",
      color: frame === "flintlock" ? colors.stock : colors.grip,
      weight: { type: "allocated" },
    },
  };
  const sites: Record<string, IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>> = {
    mouth: AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.facing([0, h85, AutoMovieArchetypeMeasure.difference(barrel, mul(height, 0.1))], [0, 0, 1], [0, 1, 0]),
    }),
    grip: AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing([0, h27, AutoMovieArchetypeMeasure.difference(0, l05)], [0, 0, -1], [0, 1, 0]),
      length: h55,
      radius: mul(width, 0.5),
    }),
    trigger: AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.facing([0, h65, 0.07], [0, 0, 1], [0, 1, 0]),
    }),
    triggerFace: AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.facing([0, h65, 0.07], [0, 0, 1], [0, 1, 0]),
    }),
    sight: AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.turns([0, height, -0.01], []),
    }),
    frontSight: AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.turns([0, height, l75], []),
    }),
    chamber: AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.turns([0, h85, length], []),
    }),
    ejection: AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.turns([mul(width, 0.3), height, mul(length, 0.5)], []),
    }),
    slide: AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.turns([0, height, -0.01], []),
    }),
  };
  const partSites: Record<string, ReturnType<typeof AutoMovieArchetypePart.ref>> = {};
  if (frame === "fullSize" || frame === "compact") {
    parts.slide = {
      shape: { type: "box", width: mul(width, 0.8), height: mul(height, 0.18), depth: mul(length, 0.9) },
      at: [0, mul(height, 0.92), mul(length, 0.45)],
      material: "steel", color: colors.steel, weight: { type: "allocated" },
      motion: { type: "slide", range: [AutoMovieArchetypeMeasure.product([-3, triggerTravel]), 0], control: "slide" },
    };
    parts.trigger = {
      shape: { type: "box", width: 0.008, height: 0.02, depth: 0.008 },
      at: [0, h65, 0.07],
      material: "steel", color: colors.fittings, weight: { type: "allocated" },
      motion: { type: "slide", range: [0, triggerTravel], control: "trigger" },
    };
    parts.magazine = {
      shape: { type: "box", width: mul(width, 0.7), height: 0.02, depth: mul(length, 0.15) },
      at: [0, mul(height, 0.05), 0.026],
      material: "steel", color: colors.magazine, weight: { type: "allocated" },
      motion: { type: "slide", range: [0, 0.111], control: "magazineDrop" },
    };
    parts.slideStop = {
      shape: { type: "box", width: 0.004, height: 0.015, depth: 0.03 },
      at: [mul(width, 0.4), mul(height, 0.82), 0.09],
      material: "steel", color: colors.fittings, weight: { type: "allocated" },
      motion: { type: "hinge", range: [0, 20], control: "slideStop" },
    };
    parts.magazineRelease = {
      shape: { type: "box", width: 0.01, height: 0.01, depth: 0.012 },
      at: [0, mul(height, 0.4), 0.045],
      material: "steel", color: colors.fittings, weight: { type: "allocated" },
      motion: { type: "slide", range: [0, 0.005], control: "magazineRelease" },
    };
    if (input.loaded === true) {
      parts.chamberRound = {
        shape: { type: "tube", stations: [{ y: 0, outer: 0.0045 }, { y: 0.029, outer: 0.0045 }] },
        frame: AutoMovieArchetypeLocalFrame.turns([0, h85, mul(length, 0.45)], [{ axis: "x", degrees: 90 }]),
        material: "brass", color: colors.rounds, weight: { type: "drawing" },
      };
    }
    sites.magazine = AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.turns([0, mul(height, 0.05), 0.026], []),
    });
    sites.magazineDrop = sites.magazine;
  } else if (frame === "revolver") {
    const cylinderRadius = 0.022;
    const chamberPitch = 0.012;
    const cylinderSites: Record<string, IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>> = {};
    for (let index = 1; index <= 6; index += 1) {
      const angle = (index - 1) * 60;
      const cx = AutoMovieArchetypeMeasure.product([chamberPitch, AutoMovieArchetypeMeasure.sin(angle)]);
      const cz = AutoMovieArchetypeMeasure.product([chamberPitch, AutoMovieArchetypeMeasure.cos(angle)]);
      cylinderSites[`chamber${index}`] = AutoMovieArchetypeContact.point({
        frame: AutoMovieArchetypeLocalFrame.turns([cx, 0.0225, cz], []),
      });
      partSites[`chamber${index}`] = AutoMovieArchetypePart.ref("cylinder", `chamber${index}`);
      if (input.loaded === true) {
        parts[`round${index}`] = {
          shape: { type: "tube", stations: [{ y: 0, outer: 0.0045 }, { y: 0.032, outer: 0.0045 }] },
          frame: AutoMovieArchetypeLocalFrame.turns([cx, h78, 0.07], [{ axis: "x", degrees: 90 }]),
          material: "brass", color: colors.rounds, weight: { type: "drawing" },
        };
      }
    }
    parts.cylinder = {
      shape: { type: "tube", stations: [{ y: 0, outer: cylinderRadius }, { y: 0.045, outer: cylinderRadius }] },
      frame: AutoMovieArchetypeLocalFrame.turns([0, h78, 0.07], [{ axis: "x", degrees: 90 }]),
      material: "steel", color: colors.steel, weight: { type: "allocated" },
      motion: { type: "hinge", range: "endless", control: "cylinder" },
      sites: cylinderSites,
    };
    parts.hammer = {
      shape: { type: "box", width: 0.01, height: 0.02, depth: 0.02 },
      at: [0, h78, -0.02],
      material: "steel", color: colors.steel, weight: { type: "allocated" },
      motion: { type: "hinge", range: [0, 45], control: "hammer" },
    };
    parts.gate = {
      shape: { type: "box", width: 0.008, height: 0.04, depth: 0.025 },
      at: [-0.02, h78, 0.06],
      material: "steel", color: colors.steel, weight: { type: "allocated" },
      motion: { type: "hinge", range: [0, 90], control: "gate" },
    };
    parts.trigger = {
      shape: { type: "box", width: 0.008, height: 0.02, depth: 0.008 },
      at: [0, h65, 0.07],
      material: "steel", color: colors.fittings, weight: { type: "allocated" },
      motion: { type: "slide", range: [0, triggerTravel], control: "trigger" },
    };
    sites.cylinder = AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([0, h78, 0.07], []) });
    sites.chamber = sites.cylinder;
    sites.gate = AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([-0.02, h78, 0.06], []) });
    sites.hammer = AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([0, h78, -0.02], []) });
  } else {
    parts.cock = {
      shape: { type: "box", width: 0.012, height: 0.03, depth: 0.02 },
      at: [-0.03, h85, 0.16],
      material: "steel", color: colors.steel, weight: { type: "allocated" },
      motion: { type: "hinge", range: [0, 55], control: "cock" },
    };
    parts.frizzen = {
      shape: { type: "box", width: 0.018, height: 0.025, depth: 0.012 },
      at: [-0.03, h85, 0.18],
      material: "steel", color: colors.fittings, weight: { type: "allocated" },
      motion: { type: "hinge", range: [0, 70], control: "frizzen" },
    };
    parts.trigger = {
      shape: { type: "box", width: 0.008, height: 0.02, depth: 0.008 },
      at: [0, h55, 0.07],
      material: "steel", color: colors.fittings, weight: { type: "allocated" },
      motion: { type: "slide", range: [0, triggerTravel], control: "trigger" },
    };
    if (input.loaded === true) {
      parts.ball = {
        shape: { type: "sphere", radius: 0.008 },
        at: [0, h85, AutoMovieArchetypeMeasure.difference(barrel, mul(height, 0.15))],
        material: "lead", color: colors.ball, weight: { type: "drawing" },
      };
    }
    sites.cock = AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([-0.03, h85, 0.16], []) });
    sites.frizzen = AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([-0.03, h85, 0.18], []) });
    sites.pan = AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.facing([-0.03, mul(height, 0.72), 0.185], [0, 1, 0], [1, 0, 0]),
    });
    sites.spur = AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.turns([-0.03, mul(height, 0.9), 0.14], []),
    });
  }
  return buildAssembly({
    parts,
    sites,
    ...(Object.keys(partSites).length > 0 ? { partSites } : {}),
    totalKg: input.kg ?? defaults.mass,
  });
}
