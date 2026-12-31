import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { buildAssembly } from "./buildAssembly";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;

/** Declare a goal frame with optional rear pocket facing +Z. */
export function declareFieldGoalPart(input: {
  readonly kind?: "footballGoal" | "fieldHockeyGoal" | "iceHockeyGoal" | "lacrosseGoal" | "handballGoal";
  readonly width?: Measure;
  readonly height?: Measure;
  readonly bar?: Measure;
  readonly massKg?: Measure;
  readonly section?: "round" | "square";
  readonly colors?: Readonly<Partial<Record<"frame" | "stay" | "net", string>>>;
  readonly pocket?: Readonly<{ base?: Measure; crest?: Measure; twine?: Measure; stay?: Measure }> | null;
  readonly hemEdges?: boolean;
} = {}): IAutoMoviePartAssembly {
  const kind = input.kind ?? "footballGoal";
  const defaults = {
    footballGoal: { width: 7.32, height: 2.44, mass: 100 },
    fieldHockeyGoal: { width: 3.66, height: 2.14, mass: 50 },
    iceHockeyGoal: { width: 1.83, height: 1.22, mass: 30 },
    lacrosseGoal: { width: 1.83, height: 1.83, mass: 20 },
    handballGoal: { width: 3, height: 2, mass: 30 },
  }[kind]!;
  const width = input.width ?? defaults.width;
  const height = input.height ?? defaults.height;
  const bar = input.bar ?? 0.05;
  const halfBar = AutoMovieArchetypeMeasure.product([0.5, bar]);
  const postX = AutoMovieArchetypeMeasure.product([
    0.5,
    AutoMovieArchetypeMeasure.sum([width, bar]),
  ]);
  const crownY = AutoMovieArchetypeMeasure.sum([height, bar]);
  const halfH = AutoMovieArchetypeMeasure.product([0.5, height]);
  const color = input.colors?.frame ?? "#f2f2f2";
  const round: boolean = (input.section ?? "round") === "round";
  const parts: Record<string, {
    readonly shape: IAutoMovieModelDeclaration.IBind<import("@automovie/interface").IAutoMoviePartLeaf.Shape, string>;
    readonly at?: readonly [Measure, Measure, Measure];
    readonly frame?: IAutoMovieModelDeclaration.IBind<import("@automovie/interface").IAutoMoviePartDeclaredFrame, string>;
    readonly material?: string;
    readonly color?: string;
    readonly weight?: IAutoMovieModelDeclaration.IBind<import("@automovie/interface").IAutoMoviePartLeaf.Weight, string>;
  }> = {};
  for (const [name, sign] of [["leftPost", 1], ["rightPost", -1]] as const) {
    const x = AutoMovieArchetypeMeasure.product([sign, postX]);
    parts[name] = round ? {
      shape: { type: "tube", stations: [{ y: 0, outer: halfBar }, { y: crownY, outer: halfBar }] },
      at: [x, 0, 0], material: "steel", color, weight: { type: "allocated" },
    } : {
      shape: { type: "box", width: bar, height, depth: bar },
      at: [x, halfH, 0], material: "steel", color, weight: { type: "allocated" },
    };
  }
  parts.crossbar = round ? {
    shape: {
      type: "tube",
      stations: [{ y: 0, outer: halfBar }, { y: AutoMovieArchetypeMeasure.product([2, postX]), outer: halfBar }],
    },
    frame: AutoMovieArchetypeLocalFrame.turns(
      [AutoMovieArchetypeMeasure.difference(0, postX), crownY, 0],
      [{ axis: "z", degrees: -90 }],
    ),
    material: "steel", color, weight: { type: "allocated" },
  } : {
    shape: {
      type: "box",
      width: AutoMovieArchetypeMeasure.product([2, postX]),
      height: bar,
      depth: bar,
    },
    at: [0, crownY, 0], material: "steel", color, weight: { type: "allocated" },
  };
  const sites: Record<string, IAutoMovieModelDeclaration.IBind<import("@automovie/interface").IAutoMoviePartLeaf.ISurface, string>> = {
    crossbar: AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.turns([0, crownY, 0], []),
      length: AutoMovieArchetypeMeasure.product([2, postX]),
      radius: halfBar,
    }),
    leftPost: AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing([postX, halfH, 0], [0, 0, 1], [0, 1, 0]),
      length: height,
      radius: halfBar,
    }),
    rightPost: AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing([AutoMovieArchetypeMeasure.difference(0, postX), halfH, 0], [0, 0, 1], [0, 1, 0]),
      length: height,
      radius: halfBar,
    }),
    mouth: AutoMovieArchetypeContact.opening({
      frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, 1], [1, 0, 0]),
      width,
      height,
    }),
  };
  if (input.pocket !== null && input.hemEdges === true) {
    sites.hemCrossbar = AutoMovieArchetypeContact.face({
      frame: AutoMovieArchetypeLocalFrame.facing([0, height, 0], [0, 0, 1], [1, 0, 0]),
      width,
      depth: 0.04,
    });
  }
  return buildAssembly({
    parts,
    sites,
    totalKg: input.massKg ?? defaults.mass,
    rig: {
      symmetries: [AutoMovieArchetypeLocalFrame.mirrorSides({
        id: "goalPosts",
        across: "x",
        pairs: [["leftPost", "rightPost"]],
      })],
    },
  });
}
