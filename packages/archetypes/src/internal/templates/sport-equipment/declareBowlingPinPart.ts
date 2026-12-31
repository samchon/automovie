import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartPort } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeSketch } from "../../../primitives/shapes/AutoMovieArchetypeSketch";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";

type M = IAutoMovieModelDeclaration.IExpression<string>;

const UNITS = {
  height: "m", baseDiameter: "m", bellyDiameter: "m", bellyHeight: "m",
  neckDiameter: "m", neckHeight: "m", headDiameter: "m", mass: "kg",
} as const;
type Dim = keyof typeof UNITS;

const INCH = AutoMovieArchetypeUnits.INCH;

const PUBLISHED = {
  height: 15 * INCH,
  baseDiameter: 2.031 * INCH,
  bellyDiameter: 4.766 * INCH,
  bellyHeight: 4.5 * INCH,
  neckDiameter: 1.797 * INCH,
  neckHeight: 10 * INCH,
  headDiameter: 2 * 1.273 * INCH,
} as const;

const PROFILE: readonly (readonly [height: number, diameter: number][])[] = [
  [[0, 2.031], [0.75, 2.828], [2.25, 3.906], [3.375, 4.51]],
  [[4.5, 4.766], [5.875, 4.563], [7.25, 3.703], [8.625, 2.472], [9.375, 1.965]],
  [[10, 1.797], [10.875, 1.87], [11.75, 2.094], [12.625, 2.406], [13.5, 2.547]],
];

const PIECES = [
  { id: "foot", from: 0, to: 9, paint: "body" },
  { id: "lower-band", from: 8, to: 10, paint: "bands" },
  { id: "neck", from: 9, to: 11, paint: "body" },
  { id: "upper-band", from: 10, to: 12, paint: "bands" },
  { id: "head", from: 11, to: undefined, paint: "body" },
] as const;

const MASS_SOURCE = {
  type: "document" as const,
  title: "USBC Equipment Specifications and Certifications Manual",
  place: "bowling pin measurements",
  reads: "3 lb 6 oz to 3 lb 10 oz",
} as const;

