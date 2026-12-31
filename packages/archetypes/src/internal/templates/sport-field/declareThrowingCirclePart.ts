import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { buildAssembly } from "./buildAssembly";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;

/** Declare a throwing circle with lines and optional stop board, or a javelin runway. */
export function declareThrowingCirclePart(input: {
  readonly event?: "shot" | "discus" | "hammer" | "javelin";
  readonly runway?: boolean;
  readonly stopBoard?: boolean;
  readonly diameter?: Measure;
  readonly sunk?: Measure;
  readonly rim?: Measure;
  readonly lineHeight?: Measure;
  readonly line?: Measure;
  readonly lineLength?: Measure;
  readonly tape?: Measure;
  readonly sector?: Measure;
  readonly sectorNear?: Measure;
  readonly sectorLength?: Measure;
  readonly stopWidth?: Measure;
  readonly stopHeight?: Measure;
  readonly length?: Measure;
  readonly width?: Measure;
  readonly radius?: Measure;
  readonly arcWidth?: Measure;
  readonly massKg?: Measure;
  readonly colors?: Readonly<Partial<Record<"floor" | "runway" | "paint", string>>>;
} = {}): IAutoMoviePartAssembly {
  const event = input.event ?? "shot";
  const runway = input.runway ?? event === "javelin";
  const lineHeight = input.lineHeight ?? 0.005;
  const line = input.line ?? 0.05;
  const lineLength = input.lineLength ?? 0.75;
  const paint = input.colors?.paint ?? "#f4f4f0";
  const parts: Record<string, {
    readonly shape: IAutoMovieModelDeclaration.IBind<import("@automovie/interface").IAutoMoviePartLeaf.Shape, string>;
    readonly at?: readonly [Measure, Measure, Measure];
    readonly frame?: IAutoMovieModelDeclaration.IBind<import("@automovie/interface").IAutoMoviePartDeclaredFrame, string>;
    readonly material?: string;
    readonly color?: string;
    readonly weight?: IAutoMovieModelDeclaration.IBind<import("@automovie/interface").IAutoMoviePartLeaf.Weight, string>;
  }> = {};
  const sites: Record<string, IAutoMovieModelDeclaration.IBind<import("@automovie/interface").IAutoMoviePartLeaf.ISurface, string>> = {};
  if (runway) {
    const length = input.length ?? 30;
    const width = input.width ?? 4;
    const radius = input.radius ?? 8;
    const arcWidth = input.arcWidth ?? 0.07;
    const halfW = AutoMovieArchetypeMeasure.product([0.5, width]);
    parts.runway = {
      shape: { type: "box", width, height: lineHeight, depth: length },
      at: [0, AutoMovieArchetypeMeasure.product([0.5, lineHeight]), AutoMovieArchetypeMeasure.product([-0.5, length])],
      material: "composite", color: input.colors?.runway ?? "#b5553a", weight: { type: "allocated" },
    };
    for (const [name, sign] of [["leftEndLine", 1], ["rightEndLine", -1]] as const) {
      parts[name] = {
        shape: { type: "box", width: lineLength, height: lineHeight, depth: arcWidth },
        at: [
          AutoMovieArchetypeMeasure.product([sign, AutoMovieArchetypeMeasure.sum([halfW, AutoMovieArchetypeMeasure.product([0.5, lineLength])])]),
          AutoMovieArchetypeMeasure.product([0.5, lineHeight]),
          AutoMovieArchetypeMeasure.product([0.5, arcWidth]),
        ],
        material: "composite", color: paint, weight: { type: "allocated" },
      };
    }
    sites.arc = AutoMovieArchetypeContact.pad({
      frame: AutoMovieArchetypeLocalFrame.turns([0, lineHeight, 0], []),
      width,
      depth: radius,
    });
    return buildAssembly({
      parts, sites,
      ports: { arc: { frame: AutoMovieArchetypeLocalFrame.turns([0, lineHeight, 0], []), accepts: "support" } },
      totalKg: input.massKg ?? 5,
    });
  }
  const diameter = input.diameter ?? (event === "discus" ? 2.5 : 2.135);
  const radius = AutoMovieArchetypeMeasure.product([0.5, diameter]);
  const rim = input.rim ?? 0.006;
  const edge = AutoMovieArchetypeMeasure.sum([lineHeight, input.sunk ?? 0.02]);
  const stop = input.stopBoard ?? event === "shot";
  parts.circle = {
    shape: {
      type: "tube",
      stations: [{ y: 0, outer: radius }, { y: lineHeight, outer: radius }],
    },
    material: "concrete", color: input.colors?.floor ?? "#9a9ea3", weight: { type: "allocated" },
  };
  parts.rim = {
    shape: {
      type: "torus",
      radius: AutoMovieArchetypeMeasure.sum([radius, AutoMovieArchetypeMeasure.product([0.5, rim])]),
      tube: AutoMovieArchetypeMeasure.product([0.5, rim]),
    },
    at: [0, AutoMovieArchetypeMeasure.product([0.5, edge]), 0],
    material: "steel", color: paint, weight: { type: "allocated" },
  };
  const halfSector = AutoMovieArchetypeMeasure.product([
    0.5,
    input.sector ?? 34.92,
  ]);
  const sectorLength = input.sectorLength ?? 5;
  const sectorNear = input.sectorNear ?? 1.5;
  const lineCenter = AutoMovieArchetypeMeasure.sum([
    sectorNear,
    AutoMovieArchetypeMeasure.product([0.5, sectorLength]),
  ]);
  for (const [name, sign] of [["leftSectorLine", 1], ["rightSectorLine", -1]] as const) {
    parts[name] = {
      shape: { type: "box", width: line, height: input.tape ?? 0.002, depth: sectorLength },
      at: [0, AutoMovieArchetypeMeasure.product([0.5, input.tape ?? 0.002]), lineCenter],
      frame: AutoMovieArchetypeLocalFrame.turns(
        [0, AutoMovieArchetypeMeasure.product([0.5, input.tape ?? 0.002]), lineCenter],
        [{ axis: "y", degrees: AutoMovieArchetypeMeasure.product([sign, halfSector]) }],
      ),
      material: "composite", color: paint, weight: { type: "allocated" },
    };
    // Keep the frame at the line middle while the box rotates about the origin of the circle.
    parts[name] = {
      ...parts[name]!,
      at: [0, AutoMovieArchetypeMeasure.product([0.5, input.tape ?? 0.002]), lineCenter],
    };
  }
  if (stop) {
    const stopWidth = input.stopWidth ?? 0.112;
    const stopHeight = input.stopHeight ?? 0.1;
    const halfDiameter = AutoMovieArchetypeMeasure.product([0.5, diameter]);
    parts.stopFoot = {
      shape: { type: "box", width: halfDiameter, height: edge, depth: stopWidth },
      at: [0, AutoMovieArchetypeMeasure.product([0.5, edge]), AutoMovieArchetypeMeasure.sum([radius, AutoMovieArchetypeMeasure.product([0.5, stopWidth])])],
      material: "wood", color: paint, weight: { type: "allocated" },
    };
    parts.stopBoard = {
      shape: { type: "box", width: halfDiameter, height: stopHeight, depth: stopWidth },
      at: [0, AutoMovieArchetypeMeasure.sum([edge, AutoMovieArchetypeMeasure.product([0.5, stopHeight])]), AutoMovieArchetypeMeasure.sum([radius, AutoMovieArchetypeMeasure.product([0.5, stopWidth])])],
      material: "wood", color: paint, weight: { type: "allocated" },
    };
  }
  sites.circle = AutoMovieArchetypeContact.pad({
    frame: AutoMovieArchetypeLocalFrame.turns([0, lineHeight, 0], []),
    width: diameter,
    depth: diameter,
  });
  return buildAssembly({
    parts, sites,
    ports: { circle: { frame: AutoMovieArchetypeLocalFrame.turns([0, lineHeight, 0], []), accepts: "support" } },
    totalKg: input.massKg ?? 5,
  });
}
