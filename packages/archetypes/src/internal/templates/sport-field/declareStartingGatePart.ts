import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeCoupling } from "../../../primitives/physics/AutoMovieArchetypeCoupling";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { buildAssembly } from "./buildAssembly";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;

/** Declare a starting gate with paired front leaves and a rear door per stall. */
export function declareStartingGatePart(input: {
  readonly stalls?: number;
  readonly pitch?: Measure;
  readonly depth?: Measure;
  readonly height?: Measure;
  readonly doorHeight?: Measure;
  readonly doorFoot?: Measure;
  readonly partition?: Measure;
  readonly leafThickness?: Measure;
  readonly swing?: Measure;
  readonly massKg?: Measure;
  readonly colors?: Readonly<Partial<Record<"frame" | "door" | "partition", string>>>;
} = {}): IAutoMoviePartAssembly {
  const stalls = input.stalls ?? 14;
  const pitch = input.pitch ?? 2.5;
  const depth = input.depth ?? 2.6;
  const height = input.height ?? 2.6;
  const doorHeight = input.doorHeight ?? 1.2;
  const doorFoot = input.doorFoot ?? 0.3;
  const partition = input.partition ?? 0.08;
  const leafThickness = input.leafThickness ?? 0.03;
  const swing = input.swing ?? 105;
  const colors = {
    frame: input.colors?.frame ?? "#d8d8d8",
    door: input.colors?.door ?? "#c8102e",
    partition: input.colors?.partition ?? "#2f6b3a",
  };
  const steel = { material: "steel", color: colors.frame, weight: { type: "allocated" } } as const;
  const clear = AutoMovieArchetypeMeasure.difference(pitch, partition);
  const midDoor = AutoMovieArchetypeMeasure.sum([doorFoot, AutoMovieArchetypeMeasure.product([0.5, doorHeight])]);
  const rear = AutoMovieArchetypeMeasure.product([-1, depth]);
  const totalWidth = AutoMovieArchetypeMeasure.sum([
    AutoMovieArchetypeMeasure.product([stalls, pitch]),
    partition,
  ]);
  const parts: Record<string, {
    readonly shape: IAutoMovieModelDeclaration.IBind<import("@automovie/interface").IAutoMoviePartLeaf.Shape, string>;
    readonly at?: readonly [Measure, Measure, Measure];
    readonly frame?: IAutoMovieModelDeclaration.IBind<import("@automovie/interface").IAutoMoviePartDeclaredFrame, string>;
    readonly material?: string;
    readonly color?: string;
    readonly weight?: IAutoMovieModelDeclaration.IBind<import("@automovie/interface").IAutoMoviePartLeaf.Weight, string>;
    readonly motion?: {
      readonly type: "slide" | "hinge";
      readonly range: readonly [Measure, Measure];
      readonly control?: string;
    };
  }> = {
    frontBeam: {
      shape: { type: "box", width: totalWidth, height: partition, depth: partition },
      at: [0, AutoMovieArchetypeMeasure.difference(height, AutoMovieArchetypeMeasure.product([0.5, partition])), 0],
      ...steel,
    },
    rearBeam: {
      shape: { type: "box", width: totalWidth, height: partition, depth: partition },
      at: [0, AutoMovieArchetypeMeasure.difference(height, AutoMovieArchetypeMeasure.product([0.5, partition])), rear],
      ...steel,
    },
  };
  const sites: Record<string, IAutoMovieModelDeclaration.IBind<import("@automovie/interface").IAutoMoviePartLeaf.ISurface, string>> = {};
  for (let k = 0; k <= stalls; k += 1) {
    const x = AutoMovieArchetypeMeasure.product([
      k - stalls / 2,
      pitch,
    ]);
    parts[`partition${k}`] = {
      shape: { type: "box", width: partition, height: doorHeight, depth },
      at: [x, midDoor, AutoMovieArchetypeMeasure.product([-0.5, depth])],
      material: "steel", color: colors.partition, weight: { type: "allocated" },
    };
  }
  for (let k = 0; k < stalls; k += 1) {
    const center = AutoMovieArchetypeMeasure.product([k - stalls / 2 + 0.5, pitch]);
    sites[`stall${k}`] = AutoMovieArchetypeContact.pad({
      frame: AutoMovieArchetypeLocalFrame.turns([center, 0, AutoMovieArchetypeMeasure.product([-0.5, depth])], []),
      width: clear,
      depth,
    });
    const halfLeaf = AutoMovieArchetypeMeasure.product([0.25, clear]);
    for (const side of [-1, 1] as const) {
      const leafIndex = k * 2 + (side < 0 ? 0 : 1);
      const name = `door${leafIndex}Leaf`;
      const x = AutoMovieArchetypeMeasure.sum([center, AutoMovieArchetypeMeasure.product([side, halfLeaf])]);
      parts[name] = {
        shape: { type: "box", width: AutoMovieArchetypeMeasure.product([0.5, clear]), height: doorHeight, depth: leafThickness },
        at: [x, midDoor, 0],
        material: "steel", color: colors.door, weight: { type: "allocated" },
        motion: { type: "hinge", range: [0, swing], control: `door${leafIndex}` },
      };
      sites[`door${leafIndex}`] = AutoMovieArchetypeContact.face({
        frame: AutoMovieArchetypeLocalFrame.facing([x, midDoor, AutoMovieArchetypeMeasure.product([-0.5, leafThickness])], [0, 0, -1], [1, 0, 0]),
        width: AutoMovieArchetypeMeasure.product([0.5, clear]),
        depth: doorHeight,
      });
    }
    const rearName = `rear${k}Leaf`;
    parts[rearName] = {
      shape: { type: "box", width: clear, height: doorHeight, depth: leafThickness },
      at: [center, midDoor, rear],
      material: "steel", color: colors.door, weight: { type: "allocated" },
      motion: { type: "hinge", range: [0, swing], control: `rear${k}` },
    };
    sites[`rear${k}`] = AutoMovieArchetypeContact.face({
      frame: AutoMovieArchetypeLocalFrame.facing([
        center,
        midDoor,
        AutoMovieArchetypeMeasure.sum([rear, AutoMovieArchetypeMeasure.product([0.5, leafThickness])]),
      ], [0, 0, 1], [1, 0, 0]),
      width: clear,
      depth: doorHeight,
    });
  }
  const leafCount = stalls > 0 ? stalls * 2 - 1 : 0;
  const couplings = Array.from({ length: leafCount }, (_, index) =>
    AutoMovieArchetypeCoupling.follow({
      id: `doorFollow${index + 1}`,
      leader: "door0",
      follower: `door${index + 1}`,
    }),
  );
  return buildAssembly({
    parts,
    sites,
    totalKg: input.massKg ?? 3500,
    ...(couplings.length === 0 ? {} : { rig: { couplings } }),
  });
}
