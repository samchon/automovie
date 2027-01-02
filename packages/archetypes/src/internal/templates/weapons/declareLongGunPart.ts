import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf, IAutoMoviePartPort } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";
import { buildAssembly } from "./buildAssembly";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Part = Parameters<typeof buildAssembly>[0]["parts"][string];

const DEFAULT_LOCK = { pipe: 0.04, pipes: 4, band: 0.0078125 } as const;

function readMeasure(record: Readonly<Record<string, unknown>> | undefined, key: string, fallback: Measure): Measure {
  const value = record?.[key];
  if (typeof value === "number" || (typeof value === "object" && value !== null)) {
    return value as Measure;
  }
  return fallback;
}

function readCount(record: Readonly<Record<string, unknown>> | undefined, key: string, fallback: number): number {
  const value = record?.[key];
  return typeof value === "number" ? value : fallback;
}

interface IModelDefaults {
  readonly length?: number;
  readonly barrel?: number;
  readonly mass?: number;
}

const MODEL_DEFAULTS: Readonly<Record<string, Readonly<Record<string, IModelDefaults>>>> = {
  carbine: {
    r0977hb: { mass: 3.13 },
    r0979: { mass: 2.95 },
    cr6921: { mass: 2.9 },
  },
  musket: {
    shortLand: {
      length: 147.3 * AutoMovieArchetypeUnits.CENTIMETRE,
      barrel: 106.8 * AutoMovieArchetypeUnits.CENTIMETRE,
    },
  },
  rifle: {
    m1903: {
      length: 43.46 * AutoMovieArchetypeUnits.INCH,
      mass: 8.69 * AutoMovieArchetypeUnits.POUND,
    },
    kar98k: {
      length: 43.5 * AutoMovieArchetypeUnits.INCH,
      barrel: 23.4 * AutoMovieArchetypeUnits.INCH,
      mass: 9 * AutoMovieArchetypeUnits.POUND,
    },
  },
};

