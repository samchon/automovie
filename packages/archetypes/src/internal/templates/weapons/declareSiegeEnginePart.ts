import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { buildAssembly } from "./buildAssembly";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Part = Parameters<typeof buildAssembly>[0]["parts"][string];

/** Declare a trebuchet or mangonel with frame, arm, counterweight/crew pull, sling line, winch and release pin. */
export function declareSiegeEnginePart(input: {
  readonly kind?: "trebuchet" | "mangonel";
  readonly pull?: "box" | "crew";
  readonly sling?: "folded" | "hung";
  readonly armLength?: Measure;
  readonly axleHeight?: Measure;
  readonly frameWidth?: Measure;
  readonly counterweight?: Measure;
  readonly slingLength?: Measure;
  readonly pinLength?: Measure;
  readonly pinTravel?: Measure;
  readonly totalKg?: Measure;
  readonly kg?: Measure;
  readonly colors?: Readonly<Partial<Record<"wood" | "iron" | "cord", string>>>;
  readonly [key: string]: unknown;
} = {}): IAutoMoviePartAssembly {
  const kind = input.kind ?? "trebuchet";
  const pull = input.pull ?? "box";
  const slingMode = input.sling ?? "hung";
  const armLength = input.armLength ?? (kind === "trebuchet" ? 5.85 : 3.9);
  const axleHeight = input.axleHeight ?? (kind === "trebuchet" ? 3.15 : 3.6576);
  const frameWidth = input.frameWidth ?? (kind === "trebuchet" ? 2 : 3.6576);
  const slingLength = input.slingLength ?? AutoMovieArchetypeMeasure.product([0.65, armLength]);
  const colors = {
    wood: input.colors?.wood ?? "#6b5a3e",
    iron: input.colors?.iron ?? "#5a5a5a",
    cord: input.colors?.cord ?? "#645139",
  };
  const halfWidth = AutoMovieArchetypeMeasure.product([0.5, frameWidth]);
  const pouchY = slingMode === "folded"
    ? AutoMovieArchetypeMeasure.sum([axleHeight, 0.25])
    : AutoMovieArchetypeMeasure.sum([axleHeight, 0.5]);
  const pouchZ = AutoMovieArchetypeMeasure.product([slingMode === "folded" ? 0.35 : 0.55, armLength]);
  const parts: Record<string, Part> = {
    uprightA: {
      shape: { type: "box", width: 0.2, height: axleHeight, depth: 0.2 },
      at: [halfWidth, AutoMovieArchetypeMeasure.product([0.5, axleHeight]), 0],
      material: "wood", color: colors.wood, weight: { type: "allocated" },
    },
    uprightB: {
      shape: { type: "box", width: 0.2, height: axleHeight, depth: 0.2 },
      at: [AutoMovieArchetypeMeasure.product([-1, halfWidth]), AutoMovieArchetypeMeasure.product([0.5, axleHeight]), 0],
      material: "wood", color: colors.wood, weight: { type: "allocated" },
    },
    base: {
      shape: { type: "box", width: AutoMovieArchetypeMeasure.sum([frameWidth, 1]), height: 0.2, depth: 2 },
      at: [0, 0.1, 0],
      material: "wood", color: colors.wood, weight: { type: "allocated" },
    },
    arm: {
      shape: { type: "box", width: 0.22, height: 0.22, depth: armLength },
      at: [0, axleHeight, AutoMovieArchetypeMeasure.product([-0.2, armLength])],
      material: "wood", color: colors.wood, weight: { type: "allocated" },
      motion: { type: "hinge", range: [-20, 60], control: "arm" },
      ports: {
        slingTip: {
          frame: AutoMovieArchetypeLocalFrame.turns([0, 0, AutoMovieArchetypeMeasure.product([0.5, armLength])], []),
          accepts: "support",
        },
      },
    },
    ...(pull === "crew"
      ? {
          pullRopes: {
            shape: { type: "tube", stations: [{ y: 0, outer: 0.02 }, { y: AutoMovieArchetypeMeasure.product([0.6, axleHeight]), outer: 0.02 }] },
            at: [0, AutoMovieArchetypeMeasure.difference(axleHeight, AutoMovieArchetypeMeasure.product([0.6, axleHeight])), AutoMovieArchetypeMeasure.product([-0.55, armLength])],
            material: "cord", color: colors.cord, weight: { type: "allocated" },
          },
        }
      : {
          counterweight: {
            shape: { type: "box", width: AutoMovieArchetypeMeasure.product([0.5, frameWidth]), height: 0.8, depth: 0.8 },
            at: [0, AutoMovieArchetypeMeasure.difference(axleHeight, 0.4), AutoMovieArchetypeMeasure.product([-0.55, armLength])],
            material: "wood", color: colors.wood,
            weight: input.counterweight === undefined
              ? { type: "allocated" }
              : { type: "measured", kg: input.counterweight },
          },
        }),
    pouch: {
      shape: { type: "box", width: 0.3, height: 0.35, depth: 0.3 },
      at: [0, pouchY, pouchZ],
      material: "cord", color: colors.cord, weight: { type: "allocated" },
      motion: { type: "hinge", range: [-90, 90], control: "sling" },
      ports: {
        slingMount: {
          frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []),
          accepts: "base",
        },
      },
    },
    winchDrum: {
      shape: { type: "tube", stations: [{ y: 0, outer: 0.16 }, { y: 0.4, outer: 0.16 }] },
      frame: AutoMovieArchetypeLocalFrame.turns([halfWidth, 1, 0], [{ axis: "z", degrees: 90 }]),
      material: "wood", color: colors.wood, weight: { type: "allocated" },
      motion: { type: "hinge", range: "endless", control: "winch" },
    },
    releasePin: {
      shape: { type: "tube", stations: [{ y: 0, outer: 0.04 }, { y: input.pinLength ?? 0.3, outer: 0.04 }] },
      frame: AutoMovieArchetypeLocalFrame.turns([0, 0.1, AutoMovieArchetypeMeasure.product([0.5, armLength])], [{ axis: "x", degrees: 90 }]),
      material: "iron", color: colors.iron, weight: { type: "allocated" },
      motion: { type: "slide", range: [0, input.pinTravel ?? 0.3], control: "pin" },
    },
  };
  const sites: Record<string, IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>> = {
    frame: AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []),
    }),
    pin: AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.turns([0, 0.1, AutoMovieArchetypeMeasure.product([0.5, armLength])], []),
    }),
    pouch: AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.turns([0, pouchY, pouchZ], []),
    }),
    winch: AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.turns([halfWidth, 1, 0], []),
    }),
  };
  const lines: NonNullable<IAutoMoviePartAssembly["lines"]> = {
    sling: {
      radius: 0.015,
      length: slingLength,
      from: { at: AutoMovieArchetypePart.ref("arm", "slingTip") },
      to: { at: AutoMovieArchetypePart.ref("pouch", "slingMount") },
      color: colors.cord,
    },
  };
  return buildAssembly({
    parts,
    sites,
    lines,
    totalKg: input.totalKg ?? input.kg ?? (kind === "trebuchet" ? 6000 : 450),
  });
}
