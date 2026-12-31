import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import type { AutoMovieArchetypeStageMatchlock } from "../../../templates/weapons/AutoMovieArchetypeStageMatchlock";
import { buildAssembly } from "./buildAssembly";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Part = Parameters<typeof buildAssembly>[0]["parts"][string];

function readMeasure(record: Readonly<Record<string, unknown>> | undefined, key: string, fallback: Measure): Measure {
  const value = record !== undefined && Object.hasOwn(record, key) ? record[key] : undefined;
  return (typeof value === "number" || (typeof value === "object" && value !== null)) ? (value as Measure) : fallback;
}

/** Declare a matchlock gun honoring `build` and `lock` dimension overrides for stock, barrel, pan, serpentine, match and trigger. */
export function declareMatchlockPart(
  input: AutoMovieArchetypeStageMatchlock.IPartParams = {},
): IAutoMoviePartAssembly {
  const length = input.length ?? 1.14;
  const barrel = input.barrel ?? 0.811;
  const depth = input.depth ?? 0.142;
  const width = input.width ?? 0.071;
  const build = input.build;
  const lock = input.lock;
  const barrelRadius = readMeasure(build, "radius", 0.013);
  const triggerTravel = readMeasure(build, "triggerTravel", 0.006);
  const lockSide = readMeasure(lock, "side", 0.025);
  const lockBehind = readMeasure(lock, "behind", 0.04);
  const serpentineLen = readMeasure(lock, "serpentine", 0.07);
  const panSide = readMeasure(lock, "panSide", 0.02);
  const panAhead = readMeasure(lock, "panAhead", 0.02);
  const panRise = readMeasure(lock, "panRise", 0.005);
  const panRecord = lock !== undefined && typeof lock.pan === "object" && lock.pan !== null
    ? (lock.pan as Readonly<Record<string, unknown>>)
    : undefined;
  const panWidth = readMeasure(panRecord, "width", 0.02);
  const panHeight = readMeasure(panRecord, "height", 0.008);
  const panDepth = readMeasure(panRecord, "depth", 0.03);
  const cordRadius = readMeasure(lock, "cord", 0.004);
  const matchTail = readMeasure(lock, "tail", 0.05);
  const cockRange = readMeasure(lock, "cock", 40);
  const stockLength = AutoMovieArchetypeMeasure.difference(length, barrel);
  const stockColor = input.colors?.stock ?? "#6b4a2f";
  const steel = input.colors?.steel ?? "#55595f";
  const negPanSide = AutoMovieArchetypeMeasure.product([-1, panSide]);
  const negLockSide = AutoMovieArchetypeMeasure.product([-1, lockSide]);
  const panZ = AutoMovieArchetypeMeasure.sum([stockLength, panAhead]);
  const panY = AutoMovieArchetypeMeasure.sum([0.004, panRise]);
  const serpZ = AutoMovieArchetypeMeasure.difference(stockLength, lockBehind);
  const parts: Record<string, Part> = {
    stock: {
      shape: { type: "box", width, height: depth, depth: stockLength },
      at: [0, AutoMovieArchetypeMeasure.difference(0.02, AutoMovieArchetypeMeasure.product([0.5, depth])), AutoMovieArchetypeMeasure.product([0.5, stockLength])],
      material: "wood", color: stockColor, weight: { type: "allocated" },
    },
    barrel: {
      shape: { type: "tube", stations: [{ y: 0, outer: barrelRadius }, { y: barrel, outer: barrelRadius }] },
      frame: AutoMovieArchetypeLocalFrame.turns([0, 0.02, stockLength], [{ axis: "x", degrees: 90 }]),
      material: "steel", color: steel, weight: { type: "allocated" },
    },
    pan: {
      shape: { type: "box", width: panWidth, height: panHeight, depth: panDepth },
      at: [negPanSide, panY, panZ],
      material: "steel", color: input.colors?.lock ?? steel, weight: { type: "allocated" },
    },
    serpentine: {
      shape: { type: "box", width: 0.01, height: serpentineLen, depth: 0.01 },
      at: [negLockSide, AutoMovieArchetypeMeasure.product([0.5, serpentineLen]), serpZ],
      material: "steel", color: input.colors?.lock ?? steel, weight: { type: "allocated" },
      motion: { type: "hinge", range: [0, cockRange], control: "cock" },
    },
    trigger: {
      shape: { type: "box", width: 0.008, height: 0.02, depth: 0.006 },
      at: [0, -0.045, 0.334],
      material: "steel", color: steel, weight: { type: "allocated" },
      motion: { type: "slide", range: [0, triggerTravel], control: "trigger" },
    },
  };
  if (lock !== undefined) {
    parts.match = {
      shape: { type: "tube", stations: [{ y: 0, outer: cordRadius }, { y: AutoMovieArchetypeMeasure.sum([matchTail, 0.032]), outer: cordRadius }] },
      frame: AutoMovieArchetypeLocalFrame.turns([negLockSide, 0.012, panZ], [{ axis: "x", degrees: 90 }]),
      material: "cord", color: input.colors?.cord ?? "#3b2a1e", weight: { type: "allocated" },
    };
  }
  const sites: Record<string, IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>> = {
    butt: AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.difference(0.02, AutoMovieArchetypeMeasure.product([0.5, depth])), 0], []) }),
    cock: AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([negLockSide, AutoMovieArchetypeMeasure.product([0.5, serpentineLen]), serpZ], []) }),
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
    match: AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([negLockSide, 0.012, panZ], []) }),
    mouth: AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.facing([0, 0.02, length], [0, 0, 1], [0, 1, 0]) }),
    pan: AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([negPanSide, panY, panZ], []) }),
    serpentine: AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([negLockSide, AutoMovieArchetypeMeasure.product([0.5, serpentineLen]), serpZ], []) }),
    slingFront: AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([0, -0.05, AutoMovieArchetypeMeasure.sum([stockLength, AutoMovieArchetypeMeasure.product([0.8, barrel])])], []) }),
    slingRear: AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([0, -0.09, 0.07], []) }),
    trigger: AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.turns([0, -0.045, 0.334], []) }),
    triggerFace: AutoMovieArchetypeContact.point({ frame: AutoMovieArchetypeLocalFrame.facing([0, -0.045, 0.334], [0, 0, 1], [0, 1, 0]) }),
  };
  if (lock !== undefined) {
    sites.jaw = AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.turns([negLockSide, AutoMovieArchetypeMeasure.product([0.6, serpentineLen]), serpZ], []),
    });
  }
  return buildAssembly({
    parts,
    sites,
    totalKg: input.kg ?? 4.5,
  });
}