/** Declare a ten-pin bowling pin as a turned wooden body with two coloured neck bands. */
export function declareBowlingPinPart(input: {
  readonly sizes?: "published" | "specimen";
  readonly height?: M;
  readonly baseDiameter?: M;
  readonly bellyDiameter?: M;
  readonly bellyHeight?: M;
  readonly neckDiameter?: M;
  readonly neckHeight?: M;
  readonly headDiameter?: M;
  readonly massKg?: M;
  readonly material?: string;
  readonly colors?: Readonly<Partial<Record<"body" | "bands", string>>>;
} = {}): IAutoMoviePartAssembly {
  const sizes = input.sizes ?? "published";
  const height = input.height ?? PUBLISHED.height;
  const baseDiameter = input.baseDiameter ?? PUBLISHED.baseDiameter;
  const bellyDiameter = input.bellyDiameter ?? PUBLISHED.bellyDiameter;
  const bellyHeight = input.bellyHeight ?? PUBLISHED.bellyHeight;
  const neckDiameter = input.neckDiameter ?? PUBLISHED.neckDiameter;
  const neckHeight = input.neckHeight ?? PUBLISHED.neckHeight;
  const headDiameter = input.headDiameter ?? PUBLISHED.headDiameter;
  const massKg = input.massKg ?? 56 * AutoMovieArchetypeUnits.OUNCE;
  const fixed: Partial<Record<Dim, number>> = {};
  const addNum = (key: Dim, value: M | undefined): void => {
    if (typeof value === "number") fixed[key] = value;
  };
  addNum("height", input.height);
  addNum("baseDiameter", input.baseDiameter);
  addNum("bellyDiameter", input.bellyDiameter);
  addNum("bellyHeight", input.bellyHeight);
  addNum("neckDiameter", input.neckDiameter);
  addNum("neckHeight", input.neckHeight);
  addNum("headDiameter", input.headDiameter);
  addNum("mass", input.massKg);
  const draw = AutoMovieArchetypeDraw.draw<Dim>({
    family: "bowlingPin",
    units: UNITS,
    fixed,
    constraints: [
      AutoMovieArchetypeDraw.constraint<Dim>({ terms: { neckHeight: 1, bellyHeight: -1 }, minimum: 0, open: "minimum", reason: "The neck lies above the belly." }),
      AutoMovieArchetypeDraw.constraint<Dim>({ terms: { height: 1, headDiameter: -0.5, neckHeight: -1 }, minimum: 0, open: "minimum", reason: "The round top begins above the neck." }),
    ],
    choices: {
      sizes: AutoMovieArchetypeDraw.choice<Dim>({
        value: sizes,
        options: {
          published: {
            figures: PUBLISHED,
            bands: {
              mass: AutoMovieArchetypeDraw.band("kg", 54 * AutoMovieArchetypeUnits.OUNCE, 58 * AutoMovieArchetypeUnits.OUNCE, MASS_SOURCE),
            },
          },
          specimen: {
            limits: {
              height: AutoMovieArchetypeDraw.limitPositive("m", "The author's pin has a height."),
              baseDiameter: AutoMovieArchetypeDraw.limitPositive("m", "The author's pin stands on a base."),
              bellyDiameter: AutoMovieArchetypeDraw.limitPositive("m", "The author's pin has a belly."),
              bellyHeight: AutoMovieArchetypeDraw.limitPositive("m", "The author's pin is widest at some height."),
              neckDiameter: AutoMovieArchetypeDraw.limitPositive("m", "The author's pin has a neck."),
              neckHeight: AutoMovieArchetypeDraw.limitPositive("m", "The author's pin is narrowest at some height."),
              headDiameter: AutoMovieArchetypeDraw.limitPositive("m", "The author's pin has a round top."),
              mass: AutoMovieArchetypeDraw.limitPositive("kg", "The author's pin has a weight."),
            },
          },
        },
      }),
    },
  });
  const colors = { body: "#f7f2e9", bands: "#b12731", ...input.colors };
  const baseRadius = AutoMovieArchetypeMeasure.product([0.5, baseDiameter]);
  const bellyRadius = AutoMovieArchetypeMeasure.product([0.5, bellyDiameter]);
  const headRadius = AutoMovieArchetypeMeasure.product([0.5, headDiameter]);
  const middle = AutoMovieArchetypeMeasure.difference(height, headRadius);
  const heights: readonly M[] = [0, bellyHeight, neckHeight, middle];
  const diameters: readonly M[] = [baseDiameter, bellyDiameter, neckDiameter, headDiameter];
  const refHeights: readonly number[] = [
    0,
    PUBLISHED.bellyHeight,
    PUBLISHED.neckHeight,
    PUBLISHED.height - 0.5 * PUBLISHED.headDiameter,
  ];
  const refDiameters: readonly number[] = [
    PUBLISHED.baseDiameter,
    PUBLISHED.bellyDiameter,
    PUBLISHED.neckDiameter,
    PUBLISHED.headDiameter,
  ];
  const between = (values: readonly M[], reference: readonly number[], from: number, inches: number): M => {
    const share = (inches * INCH - reference[from]!) / (reference[from + 1]! - reference[from]!);
    return AutoMovieArchetypeMeasure.sum([
      AutoMovieArchetypeMeasure.product([1 - share, values[from]!]),
      AutoMovieArchetypeMeasure.product([share, values[from + 1]!]),
    ]);
  };
  const stations: { readonly y: M; readonly radius: M }[] = PROFILE.flatMap((run, from) =>
    run.map(([h, d], index) => ({
      y: index === 0 ? heights[from]! : between(heights, refHeights, from, h),
      radius: AutoMovieArchetypeMeasure.product([
        0.5,
        index === 0 ? diameters[from]! : between(diameters, refDiameters, from, d),
      ]),
    })),
  );
  stations.push({ y: middle, radius: headRadius });
  const material = input.material ?? "wood";
  const footStations = stations.slice(0, PIECES[0].to);
  const footBaseRadius = footStations[0]!.radius;
  const footDrawing = AutoMovieArchetypeSketch.revolve([
    { x: 0, y: 0 },
    { x: AutoMovieArchetypeMeasure.product([0.88, footBaseRadius]), y: 0 },
    { x: footBaseRadius, y: AutoMovieArchetypeMeasure.product([0.06, footBaseRadius]) },
    ...footStations.slice(1).map(({ y, radius }) => ({ x: radius, y })),
    { x: 0, y: footStations[footStations.length - 1]!.y },
  ]);
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const grip = AutoMovieArchetypeContact.grip({
    frame: AutoMovieArchetypeLocalFrame.facing([0, bellyHeight, 0], [0, 0, -1], [0, 1, 0]),
    length: AutoMovieArchetypeMeasure.difference(stations[5]!.y, stations[3]!.y),
    radius: bellyRadius,
    holds: { turnX: { type: "open" } },
  });
  const belly = AutoMovieArchetypeContact.point({
    frame: AutoMovieArchetypeLocalFrame.facing([0, bellyHeight, 0], [0, 0, -1], [0, 1, 0]),
  });
  const rest = AutoMovieArchetypeContact.round({
    frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, -1, 0], [1, 0, 0]),
    radius: baseRadius,
  });
  const ports: Record<string, IAutoMoviePartPort> = {
    base: { frame: identity, accepts: "both" },
    crownMount: { frame: AutoMovieArchetypeLocalFrame.turns([0, middle, 0], []), accepts: "support" },
    grip: { frame: grip.frame, accepts: "support" },
    belly: { frame: belly.frame, accepts: "support" },
    rest: { frame: rest.frame, accepts: "support" },
  };
  const uses: Record<string, ReturnType<typeof AutoMovieArchetypePart.use>> = {};
  const joins: Record<string, ReturnType<typeof AutoMovieArchetypePart.fixed>> = {};
  for (const { id, from, to, paint } of PIECES) {
    ports[`${id}Mount`] = { frame: identity, accepts: "support" };
    const piece = AutoMovieArchetypeTurned.solid({
      matter: { material, color: colors[paint], weight: { type: "allocated" } },
      stations: [stations[from]!, stations[from + 1]!, ...stations.slice(from + 2, to)],
      ...(id === "foot" ? { drawing: footDrawing } : {}),
    });
    uses[id] = AutoMovieArchetypePart.use(piece);
    joins[id] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("frame", `${id}Mount`),
      AutoMovieArchetypePart.ref(id, "base"),
    );
  }
  const crown = AutoMovieArchetypePart.leaf({
    element: {
      material,
      color: colors.body,
      weight: { type: "allocated" },
      shape: {
        type: "tube",
        stations: [
          { y: 0, outer: headRadius },
          { y: headRadius, outer: headRadius, round: { radius: headRadius, segments: 3 } },
        ],
      },
    },
    ports: { base: { frame: identity, accepts: "both" } },
  });
  uses.crown = AutoMovieArchetypePart.use(crown);
  joins.crown = AutoMovieArchetypePart.fixed(
    AutoMovieArchetypePart.ref("frame", "crownMount"),
    AutoMovieArchetypePart.ref("crown", "base"),
  );
  const frame = AutoMovieArchetypePart.frame(ports, { grip, belly, rest });
  return AutoMovieArchetypePart.assemble({
    draw,
    base: "frame",
    uses: { frame: AutoMovieArchetypePart.use(frame), ...uses },
    joins,
    ports: {
      base: AutoMovieArchetypePart.ref("frame", "base"),
      grip: AutoMovieArchetypePart.ref("frame", "grip"),
      belly: AutoMovieArchetypePart.ref("frame", "belly"),
      rest: AutoMovieArchetypePart.ref("frame", "rest"),
    },
    sites: {
      grip: AutoMovieArchetypePart.ref("frame", "grip"),
      belly: AutoMovieArchetypePart.ref("frame", "belly"),
      rest: AutoMovieArchetypePart.ref("frame", "rest"),
    },
    totalKg: massKg,
  });
}

