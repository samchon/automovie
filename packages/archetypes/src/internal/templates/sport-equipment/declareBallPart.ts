import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf, IAutoMoviePartPort } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";

type M = IAutoMovieModelDeclaration.IExpression<string>;
type Kind = "football" | "futsal" | "basketball" | "volleyball" | "handball" | "tennis" | "tableTennis" | "padel" | "squash" | "baseball" | "softball" | "golf" | "cricket" | "bowling" | "pool" | "rugby" | "americanFootball" | "fieldHockey" | "lacrosse" | "puck";
type Form = { readonly shape: "sphere" | "oval" | "disc"; readonly hollow?: boolean; readonly wall?: number; readonly hard?: boolean; readonly material?: string; readonly rests?: string; readonly restitution?: number; readonly color?: string };

const FORMS: Record<Kind, Form> = {
  football: { shape: "sphere", hollow: true, color: "#f2f2f2" },
  futsal: { shape: "sphere", hollow: true, color: "#f0e7ce" },
  basketball: { shape: "sphere", hollow: true, color: "#d2691e", rests: "rubber" },
  volleyball: { shape: "sphere", hollow: true, color: "#f5e6a8" },
  handball: { shape: "sphere", hollow: true, color: "#3a7bd5" },
  tennis: { shape: "sphere", hollow: true, color: "#d4e157", rests: "felt" },
  tableTennis: { shape: "sphere", hard: true, hollow: true, color: "#fafafa" },
  padel: { shape: "sphere", hollow: true, color: "#d4e157", rests: "felt" },
  squash: { shape: "sphere", hollow: true, wall: 0.006, color: "#202020" },
  baseball: { shape: "sphere", color: "#f5f5f0" },
  softball: { shape: "sphere", color: "#f0e68c" },
  golf: { shape: "sphere", hard: true, color: "#fafafa" },
  cricket: { shape: "sphere", color: "#9b1c1c", restitution: 0.609 },
  bowling: { shape: "sphere", hard: true, color: "#1f3a93" },
  pool: { shape: "sphere", hard: true, color: "#faf5e8" },
  rugby: { shape: "oval", hollow: true, wall: 0.004, color: "#f2efe6" },
  americanFootball: { shape: "oval", hollow: true, wall: 0.004, color: "#7a3e1d" },
  fieldHockey: { shape: "sphere", hard: true, color: "#f5f5ec", restitution: 0.653 },
  lacrosse: { shape: "sphere", color: "#fafafa" },
  puck: { shape: "disc", material: "rubber", color: "#111111" },
};

const SIZES: Record<Kind, { readonly diameter?: M; readonly circumference?: number; readonly length?: number; readonly mass: number }> = {
  football: { circumference: 0.69, mass: 0.43 },
  futsal: { circumference: 0.63, mass: 0.42 },
  basketball: { circumference: 0.76, mass: 0.6 },
  volleyball: { circumference: 0.66, mass: 0.27 },
  handball: { circumference: 0.59, mass: 0.45 },
  tennis: { diameter: 0.067, mass: 0.0577 },
  tableTennis: { diameter: 0.04, mass: 0.00272 },
  padel: { diameter: 0.0656, mass: 0.0577 },
  squash: { diameter: 0.04, mass: 0.024 },
  baseball: { circumference: 9.125 * AutoMovieArchetypeUnits.INCH, mass: 5.125 * AutoMovieArchetypeUnits.OUNCE },
  softball: { circumference: 0.305, mass: 0.1882 },
  golf: { diameter: 0.04267, mass: 0.04593 },
  cricket: { circumference: 0.2265, mass: 0.15945 },
  bowling: { diameter: 8.5475 * AutoMovieArchetypeUnits.INCH, mass: 16 * AutoMovieArchetypeUnits.POUND },
  pool: { diameter: 2.2525 * AutoMovieArchetypeUnits.INCH, mass: 5.75 * AutoMovieArchetypeUnits.OUNCE },
  rugby: { circumference: 0.6, length: 0.29, mass: 0.435 },
  americanFootball: { circumference: 21.125 * AutoMovieArchetypeUnits.INCH, length: 11.125 * AutoMovieArchetypeUnits.INCH, mass: 14.5 * AutoMovieArchetypeUnits.OUNCE },
  fieldHockey: { circumference: 0.2295, mass: 0.1595 },
  lacrosse: { circumference: 0.2, mass: 0.14529 },
  puck: { diameter: 0.076, length: 0.025, mass: 0.163 },
};

const REBOUNDS: Partial<Record<Kind, { readonly drop: number; readonly rise: number }>> = {
  basketball: { drop: 1.8, rise: 1.06 },
  tennis: { drop: 2.54, rise: 1.41 },
  football: { drop: 2, rise: 1.5 },
  tableTennis: { drop: 0.305, rise: 0.2525 },
  padel: { drop: 2.54, rise: 1.4 },
  squash: { drop: 2.54, rise: 0.7 },
};