/** Declare a long gun with model-specific dimensions, distinct feature sites and trigger controls. */
export function declareLongGunPart(input: {
  readonly kind?: "carbine" | "shotgun" | "musket" | "rifle" | "leverAction";
  readonly model?: string;
  readonly length?: Measure;
  readonly barrel?: Measure;
  readonly kg?: Measure;
  readonly build?: Readonly<Record<string, unknown>>;
  readonly lock?: Readonly<Record<string, unknown>>;
  readonly colors?: Readonly<Partial<Record<string, string>>>;
  readonly [key: string]: unknown;
} = {}): IAutoMoviePartAssembly {
  const kind = input.kind ?? "carbine";
  const defaults = {
    carbine: { length: 0.7747, mass: 3.13, barrel: 0.4064 },
    shotgun: { length: 1.0033, mass: 3.18, barrel: 0.7112 },
    musket: { length: 1.473, mass: 4.54, barrel: 0.811 },
    rifle: { length: 1.1049, mass: 4.082, barrel: 0.5969 },
    leverAction: { length: 0.9811, mass: 3.402, barrel: 0.508 },
  }[kind]!;
  const kindModels = MODEL_DEFAULTS[kind];
  const preset = input.model !== undefined && kindModels !== undefined && Object.hasOwn(kindModels, input.model)
    ? kindModels[input.model]
    : undefined;
  const length = input.length ?? preset?.length ?? defaults.length;
  const barrel = input.barrel ?? preset?.barrel ?? defaults.barrel;
  const stockLength = AutoMovieArchetypeMeasure.difference(length, barrel);
  const stockColor = input.colors?.stock ?? "#6b4a2f";
  const steel = input.colors?.steel ?? "#2c2f33";
  const brass = input.colors?.brass ?? "#b08d57";
  const foreEndShare = readMeasure(input.build, "foreEndLength", 0.2);
  const pipelineShare = readMeasure(input.build, "pipeline", 0.1);
  const barrelRadius = readMeasure(input.build, "radius", 0.011);
  const triggerTravel = readMeasure(input.build, "triggerTravel", 0.006);
  const stockWidth = readMeasure(input.build, "stockWidth", 0.04);
  const stockHeight = readMeasure(input.build, "stockHeight", 0.11);
  const parts: Record<string, Part> = {
    barrel: {
      shape: { type: "tube", stations: [{ y: 0, outer: barrelRadius }, { y: barrel, outer: barrelRadius }] },
      frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], [{ axis: "x", degrees: 90 }]),
      material: "steel", color: steel, weight: { type: "allocated" },
    },
    stock: {
      shape: { type: "box", width: stockWidth, height: stockHeight, depth: stockLength },
      at: [0, -0.075, AutoMovieArchetypeMeasure.product([0.5, stockLength])],
      material: "wood", color: stockColor, weight: { type: "allocated" },
    },
    foreEnd: {
      shape: { type: "box", width: 0.05, height: 0.05, depth: AutoMovieArchetypeMeasure.product([foreEndShare, barrel]) },
      at: [0, -0.015, AutoMovieArchetypeMeasure.product([0.6, barrel])],
      material: "wood", color: stockColor, weight: { type: "allocated" },
    },
    trigger: {
      shape: { type: "box", width: 0.008, height: 0.02, depth: 0.006 },
      at: [0, -0.05, AutoMovieArchetypeMeasure.product([0.35, length])],
      material: "steel", color: steel, weight: { type: "allocated" },
      motion: { type: "slide", range: [0, triggerTravel], control: "trigger" },
      sites: {
        trigger: AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []) }),
        triggerFace: AutoMovieArchetypeContact.point({
          frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0.003], [0, 0, 1], [0, 1, 0]),
        }),
      },
    },
  };
  const sites: Record<string, IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>> = {
    butt: AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([0, -0.075, 0], []) }),
    foreEnd: AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing([0, -0.015, AutoMovieArchetypeMeasure.product([0.6, barrel])], [0, -1, 0], [0, 0, 1]),
      length: AutoMovieArchetypeMeasure.product([foreEndShare, barrel]),
      radius: 0.025,
    }),
    grip: AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing([0, -0.075, AutoMovieArchetypeMeasure.product([0.3, stockLength])], [0, -1, 0], [0, 0, 1]),
      length: 0.1,
      radius: 0.02,
    }),
    mouth: AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.facing([0, 0, barrel], [0, 0, 1], [0, 1, 0]),
    }),
    sight: AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.turns([0, 0.016, AutoMovieArchetypeMeasure.product([pipelineShare, barrel])], []),
    }),
    frontSight: AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.turns([0, 0.016, AutoMovieArchetypeMeasure.product([0.96, barrel])], []),
    }),
  };
  let draw: IAutoMoviePartAssembly["draw"];
  if (kind === "carbine") {
    parts.action = {
      shape: { type: "box", width: 0.03, height: 0.02, depth: 0.08 },
      at: [0, -0.02, AutoMovieArchetypeMeasure.product([0.9, barrel])],
      material: "steel", color: steel, weight: { type: "allocated" },
      motion: { type: "hinge", range: [0, 90], control: "action" },
    };
    parts.stockRelease = {
      shape: { type: "box", width: 0.01, height: 0.01, depth: 0.02 },
      at: [0, -0.05, AutoMovieArchetypeMeasure.product([0.8, stockLength])],
      material: "steel", color: steel, weight: { type: "allocated" },
      motion: { type: "hinge", range: [0, 45], control: "stockRelease" },
    };
    parts.stockSlide = {
      shape: { type: "box", width: 0.01, height: 0.02, depth: 0.08 },
      at: [0, -0.08, AutoMovieArchetypeMeasure.product([0.5, stockLength])],
      material: "steel", color: steel, weight: { type: "allocated" },
      motion: { type: "slide", range: [0, 0.0825], control: "stock" },
    };
    sites.action = AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([0, -0.02, AutoMovieArchetypeMeasure.product([0.9, barrel])], []) });
    sites.chamber = AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([0, 0, AutoMovieArchetypeMeasure.product([0.9, barrel])], []) });
    sites.ejection = AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([0.01, 0, AutoMovieArchetypeMeasure.product([0.9, barrel])], []) });
    sites.stock = AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([0, -0.075, 0], []) });
  } else if (kind === "shotgun") {
    parts.pump = {
      shape: { type: "box", width: 0.05, height: 0.05, depth: 0.15 },
      at: [0, -0.015, AutoMovieArchetypeMeasure.product([0.6, barrel])],
      material: "wood", color: stockColor, weight: { type: "allocated" },
      motion: { type: "slide", range: [0, 0.09], control: "pump" },
    };
    sites.action = AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([0, 0, AutoMovieArchetypeMeasure.product([0.95, barrel])], []) });
    sites.chamber = AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([0, 0, AutoMovieArchetypeMeasure.product([0.95, barrel])], []) });
    sites.ejection = AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([0.01, 0, AutoMovieArchetypeMeasure.product([0.95, barrel])], []) });
    sites.pump = AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([0, -0.015, AutoMovieArchetypeMeasure.product([0.6, barrel])], []) });
  } else if (kind === "musket") {
    const pipeLen = readMeasure(input.lock, "pipe", DEFAULT_LOCK.pipe);
    const pipeCount = readCount(input.lock, "pipes", DEFAULT_LOCK.pipes);
    const bandWidth = readMeasure(input.lock, "band", DEFAULT_LOCK.band);
    const cockRange = readMeasure(input.lock, "cock", 50);
    const frizzenRange = readMeasure(input.lock, "frizzen", 60);
    draw = AutoMovieArchetypeDraw.draw<"pipes">({
      family: "longGun",
      units: { pipes: "" },
      fixed: { pipes: pipeCount },
      limits: {
        pipes: AutoMovieArchetypeDraw.limitCount(0, "Musket ramrod pipe count is a whole number."),
      },
    });
    parts.cock = {
      shape: { type: "box", width: 0.01, height: 0.025, depth: 0.015 },
      at: [-0.03, 0.02, AutoMovieArchetypeMeasure.product([0.3, barrel])],
      material: "steel", color: steel, weight: { type: "allocated" },
      motion: { type: "hinge", range: [0, cockRange], control: "cock" },
    };
    parts.frizzen = {
      shape: { type: "box", width: 0.015, height: 0.02, depth: 0.01 },
      at: [-0.03, 0.02, AutoMovieArchetypeMeasure.product([0.32, barrel])],
      material: "steel", color: steel, weight: { type: "allocated" },
      motion: { type: "hinge", range: [0, frizzenRange], control: "frizzen" },
    };
    parts.ramrod = {
      shape: { type: "tube", stations: [{ y: 0, outer: 0.006 }, { y: barrel, outer: 0.006 }] },
      frame: AutoMovieArchetypeLocalFrame.turns([0, -0.045, 0], [{ axis: "x", degrees: 90 }]),
      material: "steel", color: steel, weight: { type: "allocated" },
      motion: { type: "slide", range: [0, 0.3], control: "ramrod" },
    };
    for (let index = 0; index < pipeCount; index += 1) {
      const share = AutoMovieArchetypeMeasure.ratio(AutoMovieArchetypeMeasure.sum([index, 1]), AutoMovieArchetypeMeasure.sum([pipeCount, 1]));
      parts[`pipe${index + 1}`] = {
        shape: { type: "tube", stations: [{ y: 0, outer: 0.0085 }, { y: pipeLen, outer: 0.0085 }] },
        frame: AutoMovieArchetypeLocalFrame.turns([0, -0.045, AutoMovieArchetypeMeasure.product([share, barrel])], [{ axis: "x", degrees: 90 }]),
        material: "brass", color: brass, weight: { type: "drawing" },
      };
    }
    parts.barrelBand = {
      shape: { type: "tube", stations: [{ y: 0, outer: AutoMovieArchetypeMeasure.sum([barrelRadius, 0.002]) }, { y: bandWidth, outer: AutoMovieArchetypeMeasure.sum([barrelRadius, 0.002]) }] },
      frame: AutoMovieArchetypeLocalFrame.turns([0, 0, AutoMovieArchetypeMeasure.product([0.75, barrel])], [{ axis: "x", degrees: 90 }]),
      material: "brass", color: brass, weight: { type: "drawing" },
    };
    sites.bayonet = AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.facing([0, 0, barrel], [0, 0, 1], [0, 1, 0]),
    });
    sites.bayonetEntry = AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.facing([0, 0, AutoMovieArchetypeMeasure.sum([barrel, 0.12])], [0, 0, 1], [0, 1, 0]),
    });
    sites.cock = AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.turns([-0.03, 0.02, AutoMovieArchetypeMeasure.product([0.3, barrel])], []),
    });
    sites.frizzen = AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.turns([-0.03, 0.02, AutoMovieArchetypeMeasure.product([0.32, barrel])], []),
    });
    sites.pan = AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.facing([-0.03, 0.008, AutoMovieArchetypeMeasure.product([0.33, barrel])], [0, 1, 0], [1, 0, 0]),
    });
    sites.pipe = AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.turns([0, -0.045, AutoMovieArchetypeMeasure.product([0.5, barrel])], []),
    });
    sites.ramrod = AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.turns([0, -0.045, barrel], []),
    });
    sites.spur = AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.turns([-0.03, 0.035, AutoMovieArchetypeMeasure.product([0.28, barrel])], []),
    });
  } else if (kind === "rifle") {
    parts.bolt = {
      shape: { type: "tube", stations: [{ y: 0, outer: 0.012 }, { y: 0.12, outer: 0.012 }] },
      frame: AutoMovieArchetypeLocalFrame.facing([0, 0, AutoMovieArchetypeMeasure.product([0.9, barrel])], [0, 0, 1], [1, 0, 0]),
      material: "steel", color: steel, weight: { type: "allocated" },
      motion: { type: "hinge", range: [0, 70], control: "bolt" },
    };
    parts.boltSlide = {
      shape: { type: "box", width: 0.02, height: 0.02, depth: 0.02 },
      at: [0.02, 0, AutoMovieArchetypeMeasure.product([0.9, barrel])],
      material: "steel", color: steel, weight: { type: "allocated" },
      motion: { type: "slide", range: [0, 0.09], control: "boltSlide" },
    };
    sites.bolt = AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.turns([0.02, 0.01, AutoMovieArchetypeMeasure.product([0.85, barrel])], []),
    });
    sites.boltSlide = AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.turns([0.02, 0, AutoMovieArchetypeMeasure.product([0.9, barrel])], []),
    });
    sites.chamber = AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.turns([0, 0, AutoMovieArchetypeMeasure.product([0.92, barrel])], []),
    });
    sites.magazine = AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.turns([0, -0.045, AutoMovieArchetypeMeasure.product([0.88, barrel])], []),
    });
  } else {
    parts.lever = {
      shape: { type: "box", width: 0.01, height: 0.01, depth: 0.1 },
      at: [0, -0.07, AutoMovieArchetypeMeasure.product([0.95, barrel])],
      material: "steel", color: steel, weight: { type: "allocated" },
      motion: { type: "hinge", range: [0, 60], control: "lever" },
    };
    parts.hammer = {
      shape: { type: "box", width: 0.01, height: 0.02, depth: 0.02 },
      at: [0, 0.05, AutoMovieArchetypeMeasure.product([0.95, barrel])],
      material: "steel", color: steel, weight: { type: "allocated" },
      motion: { type: "hinge", range: [0, 40], control: "hammer" },
    };
    sites.action = AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.turns([0, -0.01, AutoMovieArchetypeMeasure.product([0.95, barrel])], []),
    });
    sites.chamber = AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.turns([0, 0, AutoMovieArchetypeMeasure.product([0.96, barrel])], []),
    });
    sites.ejection = AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.turns([0.015, 0.01, AutoMovieArchetypeMeasure.product([0.95, barrel])], []),
    });
    sites.hammer = AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.turns([0, 0.05, AutoMovieArchetypeMeasure.product([0.92, barrel])], []),
    });
    sites.lever = AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.turns([0, -0.07, AutoMovieArchetypeMeasure.product([0.9, barrel])], []),
    });
  }
  const portAt = (xyz: readonly [Measure, Measure, Measure]) =>
    AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.turns(xyz, []), "support");
  const partPorts: Record<string, { readonly part: string; readonly port: string }> =
    kind === "carbine"
      ? { action: { part: "action", port: "base" }, stockSlide: { part: "stockSlide", port: "base" } }
      : kind === "shotgun"
        ? { pump: { part: "pump", port: "base" } }
        : kind === "musket"
          ? {
              cock: { part: "cock", port: "base" },
              frizzen: { part: "frizzen", port: "base" },
              ramrod: { part: "ramrod", port: "base" },
            }
          : kind === "rifle"
            ? { bolt: { part: "bolt", port: "base" } }
            : {
                hammer: { part: "hammer", port: "base" },
                lever: { part: "lever", port: "base" },
              };
  const ports: Record<string, IAutoMoviePartPort> =
    kind === "rifle"
      ? { magazine: portAt([0, -0.045, AutoMovieArchetypeMeasure.product([0.88, barrel])]) }
      : {};
  return buildAssembly({
    parts,
    sites,
    ports,
    partPorts,
    partSites: {
      trigger: AutoMovieArchetypePart.ref("trigger", "trigger"),
      triggerFace: AutoMovieArchetypePart.ref("trigger", "triggerFace"),
    },
    ...(draw === undefined ? {} : { draw }),
    totalKg: input.kg ?? preset?.mass ?? defaults.mass,
  });
}
