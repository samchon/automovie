import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf, IAutoMoviePartPort } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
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

const BALL_UNITS = {
  diameter: "m", circumference: "m", length: "m", wall: "m", rebound: "m", mass: "kg",
} as const;
type BallDim = keyof typeof BALL_UNITS;

const REASONS: Readonly<Record<BallDim, string>> = {
  diameter: "The ball has a diameter.",
  circumference: "The ball has a circumference.",
  length: "The ball has a length.",
  mass: "The ball has a mass.",
  wall: "A hollow ball has a wall.",
  rebound: "A dropped ball comes back up.",
};

const EST = (reads: string) => ({ type: "estimate" as const, reason: reads });
const WEB = (title: string, address: `http://${string}` | `https://${string}`, reads: string) => ({ type: "web" as const, title, address, reads });
const USBC_SRC = WEB("USBC Equipment Specifications and Certifications Manual", "https://bowl.com/equipment-specifications", "bowling ball specifications");
const RANDA_SRC = "R&A Rules of Equipment, Part 4, 4.2 and 4.3 (https://www.randa.org/roe/the-rules-of-equipment/part-4-conformance-of-balls)";

const BALL_BANDS: Readonly<Partial<Record<Kind, Readonly<Partial<Record<BallDim, ReturnType<typeof AutoMovieArchetypeDraw.band> | ReturnType<typeof AutoMovieArchetypeDraw.value>>>>>>> = {
  football: {
    circumference: AutoMovieArchetypeDraw.band("m", 0.68, 0.7, WEB("IFAB Laws of the Game, Law 2", "https://www.theifab.com/laws/latest/the-ball/", "circumference 68 to 70 cm")),
    mass: AutoMovieArchetypeDraw.band("kg", 0.41, 0.45, WEB("IFAB Laws of the Game, Law 2", "https://www.theifab.com/laws/latest/the-ball/", "410 to 450 g at the start of the match")),
  },
  futsal: {
    circumference: AutoMovieArchetypeDraw.band("m", 0.62, 0.64, EST("FIFA Futsal circumference 62 to 64 cm")),
    mass: AutoMovieArchetypeDraw.band("kg", 0.4, 0.44, EST("FIFA Futsal mass 400 to 440 g")),
  },
  basketball: {
    circumference: AutoMovieArchetypeDraw.band("m", 0.75, 0.77, WEB("FIBA Official Basketball Rules 2026, Basketball Equipment", "https://assets.fiba.basketball/image/upload/documents-corporate-fiba-official-rules-2026-equipment-v1-0.pdf", "circumference 750 to 770 mm")),
    mass: AutoMovieArchetypeDraw.band("kg", 0.58, 0.62, WEB("FIBA Official Basketball Rules 2026, Basketball Equipment", "https://assets.fiba.basketball/image/upload/documents-corporate-fiba-official-rules-2026-equipment-v1-0.pdf", "580 to 620 g")),
  },
  volleyball: {
    circumference: AutoMovieArchetypeDraw.band("m", 0.65, 0.67, EST("FIVB circumference 65 to 67 cm")),
    mass: AutoMovieArchetypeDraw.band("kg", 0.26, 0.28, EST("FIVB mass 260 to 280 g")),
  },
  handball: {
    circumference: AutoMovieArchetypeDraw.band("m", 0.58, 0.6, EST("IHF circumference 58 to 60 cm")),
    mass: AutoMovieArchetypeDraw.band("kg", 0.425, 0.475, EST("IHF mass 425 to 475 g")),
  },
  tennis: {
    diameter: AutoMovieArchetypeDraw.band("m", 0.0654, 0.0686, EST("ITF size 6.54 to 6.86 cm")),
    mass: AutoMovieArchetypeDraw.band("kg", 0.056, 0.0594, EST("ITF mass 56.0 to 59.4 g")),
  },
  tableTennis: {
    diameter: AutoMovieArchetypeDraw.value("m", 0.04, EST("ITTF 40 mm")),
    mass: AutoMovieArchetypeDraw.band("kg", 0.00267, 0.00277, EST("ITTF mass")),
  },
  padel: {
    diameter: AutoMovieArchetypeDraw.band("m", 0.0635, 0.0677, EST("FIP diameter")),
    mass: AutoMovieArchetypeDraw.band("kg", 0.056, 0.0594, EST("FIP mass")),
  },
  squash: {
    diameter: AutoMovieArchetypeDraw.band("m", 0.0395, 0.0405, EST("WSF diameter")),
    mass: AutoMovieArchetypeDraw.band("kg", 0.023, 0.025, EST("WSF mass")),
  },
  baseball: {
    circumference: AutoMovieArchetypeDraw.band("m", 9 * AutoMovieArchetypeUnits.INCH, 9.25 * AutoMovieArchetypeUnits.INCH, EST("OBR 9 to 9 1/4 in")),
    mass: AutoMovieArchetypeDraw.band("kg", 5 * AutoMovieArchetypeUnits.OUNCE, 5.25 * AutoMovieArchetypeUnits.OUNCE, EST("OBR 5 to 5 1/4 oz")),
  },
  softball: {
    circumference: AutoMovieArchetypeDraw.band("m", 0.302, 0.308, EST("WBSC circumference")),
    mass: AutoMovieArchetypeDraw.band("kg", 0.178, 0.1984, EST("WBSC mass")),
  },
  cricket: {
    circumference: AutoMovieArchetypeDraw.band("m", 0.224, 0.229, EST("MCC circumference")),
    mass: AutoMovieArchetypeDraw.band("kg", 0.1559, 0.163, EST("MCC mass")),
  },
  bowling: {
    diameter: AutoMovieArchetypeDraw.band("m", 8.5 * AutoMovieArchetypeUnits.INCH, 8.595 * AutoMovieArchetypeUnits.INCH, { ...USBC_SRC, reads: "8.500 to 8.595 in in diameter" }),
  },
  pool: {
    diameter: AutoMovieArchetypeDraw.band("m", 2.25 * AutoMovieArchetypeUnits.INCH, 2.255 * AutoMovieArchetypeUnits.INCH, EST("WPA diameter")),
    mass: AutoMovieArchetypeDraw.band("kg", 5.5 * AutoMovieArchetypeUnits.OUNCE, 6 * AutoMovieArchetypeUnits.OUNCE, EST("WPA mass")),
  },
  rugby: {
    circumference: AutoMovieArchetypeDraw.band("m", 0.58, 0.62, EST("World Rugby circumference")),
    length: AutoMovieArchetypeDraw.band("m", 0.28, 0.3, EST("World Rugby length")),
    mass: AutoMovieArchetypeDraw.band("kg", 0.41, 0.46, EST("World Rugby mass")),
  },
  americanFootball: {
    circumference: AutoMovieArchetypeDraw.band("m", 21 * AutoMovieArchetypeUnits.INCH, 21.25 * AutoMovieArchetypeUnits.INCH, EST("NFL circumference")),
    length: AutoMovieArchetypeDraw.band("m", 11 * AutoMovieArchetypeUnits.INCH, 11.25 * AutoMovieArchetypeUnits.INCH, EST("NFL length")),
    mass: AutoMovieArchetypeDraw.band("kg", 14 * AutoMovieArchetypeUnits.OUNCE, 15 * AutoMovieArchetypeUnits.OUNCE, EST("NFL mass")),
  },
  fieldHockey: {
    circumference: AutoMovieArchetypeDraw.band("m", 0.224, 0.235, EST("FIH circumference")),
    mass: AutoMovieArchetypeDraw.band("kg", 0.156, 0.163, EST("FIH mass")),
  },
  lacrosse: {
    circumference: AutoMovieArchetypeDraw.band("m", 0.197, 0.203, EST("World Lacrosse circumference")),
    mass: AutoMovieArchetypeDraw.band("kg", 0.14175, 0.14883, EST("World Lacrosse mass")),
  },
  puck: {
    diameter: AutoMovieArchetypeDraw.value("m", 0.076, EST("IIHF 7.6 cm diameter")),
    length: AutoMovieArchetypeDraw.value("m", 0.025, EST("IIHF 2.5 cm thick")),
    mass: AutoMovieArchetypeDraw.band("kg", 0.156, 0.17, EST("IIHF 156 to 170 g")),
  },
};

