import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { buildAssembly } from "./buildAssembly";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;

/** Declare starting blocks on a rail with sliding front and rear clamps. */
export function declareStartingBlockPart(input: {
  readonly model?: "PBS-01" | "PBS15-02-W";
  readonly frontFoot?: "left" | "right";
  readonly spikes?: number;
  readonly rail?: Measure;
  readonly railLength?: Measure;
  readonly railHeight?: Measure;
  readonly plateWidth?: Measure;
  readonly plateHeight?: Measure;
  readonly plateThickness?: Measure;
  readonly coverThickness?: Measure;
  readonly clampLength?: Measure;
  readonly clampHeight?: Measure;
  readonly setback?: Measure;
  readonly spacing?: Measure;
  readonly angle?: Measure;
  readonly rearAngle?: Measure;
  readonly spikeLength?: Measure;
  readonly spikeDiameter?: Measure;
  readonly massKg?: Measure;
  readonly colors?: Readonly<Partial<Record<"rail" | "fitting" | "plate" | "cover", string>>>;
} = {}): IAutoMoviePartAssembly {
  const model = input.model ?? "PBS-01";
  const modelSize = model === "PBS15-02-W"
    ? { rail: 0.08, railLength: 0.908, plateWidth: 0.13, plateHeight: 0.245, mass: 5.4 }
    : { rail: 0.075, railLength: 0.85, plateWidth: 0.115, plateHeight: 0.19, mass: 7.7 };
  const rail = input.rail ?? modelSize.rail;
  const railLength = input.railLength ?? modelSize.railLength;
  const plateWidth = input.plateWidth ?? modelSize.plateWidth;
  const plateHeight = input.plateHeight ?? modelSize.plateHeight;
  const railHeight = input.railHeight ?? AutoMovieArchetypeMeasure.product([0.5, rail]);
  const plateThickness = input.plateThickness ?? 0.02;
  const coverThickness = input.coverThickness ?? 0.006;
  const clampLength = input.clampLength ?? 0.06;
  const clampHeight = input.clampHeight ?? 0.04;
  const setback = input.setback ?? 0.1;
  const spacing = input.spacing ?? 0.25;
  const spikeLength = input.spikeLength ?? 0.009;
  const spikeDiameter = input.spikeDiameter ?? 0.004;
  const colors = {
    rail: input.colors?.rail ?? "#8a8d91",
    fitting: input.colors?.fitting ?? "#5b5f64",
    plate: input.colors?.plate ?? "#2c2f33",
    cover: input.colors?.cover ?? "#a3342b",
  };
  const metal = model === "PBS15-02-W" ? "aluminium" : "steel";
  const parts: Record<string, {
    readonly shape: IAutoMovieModelDeclaration.IBind<import("@automovie/interface").IAutoMoviePartLeaf.Shape, string>;
    readonly at?: readonly [Measure, Measure, Measure];
    readonly frame?: IAutoMovieModelDeclaration.IBind<import("@automovie/interface").IAutoMoviePartDeclaredFrame, string>;
    readonly material?: string;
    readonly color?: string;
    readonly weight?: IAutoMovieModelDeclaration.IBind<import("@automovie/interface").IAutoMoviePartLeaf.Weight, string>;
    readonly motion?: {
      readonly type: "slide";
      readonly range: [Measure, Measure];
      readonly control?: string;
    };
  }> = {
    rail: {
      shape: { type: "box", width: rail, height: railHeight, depth: railLength },
      at: [0, AutoMovieArchetypeMeasure.product([0.5, railHeight]), AutoMovieArchetypeMeasure.product([-0.5, railLength])],
      material: metal, color: colors.rail, weight: { type: "allocated" },
    },
  };
  const spikes = input.spikes ?? 5;
  for (let index = 0; index < spikes; index += 1) {
    const share = index / spikes;
    parts[`spike${index}`] = {
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: AutoMovieArchetypeMeasure.product([0.5, spikeDiameter]) },
          { y: spikeLength, outer: AutoMovieArchetypeMeasure.product([0.5, spikeDiameter]) },
        ],
      },
      frame: AutoMovieArchetypeLocalFrame.turns(
        [0, 0, AutoMovieArchetypeMeasure.product([-share, railLength])],
        [{ axis: "x", degrees: 180 }],
      ),
      material: metal, color: colors.fitting, weight: { type: "allocated" },
    };
  }
  const frontSide = input.frontFoot === "left" ? 1 : -1;
  for (const [name, side, back, control, low, high] of [
    ["frontClamp", frontSide, setback, "frontSlide", -0.1, 0.15],
    ["rearClamp", -frontSide, AutoMovieArchetypeMeasure.sum([setback, spacing]), "rearSlide", -0.25, 0.1],
  ] as const) {
    const x = AutoMovieArchetypeMeasure.product([0.5 * side, AutoMovieArchetypeMeasure.sum([rail, plateWidth])]);
    const coverX = x;
    const plateAt: readonly [Measure, Measure, Measure] = [x, AutoMovieArchetypeMeasure.sum([railHeight, AutoMovieArchetypeMeasure.product([0.2, plateHeight])]), back];
    parts[`${name}Clamp`] = {
      shape: { type: "box", width: rail, height: clampHeight, depth: clampLength },
      at: [0, AutoMovieArchetypeMeasure.sum([railHeight, AutoMovieArchetypeMeasure.product([0.5, clampHeight])]), back],
      material: metal, color: colors.fitting, weight: { type: "allocated" },
    };
    parts[`${name}Plate`] = {
      shape: { type: "box", width: plateWidth, height: plateHeight, depth: plateThickness },
      at: plateAt,
      material: metal, color: colors.plate, weight: { type: "allocated" },
    };
    parts[`${name}Cover`] = {
      shape: { type: "box", width: plateWidth, height: plateHeight, depth: coverThickness },
      at: [coverX, plateAt[1], AutoMovieArchetypeMeasure.sum([back, plateThickness])],
      material: "rubber", color: colors.cover, weight: { type: "allocated" },
      motion: {
        type: "slide",
        range: [low, high],
        control,
      },
    };
  }
  const sites: Record<string, IAutoMovieModelDeclaration.IBind<import("@automovie/interface").IAutoMoviePartLeaf.ISurface, string>> = {
    front: AutoMovieArchetypeContact.pad({
      frame: AutoMovieArchetypeLocalFrame.facing(
        [
          AutoMovieArchetypeMeasure.product([0.5 * frontSide, AutoMovieArchetypeMeasure.sum([rail, plateWidth])]),
          AutoMovieArchetypeMeasure.sum([railHeight, AutoMovieArchetypeMeasure.product([0.5, plateHeight])]),
          setback,
        ],
        [0, 0, 1],
        [1, 0, 0],
      ),
      width: plateWidth,
      depth: plateHeight,
    }),
    rear: AutoMovieArchetypeContact.pad({
      frame: AutoMovieArchetypeLocalFrame.facing(
        [
          AutoMovieArchetypeMeasure.product([-0.5 * frontSide, AutoMovieArchetypeMeasure.sum([rail, plateWidth])]),
          AutoMovieArchetypeMeasure.sum([railHeight, AutoMovieArchetypeMeasure.product([0.5, plateHeight])]),
          AutoMovieArchetypeMeasure.sum([setback, spacing]),
        ],
        [0, 0, 1],
        [1, 0, 0],
      ),
      width: plateWidth,
      depth: plateHeight,
    }),
  };
  return buildAssembly({
    parts,
    sites,
    totalKg: input.massKg ?? modelSize.mass,
  });
}
