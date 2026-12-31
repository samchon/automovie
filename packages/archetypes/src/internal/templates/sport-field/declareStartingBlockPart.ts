import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { SPORT_FIELD_DRAWINGS } from "./SPORT_FIELD_DRAWINGS";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;

const MATTER = { "PBS-01": "steel", "PBS15-02-W": "aluminium" } as const;

const MODELS = {
  "PBS-01": { rail: 0.075, railLength: 0.85, plateWidth: 0.115, plateHeight: 0.19, mass: 7.7 },
  "PBS15-02-W": { rail: 0.08, railLength: 0.908, plateWidth: 0.13, plateHeight: 0.245, mass: 5.4 },
} as const;

/** Declare starting blocks on a pinned rail with sliding front and rear clamp assemblies. */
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
  const modelSize = MODELS[model];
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
  const angle = input.angle ?? 25;
  const rearAngle = input.rearAngle ?? angle;
  const spikeLength = input.spikeLength ?? 0.009;
  const spikeDiameter = input.spikeDiameter ?? 0.004;
  const massKg = input.massKg ?? modelSize.mass;
  const colors = {
    rail: input.colors?.rail ?? "#8a8d91",
    fitting: input.colors?.fitting ?? "#5b5f64",
    plate: input.colors?.plate ?? "#2c2f33",
    cover: input.colors?.cover ?? "#a3342b",
  };
  const metal = MATTER[model];
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const slideAxis = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], [{ axis: "x", degrees: 90 }]);
  const halfRailH = AutoMovieArchetypeMeasure.product([0.5, railHeight]);
  const halfRailLen = AutoMovieArchetypeMeasure.product([-0.5, railLength]);
  const spikeR = AutoMovieArchetypeMeasure.product([0.5, spikeDiameter]);
  const spikeZ = AutoMovieArchetypeMeasure.product([
    AutoMovieArchetypeMeasure.ratio(
      AutoMovieArchetypeMeasure.difference(-0.5, { dimension: "{spike}" }),
      { dimension: "{spike.count}" },
    ),
    railLength,
  ]);
  const spikeFrame = AutoMovieArchetypeLocalFrame.turns([0, 0, spikeZ], [{ axis: "x", degrees: 180 }]);

  const railLeaf = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "box", width: rail, height: railHeight, depth: railLength },
      material: metal,
      color: colors.rail,
      weight: { type: "allocated" },
    },
    ports: { base: { frame: identity, accepts: "both" } },
    drawing: SPORT_FIELD_DRAWINGS.startingRail,
  });

  const blockFramePorts: Record<string, IAutoMoviePartPort> = {
    base: { frame: identity, accepts: "both" },
    railMount: { frame: AutoMovieArchetypeLocalFrame.turns([0, halfRailH, halfRailLen], []), accepts: "base" },
  };
  const uses: Record<string, IAutoMoviePartUse> = {
    rail: AutoMovieArchetypePart.use(railLeaf),
  };
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  const sites: Record<string, IAutoMoviePartAssembly.IRef> = {};

  const between = AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.difference(spacing, clampLength)]);
  const behind = AutoMovieArchetypeMeasure.sum([setback, spacing]);
  const deep = AutoMovieArchetypeMeasure.sum([plateThickness, coverThickness]);
  const ahead: 1 | -1 = input.frontFoot === "left" ? 1 : -1;

  for (const { name, side, back, lean, range } of [
    {
      name: "front",
      side: ahead,
      back: setback,
      lean: angle,
      range: [AutoMovieArchetypeMeasure.product([-1, between]), setback] as const,
    },
    {
      name: "rear",
      side: -ahead,
      back: behind,
      lean: rearAngle,
      range: [
        AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.sum([behind, clampLength]), railLength),
        between,
      ] as const,
    },
  ]) {
    const x = AutoMovieArchetypeMeasure.product([0.5 * side, AutoMovieArchetypeMeasure.sum([rail, plateWidth])]);
    const negLean = AutoMovieArchetypeMeasure.product([-1, lean]);
    const offset = AutoMovieArchetypeMeasure.product([deep, AutoMovieArchetypeMeasure.cos(lean)]);
    const edgeZ = AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.product([-1, back]), offset);
    const halfH = AutoMovieArchetypeMeasure.product([0.5, plateHeight]);
    const clampY = AutoMovieArchetypeMeasure.sum([railHeight, AutoMovieArchetypeMeasure.product([0.5, clampHeight])]);
    const clampZ = AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.product([-0.5, clampLength]), back);
    const clampPortFrame = AutoMovieArchetypeLocalFrame.turns([0, clampY, clampZ], slideAxis.turns);
    const mountName = `${name}ClampMount`;
    blockFramePorts[mountName] = { frame: clampPortFrame, accepts: "support" };

    const clampFrame = AutoMovieArchetypePart.frame({
      base: { frame: clampPortFrame, accepts: "base" },
      clampMount: { frame: AutoMovieArchetypeLocalFrame.turns([0, clampY, clampZ], []), accepts: "base" },
      plateMount: { frame: AutoMovieArchetypeLocalFrame.turns([x, railHeight, edgeZ], [{ axis: "x", degrees: negLean }]), accepts: "base" },
      coverMount: { frame: AutoMovieArchetypeLocalFrame.turns([x, railHeight, edgeZ], [{ axis: "x", degrees: negLean }]), accepts: "base" },
    });
    const clampLeaf = AutoMovieArchetypePart.leaf({
      element: {
        shape: { type: "box", width: rail, height: clampHeight, depth: clampLength },
        material: metal,
        color: colors.fitting,
        weight: { type: "allocated" },
      },
      ports: { base: { frame: identity, accepts: "both" } },
      drawing: SPORT_FIELD_DRAWINGS.sheetY,
    });
    const plateLeaf = AutoMovieArchetypePart.leaf({
      element: {
        shape: { type: "box", width: plateWidth, height: plateHeight, depth: plateThickness },
        material: metal,
        color: colors.plate,
        weight: { type: "allocated" },
      },
      ports: {
        base: {
          frame: AutoMovieArchetypeLocalFrame.turns(
            [0, AutoMovieArchetypeMeasure.product([-1, halfH]), AutoMovieArchetypeMeasure.product([-0.5, plateThickness])],
            [],
          ),
          accepts: "both",
        },
      },
      drawing: SPORT_FIELD_DRAWINGS.sheetZ,
    });
    const coverLeaf = AutoMovieArchetypePart.leaf({
      element: {
        shape: { type: "box", width: plateWidth, height: plateHeight, depth: coverThickness },
        material: "rubber",
        color: colors.cover,
        weight: { type: "allocated" },
      },
      ports: {
        base: {
          frame: AutoMovieArchetypeLocalFrame.turns(
            [
              0,
              AutoMovieArchetypeMeasure.product([-1, halfH]),
              AutoMovieArchetypeMeasure.difference(
                AutoMovieArchetypeMeasure.product([-1, plateThickness]),
                AutoMovieArchetypeMeasure.product([0.5, coverThickness]),
              ),
            ],
            [],
          ),
          accepts: "both",
        },
      },
      sites: {
        [name]: AutoMovieArchetypeContact.pad({
          frame: AutoMovieArchetypeLocalFrame.facing(
            [0, 0, AutoMovieArchetypeMeasure.product([0.5, coverThickness])],
            [0, 0, 1],
            [1, 0, 0],
          ),
          width: plateWidth,
          depth: plateHeight,
        }),
      },
      drawing: SPORT_FIELD_DRAWINGS.footFace,
    });

    const clampAssembly = AutoMovieArchetypePart.assemble({
      base: "clampFrame",
      uses: {
        clampFrame: AutoMovieArchetypePart.use(clampFrame),
        clamp: AutoMovieArchetypePart.use(clampLeaf),
        plate: AutoMovieArchetypePart.use(plateLeaf),
        cover: AutoMovieArchetypePart.use(coverLeaf),
      },
      joins: {
        clamp: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("clampFrame", "clampMount"), AutoMovieArchetypePart.ref("clamp", "base")),
        plate: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("clampFrame", "plateMount"), AutoMovieArchetypePart.ref("plate", "base")),
        cover: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("clampFrame", "coverMount"), AutoMovieArchetypePart.ref("cover", "base")),
      },
      ports: {
        base: AutoMovieArchetypePart.ref("clampFrame", "base"),
      },
      sites: {
        [name]: AutoMovieArchetypePart.ref("cover", name),
      },
    });

    const clampKey = `${name}Clamp`;
    uses[clampKey] = AutoMovieArchetypePart.use(clampAssembly);
    joins[`${name}Slide`] = AutoMovieArchetypePart.slide(
      AutoMovieArchetypePart.ref("frame", mountName),
      AutoMovieArchetypePart.ref(clampKey, "base"),
      range,
    );
    controls[`${name}Slide`] = { joint: `${name}Slide` };
    sites[name] = AutoMovieArchetypePart.ref(clampKey, name);
  }

  uses.frame = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(blockFramePorts));
  joins.rail = AutoMovieArchetypePart.fixed(
    AutoMovieArchetypePart.ref("frame", "railMount"),
    AutoMovieArchetypePart.ref("rail", "base"),
  );

  const spikeLeaf = AutoMovieArchetypePart.leaf({
    element: {
      shape: { type: "tube", stations: [{ y: 0, outer: spikeR }, { y: spikeLength, outer: spikeR }] },
      material: metal,
      color: colors.fitting,
      weight: { type: "allocated" },
    },
    ports: { base: { frame: identity, accepts: "both" } },
    drawing: SPORT_FIELD_DRAWINGS.spikeTip,
  });
  const spikeMount = AutoMovieArchetypePart.frame({
    base: { frame: identity, accepts: "both" },
    tip: { frame: spikeFrame, accepts: "base" },
  });

  const groups: IAutoMoviePartAssembly.IGroup[] = [{
    index: "spike",
    count: {
      name: "spikes",
      value: input.spikes ?? 5,
      least: 0,
      reason: "The rail can lack spikes.",
    },
    each: {
      uses: {
        "spikeMount{spike}": AutoMovieArchetypePart.use(spikeMount),
        "spike{spike}": AutoMovieArchetypePart.use(spikeLeaf),
      },
      joins: {
        "spikeMount{spike}": AutoMovieArchetypePart.fixed(
          AutoMovieArchetypePart.ref("frame", "base"),
          AutoMovieArchetypePart.ref("spikeMount{spike}", "base"),
        ),
        "spike{spike}": AutoMovieArchetypePart.fixed(
          AutoMovieArchetypePart.ref("spikeMount{spike}", "tip"),
          AutoMovieArchetypePart.ref("spike{spike}", "base"),
        ),
      },
    },
  }];

  return AutoMovieArchetypePart.assemble({
    base: "frame",
    uses,
    groups,
    joins,
    ports: { base: AutoMovieArchetypePart.ref("frame", "base") },
    sites,
    controls,
    totalKg: massKg,
  });
}