const BALL_RULES: Readonly<Partial<Record<Kind, Readonly<Partial<Record<BallDim, ReturnType<typeof AutoMovieArchetypeDraw.limitRange<BallDim>>>>>>>> = {
  golf: {
    diameter: AutoMovieArchetypeDraw.limitRange<BallDim>("m", 0.04267, null, `${RANDA_SRC}: not less than 1.680 in (42.67 mm) across`, { required: true }),
    mass: AutoMovieArchetypeDraw.limitRange<BallDim>("kg", 0, 0.04593, `${RANDA_SRC}: at most 1.620 oz (45.93 g)`, { open: "minimum", required: true }),
  },
  bowling: {
    mass: AutoMovieArchetypeDraw.limitRange<BallDim>("kg", 0, 16 * AutoMovieArchetypeUnits.POUND, { ...USBC_SRC, reads: "not exceeding 16.00 lb, with no minimum" }, { open: "minimum", required: true }),
  },
};

/** Declare a ball or puck resting on the floor with its kind's form, size and rebound. */
export function declareBallPart(input: {
  readonly kind?: Kind;
  readonly sizes?: "published" | "specimen";
  readonly form?: Form;
  readonly diameter?: M;
  readonly circumference?: M;
  readonly length?: M;
  readonly massKg?: M;
  readonly rebound?: M;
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
  const sport = input.sizes === "specimen" ? undefined : kind;
  const form: Form = input.form ?? (kind === undefined ? { shape: input.shape ?? "sphere", hollow: input.hollow } : FORMS[kind]);
  const defaults = kind === undefined ? undefined : SIZES[kind];
  const disc: boolean = form.shape === "disc";
  const rebound = kind === undefined || input.restitution !== undefined ? undefined : REBOUNDS[kind];
  const hasDiameter = input.diameter !== undefined;
  const hasCircumference = input.circumference !== undefined;
  const fromCircumference = hasCircumference ||
    (!hasDiameter && sport !== undefined && defaults?.circumference !== undefined);
  const diameter = hasCircumference
    ? AutoMovieArchetypeMeasure.ratio(input.circumference!, Math.PI)
    : input.diameter ?? defaults?.diameter ?? AutoMovieArchetypeMeasure.ratio(defaults?.circumference ?? 0.69, Math.PI);
  const length = input.length ?? defaults?.length ?? diameter;
  const massKg = input.massKg ?? defaults?.mass ?? 0;

  const fixed: Partial<Record<BallDim, number>> = {};
  const addNum = (key: BallDim, value: M | undefined): void => {
    if (typeof value === "number") fixed[key] = value;
  };
  if (hasDiameter) {
    addNum("diameter", input.diameter);
  } else if (hasCircumference) {
    addNum("circumference", input.circumference);
  } else if (sport !== undefined && defaults !== undefined) {
    addNum("diameter", defaults.diameter);
    addNum("circumference", defaults.circumference);
  }
  addNum("length", input.length ?? (sport !== undefined ? defaults?.length : undefined));
  addNum("mass", input.massKg ?? (sport !== undefined ? defaults?.mass : undefined));
  addNum("wall", input.wall ?? form.wall);
  addNum("rebound", input.rebound ?? (sport !== undefined ? rebound?.rise : undefined));

  const own = new Set<BallDim>(["diameter", "mass"]);
  if (!disc) own.add("circumference");
  if (form.shape !== "sphere") own.add("length");
  if (form.hollow === true) own.add("wall");
  if (rebound !== undefined) own.add("rebound");

  const sportBands = sport === undefined ? {} : (BALL_BANDS[sport] ?? {});
  const sportRules = sport === undefined ? {} : (BALL_RULES[sport] ?? {});
  const bands: Partial<Record<BallDim, ReturnType<typeof AutoMovieArchetypeDraw.band> | ReturnType<typeof AutoMovieArchetypeDraw.value>>> = { ...sportBands };
  const limits: Partial<Record<BallDim, ReturnType<typeof AutoMovieArchetypeDraw.limitPositive<BallDim>> | ReturnType<typeof AutoMovieArchetypeDraw.limitRange<BallDim>>>> = { ...sportRules };
  for (const key of own) {
    if (key === "circumference" && !disc) continue;
    if (key === "diameter" && !disc) continue;
    if (key === "wall" && fixed.wall === undefined) continue;
    limits[key] ??= AutoMovieArchetypeDraw.limitPositive<BallDim>(BALL_UNITS[key], REASONS[key]);
  }
  if (!disc && !hasDiameter && !fromCircumference) {
    limits.diameter ??= AutoMovieArchetypeDraw.limitPositive<BallDim>("m", REASONS.diameter);
  }
  const foreignLimits: Partial<Record<BallDim, ReturnType<typeof AutoMovieArchetypeDraw.limitPositive<BallDim>>>> = {};
  for (const key of Object.keys(BALL_UNITS) as BallDim[]) {
    if (!own.has(key)) {
      foreignLimits[key] = AutoMovieArchetypeDraw.limitPositive<BallDim>(BALL_UNITS[key], "Only an option that is not chosen has this measurement.");
    }
  }
  const draw = AutoMovieArchetypeDraw.draw<BallDim>({
    family: "ball",
    units: BALL_UNITS,
    fixed,
    bands,
    limits,
    ...(!disc
      ? {
          laws: fromCircumference
            ? { diameter: AutoMovieArchetypeMeasure.ratio({ dimension: "circumference" }, Math.PI) }
            : { circumference: AutoMovieArchetypeMeasure.product([Math.PI, { dimension: "diameter" }]) },
        }
      : {}),
    choices: {
      parts: AutoMovieArchetypeDraw.choice<BallDim>({
        value: "owned",
        options: {
          owned: {},
          foreign: { limits: foreignLimits },
        },
      }),
    },
  });
  const radius = AutoMovieArchetypeMeasure.product([0.5, diameter]);
  const half = AutoMovieArchetypeMeasure.product([0.5, length]);
  const middle = form.shape === "disc" ? half : radius;
  const material = input.material ?? (form.rests ?? form.material ?? "composite");
  const hollow = input.wall ?? ((input.hollow ?? form.hollow) === true ? (form.wall ?? true) : undefined);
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
  });
  const restitution = input.restitution ?? (kind === undefined ? undefined : form.restitution);
  const rolling = input.rolling;
  const answer = restitution !== undefined || rolling !== undefined;
  return AutoMovieArchetypePart.assemble({
    base: "ball",
    ground: AutoMovieArchetypePart.ground({ stands: true }),
    draw,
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


