import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelYieldSheet,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { buildAssembly } from "./buildAssembly";
import { SPORT_FIELD_DRAWINGS } from "./SPORT_FIELD_DRAWINGS";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Point = readonly [Measure, Measure, Measure];
type Bind<Value> = IAutoMovieModelDeclaration.IBind<Value, string>;

function strutShape(from: Point, to: Point, radius: Measure, along: Point = [1, 0, 0]): {
  readonly shape: Bind<IAutoMoviePartLeaf.Shape>;
  readonly frame: Bind<import("@automovie/interface").IAutoMoviePartDeclaredFrame>;
} {
  const dx = AutoMovieArchetypeMeasure.difference(to[0], from[0]);
  const dy = AutoMovieArchetypeMeasure.difference(to[1], from[1]);
  const dz = AutoMovieArchetypeMeasure.difference(to[2], from[2]);
  const len = AutoMovieArchetypeMeasure.sqrt(
    AutoMovieArchetypeMeasure.sum([
      AutoMovieArchetypeMeasure.power(dx, 2),
      AutoMovieArchetypeMeasure.power(dy, 2),
      AutoMovieArchetypeMeasure.power(dz, 2),
    ]),
  );
  return {
    shape: { type: "tube", stations: [{ y: 0, outer: radius }, { y: len, outer: radius }] },
    frame: AutoMovieArchetypeLocalFrame.facing(from, [dx, dy, dz], along),
  };
}

function stringNet(
  twine: Measure,
  rows: number,
  columns: number,
  corners: readonly [Point, Point, Point, Point],
): Bind<IAutoMoviePartLeaf.Shape> {
  const pt = ([x, y, z]: Point) => ({ x, y, z });
  return {
    type: "pattern",
    rule: {
      type: "strings",
      width: twine,
      depth: twine,
      panel: { sections: [[pt(corners[0]), pt(corners[1])], [pt(corners[2]), pt(corners[3])]] },
      families: [
        { along: { x: 0, y: 1 }, gaps: columns },
        { along: { x: 1, y: 0 }, gaps: rows },
      ],
    },
  };
}

