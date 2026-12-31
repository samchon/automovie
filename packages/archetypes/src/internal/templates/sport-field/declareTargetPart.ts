import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { buildAssembly } from "./buildAssembly";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;

/** Declare a dartboard or archery butt on an optional stand facing +Z. */
export function declareTargetPart(input: {
  readonly kind?: "dartboard" | "archery";
  readonly face?: Measure;
  readonly width?: Measure;
  readonly height?: Measure;
  readonly depth?: Measure;
  readonly layer?: Measure;
  readonly middle?: Measure;
  readonly massKg?: Measure;
  readonly colors?: Readonly<Partial<Record<"body" | "surround" | "numbers" | "dark" | "light" | "red" | "green" | "white" | "black" | "blue" | "gold" | "stand", string>>>;
} = {}): IAutoMoviePartAssembly {
  const kind = input.kind ?? "dartboard";
  const ref = kind === "archery"
    ? { face: 1.22, width: 1.3, height: 1.45, depth: 0.3, layer: 0.001, middle: 1.3, mass: 20 }
    : { face: 0.34, width: 0.451, height: 0.451, depth: 0.0131, layer: 0.025, middle: 1.73, mass: 4.99 };
  const face = input.face ?? ref.face;
  const width = input.width ?? ref.width;
  const height = input.height ?? ref.height;
  const depth = input.depth ?? ref.depth;
  const layer = input.layer ?? ref.layer;
  const middle = input.middle ?? ref.middle;
  const colors = {
    body: input.colors?.body ?? "#8d7a5a",
    face: input.colors?.[kind === "archery" ? "gold" : "red"] ?? (kind === "archery" ? "#f2c230" : "#c4302b"),
    stand: input.colors?.stand ?? "#9b7a4c",
  };
  const radius = AutoMovieArchetypeMeasure.product([0.5, face]);
  const upperY = AutoMovieArchetypeMeasure.sum([middle, AutoMovieArchetypeMeasure.product([0.5, height])]);
  const parts: Record<string, {
    readonly shape: IAutoMovieModelDeclaration.IBind<import("@automovie/interface").IAutoMoviePartLeaf.Shape, string>;
    readonly at?: readonly [Measure, Measure, Measure];
    readonly frame?: IAutoMovieModelDeclaration.IBind<import("@automovie/interface").IAutoMoviePartDeclaredFrame, string>;
    readonly material?: string;
    readonly color?: string;
    readonly weight?: IAutoMovieModelDeclaration.IBind<import("@automovie/interface").IAutoMoviePartLeaf.Weight, string>;
  }> = {
    body: {
      shape: {
        type: "box",
        width,
        height,
        depth,
      },
      at: [0, middle, AutoMovieArchetypeMeasure.product([0.5, depth])],
      material: kind === "archery" ? "foam" : "composite",
      color: colors.body,
      weight: { type: "allocated" },
    },
    ring1: {
      shape: kind === "archery"
        ? { type: "box", width: face, height: face, depth: layer }
        : { type: "tube", stations: [{ y: 0, outer: radius }, { y: layer, outer: radius }] },
      at: kind === "archery"
        ? [0, middle, AutoMovieArchetypeMeasure.sum([depth, AutoMovieArchetypeMeasure.product([0.5, layer])])]
        : [0, middle, depth],
      ...(kind === "archery" ? {} : { frame: AutoMovieArchetypeLocalFrame.facing([0, middle, depth], [0, 0, 1], [1, 0, 0]) }),
      material: kind === "archery" ? "paper" : "composite",
      color: colors.face,
      weight: { type: "allocated" },
    },
  };
  if (kind === "archery") {
    const halfApart = AutoMovieArchetypeMeasure.product([0.35, width]);
    for (const [name, sign] of [["legLeft", 1], ["legRight", -1]] as const) {
      parts[name] = {
        shape: {
          type: "tube",
          stations: [
            { y: 0, outer: AutoMovieArchetypeMeasure.product([0.025, width]) },
            { y: upperY, outer: AutoMovieArchetypeMeasure.product([0.025, width]) },
          ],
        },
        at: [AutoMovieArchetypeMeasure.product([sign, halfApart]), 0, AutoMovieArchetypeMeasure.product([-0.04, width])],
        material: "wood", color: colors.stand, weight: { type: "allocated" },
      };
    }
    parts.ledge = {
      shape: { type: "box", width, height: 0.04, depth },
      at: [0, AutoMovieArchetypeMeasure.difference(0, AutoMovieArchetypeMeasure.product([0.02, height])), AutoMovieArchetypeMeasure.product([0.5, depth])],
      material: "wood", color: colors.stand, weight: { type: "allocated" },
    };
  }
  const faceZ = AutoMovieArchetypeMeasure.sum([depth, layer]);
  return buildAssembly({
    parts,
    sites: {
      face: kind === "archery"
        ? AutoMovieArchetypeContact.face({
            frame: AutoMovieArchetypeLocalFrame.facing([0, middle, faceZ], [0, 0, 1], [1, 0, 0]),
            width: face,
            depth: face,
          })
        : AutoMovieArchetypeContact.round({
            frame: AutoMovieArchetypeLocalFrame.facing([0, middle, faceZ], [0, 0, 1], [1, 0, 0]),
            radius,
          }),
    },
    ports: {
      face: { frame: AutoMovieArchetypeLocalFrame.facing([0, middle, faceZ], [0, 0, 1], [1, 0, 0]), accepts: "support" },
    },
    totalKg: input.massKg ?? ref.mass,
  });
}
