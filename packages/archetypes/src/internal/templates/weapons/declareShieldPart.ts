import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { buildAssembly } from "./buildAssembly";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Part = Parameters<typeof buildAssembly>[0]["parts"][string];

const SHIELD_FORMS = {
  buckler: { edge: "plain" as const, material: "steel", diameter: 0.44, boardThickness: 0.001, mass: 1.6 },
  round: { edge: "bound" as const, material: "wood", diameter: 0.82, boardThickness: 0.008, mass: 4.2 },
  strapped: { edge: "plain" as const, material: "foam", diameter: 0.82, boardThickness: 0.035, mass: 0.45 },
} as const;

const SHIELD_MODELS: Readonly<Record<string, Readonly<Record<string, { readonly diameter: number; readonly mass: number }>>>> = {
  buckler: {
    a315: { diameter: 0.4445, mass: 1.56 },
    a316: { diameter: 0.527, mass: 1.73 },
  },
};

const SHIELD_BINDING = 0.004;

/** Declare a buckler, round shield or strapped shield with its face, edge and holds. */
export function declareShieldPart(input: {
  readonly kind?: "buckler" | "round" | "strapped";
  readonly edge?: "bound" | "plain";
  readonly model?: string;
  readonly diameter?: Measure;
  readonly thickness?: Measure;
  readonly kg?: Measure;
  readonly material?: string;
  readonly colors?: Readonly<Partial<Record<"board" | "boss" | "grip" | "binding" | "straps", string>>>;
} = {}): IAutoMoviePartAssembly {
  const kind = input.kind ?? "round";
  const form = SHIELD_FORMS[kind];
  const models = SHIELD_MODELS[kind];
  const preset = input.model !== undefined && models !== undefined && Object.hasOwn(models, input.model)
    ? models[input.model]
    : undefined;
  const diameter = input.diameter ?? preset?.diameter ?? form.diameter;
  const thickness = input.thickness ?? form.boardThickness;
  const radius = AutoMovieArchetypeMeasure.product([0.5, diameter]);
  const halfThick = AutoMovieArchetypeMeasure.product([0.5, thickness]);
  const colors = {
    board: input.colors?.board ?? (kind === "buckler" ? "#8a8d91" : "#a9825a"),
    boss: input.colors?.boss ?? "#6c7076",
    grip: input.colors?.grip ?? "#4a3324",
    binding: input.colors?.binding ?? "#5b4230",
    straps: input.colors?.straps ?? "#645579",
  };
  const material = input.material ?? form.material;
  const edge = input.edge ?? form.edge;
  const parts: Record<string, Part> = {
    board: {
      shape: { type: "tube", stations: [{ y: 0, outer: radius }, { y: thickness, outer: radius }] },
      frame: AutoMovieArchetypeLocalFrame.turns([0, 0, AutoMovieArchetypeMeasure.product([-0.5, thickness])], [{ axis: "x", degrees: 90 }]),
      material, color: colors.board, weight: { type: "allocated" },
    },
    boss: {
      shape: { type: "tube", stations: [{ y: 0, outer: 0.07 }, { y: 0.02, outer: 0.07 }] },
      frame: AutoMovieArchetypeLocalFrame.turns([0, 0, halfThick], [{ axis: "x", degrees: 90 }]),
      material: "steel", color: colors.boss, weight: { type: "allocated" },
    },
    handle: {
      shape: { type: "box", width: 0.028, height: 0.028, depth: 0.06 },
      at: [0, 0, AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.product([-1, halfThick]), 0.03)],
      material: "wood", color: colors.grip, weight: { type: "allocated" },
    },
  };
  const sites: Record<string, IAutoMovieModelDeclaration.IBind<import("@automovie/interface").IAutoMoviePartLeaf.ISurface, string>> = {
    face: AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.facing([0, 0, halfThick], [0, 0, 1], [0, 1, 0]),
    }),
    edge: AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.facing([0, radius, 0], [0, 1, 0], [1, 0, 0]),
    }),
    grip: AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing([0, 0, AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.product([-1, halfThick]), 0.03)], [0, 0, -1], [1, 0, 0]),
      length: 0.06,
      radius: 0.014,
    }),
    boss: AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.facing([0, 0, halfThick], [0, 0, 1], [0, 1, 0]),
    }),
    "rim-positive-x": AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.facing([radius, 0, 0], [1, 0, 0], [0, 1, 0]),
    }),
    "rim-negative-x": AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.facing([AutoMovieArchetypeMeasure.product([-1, radius]), 0, 0], [-1, 0, 0], [0, 1, 0]),
    }),
    slung: AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.facing([0, radius, 0], [0, 1, 0], [0, 0, 1]),
    }),
  };
  if (edge === "bound") {
    parts.binding = {
      shape: { type: "torus", radius, tube: AutoMovieArchetypeMeasure.greatest([halfThick, SHIELD_BINDING]) },
      frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], [{ axis: "x", degrees: 90 }]),
      material: "leather", color: colors.binding, weight: { type: "allocated" },
    };
  }
  if (kind === "strapped") {
    parts.forearm = {
      shape: { type: "box", width: 0.06, height: 0.14, depth: 0.03 },
      at: [0, 0, AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.product([-1, halfThick]), 0.03)],
      material: "fabric", color: colors.straps, weight: { type: "allocated" },
    };
    sites.forearm = AutoMovieArchetypeContact.point({
      frame: AutoMovieArchetypeLocalFrame.facing([0, 0, AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.product([-1, halfThick]), 0.03)], [0, 0, -1], [0, 1, 0]),
    });
  }
  return buildAssembly({
    parts,
    sites,
    totalKg: input.kg ?? preset?.mass ?? form.mass,
  });
}