/** Declare a floating water polo goal at the waterline facing +Z. */
export function declareWaterPoloGoalPart(input: {
  readonly width?: Measure;
  readonly height?: Measure;
  readonly bar?: Measure;
  readonly depth?: Measure;
  readonly massKg?: Measure;
  readonly build?: Readonly<{
    readonly rows?: number;
    readonly columns?: number;
    readonly rear?: number;
    readonly float?: Readonly<Partial<Record<"width" | "height" | "out" | "sink", number>>>;
    readonly stay?: Readonly<Partial<Record<"radius" | "foot", number>>>;
    readonly cord?: number;
  }>;
  readonly hemEdges?: boolean;
  readonly mesh?: Readonly<Pick<IAutoMovieModelYieldSheet, "fabric" | "source"> & { readonly weight: number; readonly pitch: number }>;
  readonly colors?: Readonly<Partial<Record<"frame" | "net", string>>>;
} = {}): IAutoMoviePartAssembly {
  const width = input.width ?? 3;
  const height = input.height ?? 0.9;
  const bar = input.bar ?? 0.075;
  const depth = input.depth ?? 0.55;
  const massKg = input.massKg ?? 35;
  const build = {
    rows: input.build?.rows ?? 8,
    columns: input.build?.columns ?? 23,
    rear: input.build?.rear ?? 0.66,
    float: {
      width: input.build?.float?.width ?? 0.14,
      height: input.build?.float?.height ?? 0.13,
      out: input.build?.float?.out ?? 0.11,
      sink: input.build?.float?.sink ?? 0.03,
    },
    stay: {
      radius: input.build?.stay?.radius ?? 0.017,
      foot: input.build?.stay?.foot ?? 0.03,
    },
    cord: input.build?.cord ?? 0.003,
  };
  const colors = {
    frame: input.colors?.frame ?? "#fbf9ef",
    net: input.colors?.net ?? "#d9dde0",
  };
  const halfBar = AutoMovieArchetypeMeasure.product([0.5, bar]);
  const postX = AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([0.5, width]), halfBar]);
  const negPostX = AutoMovieArchetypeMeasure.product([-1, postX]);
  const crownY = AutoMovieArchetypeMeasure.sum([height, halfBar]);
  const span = AutoMovieArchetypeMeasure.sum([width, AutoMovieArchetypeMeasure.product([2, bar])]);
  const behindZ = AutoMovieArchetypeMeasure.product([-1, bar]);
  const backZ = AutoMovieArchetypeMeasure.product([-1, depth]);
  const floatDepth = AutoMovieArchetypeMeasure.sum([depth, bar]);
  const floatZ = AutoMovieArchetypeMeasure.product([-0.5, depth]);
  const halfH = AutoMovieArchetypeMeasure.product([0.5, height]);
  const twine = AutoMovieArchetypeMeasure.product([2, build.cord]);
  const drop = AutoMovieArchetypeMeasure.difference(height, build.rear);
  const run = AutoMovieArchetypeMeasure.difference(depth, bar);
  const topSlope = AutoMovieArchetypeMeasure.sqrt(
    AutoMovieArchetypeMeasure.sum([
      AutoMovieArchetypeMeasure.power(run, 2),
      AutoMovieArchetypeMeasure.power(drop, 2),
    ]),
  );
  const topTilt = AutoMovieArchetypeMeasure.atan(AutoMovieArchetypeMeasure.ratio(drop, run));
  const midTopY = AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([height, build.rear])]);
  const midTopZ = AutoMovieArchetypeMeasure.product([-0.5, AutoMovieArchetypeMeasure.sum([bar, depth])]);

  const sideNetShape: Bind<IAutoMoviePartLeaf.Shape> = {
    type: "extrusion",
    outer: [
      { x: bar, y: 0 },
      { x: depth, y: 0 },
      { x: depth, y: build.rear },
      { x: bar, y: height },
    ],
    depth: twine,
  };

  const parts: Record<string, Parameters<typeof buildAssembly>[0]["parts"][string]> = {
    crossbar: {
      shape: { type: "box", width: span, height: bar, depth: bar },
      at: [0, crownY, AutoMovieArchetypeMeasure.product([-0.5, bar])],
      material: "composite",
      color: colors.frame,
      weight: { type: "allocated" },
      drawing: SPORT_FIELD_DRAWINGS.tubeX,
    },
    rearRail: {
      ...strutShape([negPostX, build.rear, backZ], [postX, build.rear, backZ], build.stay.radius, [0, 1, 0]),
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
    },
  };
  for (const [name, sign] of [["left", 1], ["right", -1]] as const) {
    const px = AutoMovieArchetypeMeasure.product([sign, postX]);
    parts[`post-${name}`] = {
      shape: { type: "box", width: bar, height, depth: bar },
      at: [px, halfH, AutoMovieArchetypeMeasure.product([-0.5, bar])],
      material: "composite",
      color: colors.frame,
      weight: { type: "allocated" },
      drawing: SPORT_FIELD_DRAWINGS.tubeY,
    };
    parts[`float-${name}`] = {
      shape: { type: "box", width: build.float.width, height: build.float.height, depth: floatDepth },
      at: [
        AutoMovieArchetypeMeasure.sum([px, AutoMovieArchetypeMeasure.product([sign, build.float.out])]),
        AutoMovieArchetypeMeasure.product([-1, build.float.sink]),
        floatZ,
      ],
      material: "composite",
      color: colors.frame,
      weight: { type: "allocated" },
      drawing: SPORT_FIELD_DRAWINGS.roundedFloat,
    };
    parts[`topStay-${name}`] = {
      ...strutShape([px, crownY, behindZ], [px, build.rear, backZ], build.stay.radius),
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
    };
    parts[`rearStay-${name}`] = {
      ...strutShape([px, build.stay.foot, backZ], [px, build.rear, backZ], build.stay.radius),
      material: "steel",
      color: colors.frame,
      weight: { type: "allocated" },
    };
  }

  const sites: Record<string, Bind<IAutoMoviePartLeaf.ISurface>> = {
    mouth: AutoMovieArchetypeContact.opening({
      frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, 1], [1, 0, 0]),
      width,
      height,
    }),
  };

  const mesh = input.mesh;
  if (input.hemEdges === true || mesh !== undefined) {
    const deep = AutoMovieArchetypeMeasure.product([4, build.stay.radius]);
    sites.hemCrossbar = AutoMovieArchetypeContact.face({
      frame: AutoMovieArchetypeLocalFrame.facing([0, height, behindZ], [0, 0, 1], [1, 0, 0]),
      width: AutoMovieArchetypeMeasure.product([2, postX]),
      depth: deep,
    });
    sites.hemRail = AutoMovieArchetypeContact.face({
      frame: AutoMovieArchetypeLocalFrame.facing([0, build.rear, backZ], [0, 0, 1], [1, 0, 0]),
      width: AutoMovieArchetypeMeasure.product([2, postX]),
      depth: deep,
    });
    for (const [label, side] of [["Left", 1], ["Right", -1]] as const) {
      const px = AutoMovieArchetypeMeasure.product([side, postX]);
      sites[`hemPost${label}`] = AutoMovieArchetypeContact.face({
        frame: AutoMovieArchetypeLocalFrame.facing([px, halfH, behindZ], [0, 0, 1], [1, 0, 0]),
        width: deep, depth: height,
      });
      sites[`hemTop${label}`] = AutoMovieArchetypeContact.face({
        frame: AutoMovieArchetypeLocalFrame.facing([px, midTopY, midTopZ], [0, 0, 1], [1, 0, 0]),
        width: deep, depth: topSlope,
      });
      sites[`hemRear${label}`] = AutoMovieArchetypeContact.face({
        frame: AutoMovieArchetypeLocalFrame.facing([px, AutoMovieArchetypeMeasure.product([0.5, build.rear]), backZ], [0, 0, 1], [1, 0, 0]),
        width: deep, depth: build.rear,
      });
    }
  }

  const cosTop = AutoMovieArchetypeMeasure.cos(topTilt);
  const sinTop = AutoMovieArchetypeMeasure.sin(topTilt);
  const negMidTopY = AutoMovieArchetypeMeasure.product([-1, midTopY]);
  const negMidTopZ = AutoMovieArchetypeMeasure.product([-1, midTopZ]);
  const netDefs = [
    {
      name: "net-left",
      shape: sideNetShape,
      frame: AutoMovieArchetypeLocalFrame.turns([postX, 0, 0], [{ axis: "y", degrees: 90 }]),
      carry: AutoMovieArchetypeLocalFrame.turns([0, 0, negPostX], [{ axis: "y", degrees: -90 }]),
      along: "y" as const,
      undo: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], [{ axis: "y", degrees: -90 }]),
      corners: [[postX, 0, behindZ], [postX, 0, backZ], [postX, height, behindZ], [postX, build.rear, backZ]] as const,
      hems: {
        hemPostLeft: [bar, halfH, 0],
        hemTopLeft: [AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([bar, depth])]), midTopY, 0],
        hemRearLeft: [depth, AutoMovieArchetypeMeasure.product([0.5, build.rear]), 0],
      },
    },
    {
      name: "net-right",
      shape: sideNetShape,
      frame: AutoMovieArchetypeLocalFrame.turns([negPostX, 0, 0], [{ axis: "y", degrees: 90 }]),
      carry: AutoMovieArchetypeLocalFrame.turns([0, 0, postX], [{ axis: "y", degrees: -90 }]),
      along: "y" as const,
      undo: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], [{ axis: "y", degrees: -90 }]),
      corners: [[negPostX, 0, behindZ], [negPostX, 0, backZ], [negPostX, height, behindZ], [negPostX, build.rear, backZ]] as const,
      hems: {
        hemPostRight: [bar, halfH, 0],
        hemTopRight: [AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([bar, depth])]), midTopY, 0],
        hemRearRight: [depth, AutoMovieArchetypeMeasure.product([0.5, build.rear]), 0],
      },
    },
    {
      name: "netTop",
      shape: { type: "box", width: AutoMovieArchetypeMeasure.product([2, postX]), height: twine, depth: topSlope } as Bind<IAutoMoviePartLeaf.Shape>,
      frame: AutoMovieArchetypeLocalFrame.turns([0, midTopY, midTopZ], [{ axis: "x", degrees: AutoMovieArchetypeMeasure.product([-1, topTilt]) }]),
      carry: AutoMovieArchetypeLocalFrame.turns([
        0,
        AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([negMidTopY, cosTop]), AutoMovieArchetypeMeasure.product([negMidTopZ, sinTop])]),
        AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([negMidTopY, sinTop]), AutoMovieArchetypeMeasure.product([negMidTopZ, cosTop])]),
      ], [{ axis: "x", degrees: topTilt }]),
      along: "z" as const,
      undo: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], [{ axis: "x", degrees: topTilt }]),
      corners: [[negPostX, height, behindZ], [postX, height, behindZ], [negPostX, build.rear, backZ], [postX, build.rear, backZ]] as const,
      hems: {
        hemCrossbar: [0, 0, AutoMovieArchetypeMeasure.product([0.5, topSlope])],
        hemRail: [0, 0, AutoMovieArchetypeMeasure.product([-0.5, topSlope])],
        hemTopLeft: [postX, 0, 0],
        hemTopRight: [negPostX, 0, 0],
      },
    },
    {
      name: "netBack",
      shape: { type: "box", width: AutoMovieArchetypeMeasure.product([2, postX]), height: build.rear, depth: twine } as Bind<IAutoMoviePartLeaf.Shape>,
      frame: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.product([0.5, build.rear]), backZ], []),
      carry: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.product([-0.5, build.rear]), depth], []),
      along: "y" as const,
      undo: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []),
      corners: [[negPostX, 0, backZ], [postX, 0, backZ], [negPostX, build.rear, backZ], [postX, build.rear, backZ]] as const,
      hems: {
        hemRail: [0, AutoMovieArchetypeMeasure.product([0.5, build.rear]), 0],
        hemRearLeft: [postX, 0, 0],
        hemRearRight: [negPostX, 0, 0],
      },
    },
  ];

  const extraUses: Record<string, IAutoMoviePartUse> = {};
  const extraJoins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {};
  const framePorts: Record<string, IAutoMoviePartPort> = {};

  if (mesh === undefined) {
    for (const panel of netDefs) {
      parts[panel.name] = {
        shape: panel.shape,
        frame: panel.frame,
        material: "fabric",
        color: colors.net,
        opacity: 0,
        weight: { type: "allocated" },
      };
      parts[`${panel.name}Strings`] = {
        shape: stringNet(twine, build.rows, build.columns, panel.corners),
        material: "fabric",
        color: colors.net,
        weight: { type: "drawing" },
      };
    }
  } else {
    const clear = AutoMovieArchetypeMeasure.difference(1, AutoMovieArchetypeMeasure.ratio(twine, mesh.pitch));
    for (const panel of netDefs) {
      const carryName = `${panel.name}Strings`;
      const ports: Record<string, IAutoMoviePartPort> = {
        carry: AutoMovieArchetypeLocalFrame.port(panel.carry, "support"),
      };
      for (const [hem, xyz] of Object.entries(panel.hems) as [string, Point][]) {
        ports[hem] = AutoMovieArchetypeLocalFrame.port(
          AutoMovieArchetypeLocalFrame.turns(xyz, panel.undo.turns),
          "base",
        );
        framePorts[hem] = AutoMovieArchetypeLocalFrame.port(sites[hem]!.frame, "support");
        extraJoins[`${panel.name}/${hem}`] = AutoMovieArchetypePart.fixed(
          AutoMovieArchetypePart.ref("frame", hem),
          AutoMovieArchetypePart.ref(panel.name, hem),
        );
      }
      extraUses[panel.name] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
        element: {
          shape: panel.shape,
          color: colors.net,
          material: "fabric",
          weight: { type: "density", kgPerM3: AutoMovieArchetypeMeasure.ratio(mesh.weight, twine) },
        },
        ports,
        yields: {
          type: "sheet",
          along: panel.along,
          fabric: mesh.fabric,
          source: mesh.source,
          open: AutoMovieArchetypeMeasure.product([clear, clear]),
        },
      }));
      extraUses[carryName] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
        element: {
          shape: stringNet(twine, build.rows, build.columns, panel.corners),
          color: colors.net,
          material: "fabric",
          weight: { type: "drawing" },
        },
        ports: {
          base: { frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []), accepts: "base" },
        },
      }));
      extraJoins[carryName] = AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref(panel.name, "carry"),
        AutoMovieArchetypePart.ref(carryName, "base"),
      );
    }
  }

  return buildAssembly({
    parts,
    sites,
    ports: framePorts,
    extraUses,
    extraJoins,
    totalKg: massKg,
  });
}