/** Declare a ball or puck resting on the floor with its kind's form, size and rebound. */
export function declareBallPart(input: {
  readonly kind?: Kind;
  readonly diameter?: M;
  readonly circumference?: M;
  readonly length?: M;
  readonly massKg?: M;
  readonly wall?: M;
  readonly shape?: "sphere" | "oval" | "disc";
  readonly hollow?: boolean;
  readonly material?: string;
  readonly color?: string;
  readonly restitution?: number;
  readonly rolling?: number;
  readonly drawing?: IAutoMoviePartLeaf["drawing"];
} = { kind: "football" }): IAutoMoviePartAssembly {
  const kind = input.kind;
  const form: Form = kind === undefined ? { shape: input.shape ?? "sphere" } : FORMS[kind];
  const defaults = kind === undefined ? undefined : SIZES[kind];
  const diameter = input.circumference !== undefined
    ? AutoMovieArchetypeMeasure.ratio(input.circumference, Math.PI)
    : input.diameter ?? defaults?.diameter ?? AutoMovieArchetypeMeasure.ratio(defaults?.circumference ?? 0.69, Math.PI);
  const length = input.length ?? defaults?.length ?? diameter;
  const massKg = input.massKg ?? defaults?.mass ?? 0;
  const radius = AutoMovieArchetypeMeasure.product([0.5, diameter]);
  const half = AutoMovieArchetypeMeasure.product([0.5, length]);
  const middle = form.shape === "disc" ? half : radius;
  const material = input.material ?? (form.rests ?? form.material ?? "composite");
  const hollow = input.wall ?? (form.hollow === true ? (form.wall ?? true) : undefined);
  const shape: IAutoMoviePartLeaf["element"]["shape"] = form.shape === "sphere"
    ? { type: "sphere", radius }
    : form.shape === "oval"
      ? { type: "ellipsoid", radii: { x: half, y: radius, z: radius } }
      : { type: "tube", stations: [{ y: 0, outer: radius }, { y: length, outer: radius }] };
  const bottomY = form.shape === "disc" ? 0 : AutoMovieArchetypeMeasure.difference(0, middle);
  const topY = form.shape === "disc" ? length : middle;
  const up = AutoMovieArchetypeLocalFrame.turns([0, topY, 0], []);
  const down = AutoMovieArchetypeLocalFrame.turns([0, bottomY, 0], [{ axis: "x", degrees: 180 }]);
  const center = AutoMovieArchetypeLocalFrame.turns(
    [0, form.shape === "disc" ? AutoMovieArchetypeMeasure.product([0.5, length]) : 0, 0],
    [],
  );
  const grip = form.shape === "disc"
    ? AutoMovieArchetypeContact.round({ frame: center, radius, thickness: length })
    : AutoMovieArchetypeContact.grip({ frame: center, length: diameter, radius });
  const top = AutoMovieArchetypeContact.point({ frame: up });
  const edge = form.shape === "disc"
    ? AutoMovieArchetypeContact.face({
        frame: AutoMovieArchetypeLocalFrame.facing(
          [0, AutoMovieArchetypeMeasure.product([0.5, length]), radius],
          [0, 0, 1],
          [1, 0, 0],
        ),
        width: diameter,
        depth: length,
      })
    : undefined;
  const ports: Record<string, IAutoMoviePartPort> = {
    base: { frame: AutoMovieArchetypeLocalFrame.turns([0, bottomY, 0], []), accepts: "both" },
    bottom: { frame: down, accepts: "support" },
    top: { frame: up, accepts: "support" },
    grip: { frame: grip.frame, accepts: "support" },
    ...(edge === undefined ? {} : { edge: { frame: edge.frame, accepts: "support" } }),
  };
  const sites: NonNullable<IAutoMoviePartLeaf["sites"]> = {
    grip,
    top,
    ...(edge === undefined ? {} : { edge }),
  };
  const matter = AutoMovieArchetypeMatter.measured({
    material,
    color: input.color ?? form.color ?? "#f2f2f2",
    kg: massKg,
    ...(hollow === undefined ? {} : { hollow }),
  });
  const flight = input.restitution === undefined && kind !== undefined && REBOUNDS[kind] !== undefined
    ? AutoMovieArchetypeMatter.flight({
        restitution: {
          type: "rebound",
          drop: REBOUNDS[kind]!.drop,
          rise: REBOUNDS[kind]!.rise,
        },
      })
    : undefined;
  const leaf = AutoMovieArchetypePart.leaf({
    element: { ...matter, shape },
    ports,
    sites,
    ...(input.drawing === undefined ? {} : { drawing: input.drawing }),
    ...(flight === undefined ? {} : { flight }),
  });
  const restitution = input.restitution ?? (kind === undefined ? undefined : form.restitution);
  const rolling = input.rolling;
  const answer = restitution !== undefined || rolling !== undefined;
  return AutoMovieArchetypePart.assemble({
    base: "ball",
    uses: { ball: AutoMovieArchetypePart.use(leaf) },
    joins: {},
    ports: {
      base: AutoMovieArchetypePart.ref("ball", "base"),
      grip: AutoMovieArchetypePart.ref("ball", "grip"),
      top: AutoMovieArchetypePart.ref("ball", "top"),
      ...(edge === undefined ? {} : { edge: AutoMovieArchetypePart.ref("ball", "edge") }),
    },
    sites: {
      grip: AutoMovieArchetypePart.ref("ball", "grip"),
      top: AutoMovieArchetypePart.ref("ball", "top"),
      ...(edge === undefined ? {} : { edge: AutoMovieArchetypePart.ref("ball", "edge") }),
    },
    ...(answer
      ? {
          rig: {
            materials: [{
              id: material,
              ...(restitution === undefined ? {} : { restitution }),
              ...(rolling === undefined ? {} : { rolling }),
            }],
          },
        }
      : {}),
    ...(flight === undefined ? {} : { flight }),
  });
}


