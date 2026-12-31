import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { buildAssembly } from "./buildAssembly";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;

/** Declare a floating water polo goal at the waterline facing +Z. */
export function declareWaterPoloGoalPart(input: {
  readonly width?: Measure;
  readonly height?: Measure;
  readonly bar?: Measure;
  readonly depth?: Measure;
  readonly massKg?: Measure;
  readonly build?: Readonly<{
    rear?: number;
    float?: Readonly<Partial<Record<"width" | "height" | "out" | "sink", number>>>;
    stay?: Readonly<Partial<Record<"radius" | "foot", number>>>;
    cord?: number;
  }>;
  readonly hemEdges?: boolean;
  readonly colors?: Readonly<Partial<Record<"frame" | "net", string>>>;
} = {}): IAutoMoviePartAssembly {
  const width = input.width ?? 3;
  const height = input.height ?? 0.9;
  const bar = input.bar ?? 0.075;
  const depth = input.depth ?? 0.55;
  const rear = input.build?.rear ?? 0.66;
  const float = {
    width: input.build?.float?.width ?? 0.14,
    height: input.build?.float?.height ?? 0.13,
    out: input.build?.float?.out ?? 0.11,
    sink: input.build?.float?.sink ?? 0.03,
  };
  const stay = {
    radius: input.build?.stay?.radius ?? 0.017,
    foot: input.build?.stay?.foot ?? 0.03,
  };
  const colors = {
    frame: input.colors?.frame ?? "#fbf9ef",
    net: input.colors?.net ?? "#d9dde0",
  };
  const halfBar = AutoMovieArchetypeMeasure.product([0.5, bar]);
  const postX = AutoMovieArchetypeMeasure.sum([
    AutoMovieArchetypeMeasure.product([0.5, width]),
    halfBar,
  ]);
  const crownY = AutoMovieArchetypeMeasure.sum([height, halfBar]);
  const backZ = AutoMovieArchetypeMeasure.product([-1, depth]);
  const floatZ = AutoMovieArchetypeMeasure.product([-0.5, depth]);
  const halfH = AutoMovieArchetypeMeasure.product([0.5, height]);
  const parts: Record<string, {
    readonly shape: IAutoMovieModelDeclaration.IBind<import("@automovie/interface").IAutoMoviePartLeaf.Shape, string>;
    readonly at?: readonly [Measure, Measure, Measure];
    readonly frame?: IAutoMovieModelDeclaration.IBind<import("@automovie/interface").IAutoMoviePartDeclaredFrame, string>;
    readonly material?: string;
    readonly color?: string;
    readonly weight?: IAutoMovieModelDeclaration.IBind<import("@automovie/interface").IAutoMoviePartLeaf.Weight, string>;
  }> = {
    crossbar: {
      shape: { type: "box", width: AutoMovieArchetypeMeasure.product([2, postX]), height: bar, depth: bar },
      at: [0, crownY, AutoMovieArchetypeMeasure.product([-0.5, bar])],
      material: "composite", color: colors.frame, weight: { type: "allocated" },
    },
    rearRail: {
      shape: {
        type: "box",
        width: AutoMovieArchetypeMeasure.product([2, postX]),
        height: AutoMovieArchetypeMeasure.product([2, stay.radius]),
        depth: AutoMovieArchetypeMeasure.product([2, stay.radius]),
      },
      at: [0, rear, backZ],
      material: "steel", color: colors.frame, weight: { type: "allocated" },
    },
  };
  for (const [name, sign] of [["left", 1], ["right", -1]] as const) {
    const x = AutoMovieArchetypeMeasure.product([sign, postX]);
    parts[`post-${name}`] = {
      shape: { type: "box", width: bar, height, depth: bar },
      at: [x, halfH, AutoMovieArchetypeMeasure.product([-0.5, bar])],
      material: "composite", color: colors.frame, weight: { type: "allocated" },
    };
    parts[`float-${name}`] = {
      shape: { type: "box", width: float.width, height: float.height, depth: AutoMovieArchetypeMeasure.sum([depth, bar]) },
      at: [
        AutoMovieArchetypeMeasure.sum([x, AutoMovieArchetypeMeasure.product([sign, float.out])]),
        AutoMovieArchetypeMeasure.product([-1, float.sink]),
        floatZ,
      ],
      material: "composite", color: colors.frame, weight: { type: "allocated" },
    };
    parts[`net-${name}`] = {
      shape: { type: "box", width: 0.003, height, depth },
      at: [x, halfH, backZ],
      material: "fabric", color: colors.net, weight: { type: "allocated" },
    };
  }
  parts.netBack = {
    shape: { type: "box", width: AutoMovieArchetypeMeasure.product([2, postX]), height: rear, depth: 0.003 },
    at: [0, AutoMovieArchetypeMeasure.product([0.5, rear]), backZ],
    material: "fabric", color: colors.net, weight: { type: "allocated" },
  };
  return buildAssembly({
    parts,
    sites: {
      mouth: AutoMovieArchetypeContact.opening({
        frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, 1], [1, 0, 0]),
        width,
        height,
      }),
      ...(input.hemEdges === true ? {
        hemCrossbar: AutoMovieArchetypeContact.face({
          frame: AutoMovieArchetypeLocalFrame.facing([0, height, 0], [0, 0, 1], [1, 0, 0]),
          width,
          depth: 0.04,
        }),
      } : {}),
    },
    totalKg: input.massKg ?? 35,
  });
}
