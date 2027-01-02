import { STANDING_LAMP_SIZES } from "./STANDING_LAMP_SIZES";
import { STANDING_LAMP_COLORS } from "./STANDING_LAMP_COLORS";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelLimit,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeBar } from "../../../primitives/shapes/AutoMovieArchetypeBar";
import { AutoMovieArchetypeSketch } from "../../../primitives/shapes/AutoMovieArchetypeSketch";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import type { AutoMovieArchetypeStandingLamp } from "../../../templates/props/AutoMovieArchetypeStandingLamp";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type SizeKey =
  | "overall"
  | "stem"
  | "base"
  | "height"
  | "shade"
  | "wall"
  | "plate"
  | "post"
  | "shadeMass"
  | "mass";

const DEFAULT_SPOKE_DIAMETER: number = 0.003;
const DEFAULT_SPOKE_COUNT: number = 3;
const STEM_BORE_SHARE: number = 0.87;
const FOOT_KG_PER_M3: number = 1500;

const LAMP_SIZES: readonly SizeKey[] = [
  "overall",
  "stem",
  "base",
  "height",
  "shade",
  "wall",
  "plate",
  "post",
  "shadeMass",
  "mass",
];

const LAMP_UNITS = {
  overall: "m",
  stem: "m",
  base: "m",
  height: "m",
  shade: "m",
  wall: "m",
  plate: "m",
  post: "m",
  spoke: "m",
  shadeMass: "kg",
  mass: "kg",
} as const;

const TURNED_BASE_PROFILE = [
  [0, 1],
  [0.3, 0.92],
  [0.75, 0.35],
  [1, 0.2],
] as const;

/** A standing table or floor lamp with revolved base, bored stem, radial spokes and shade. */
export function declareStandingLampPart(
  params: AutoMovieArchetypeStandingLamp.IPartParams = {},
): IAutoMoviePartAssembly {
  const sizes: typeof AutoMovieArchetypeStandingLamp.SIZES = STANDING_LAMP_SIZES;
  const colors: typeof AutoMovieArchetypeStandingLamp.COLORS = STANDING_LAMP_COLORS;
  const kind: AutoMovieArchetypeStandingLamp.Kind = params.kind ?? "tableLamp";
  const own = sizes[kind];
  const isSpecimen: boolean = params.form !== undefined || params.size === "specimen";
  const overall: Measure = params.overall ?? own.overall;
  const stemHeight: Measure = params.stem ?? own.stem;
  const baseDiameter: Measure = params.base ?? own.base;
  const height: Measure = params.height ?? own.height;
  const shadeDiameter: Measure = params.shade ?? own.shade;
  const wall: Measure = params.wall ?? own.wall;
  const plate: Measure = params.plate ?? own.plate;
  const postDiameter: Measure = params.post ?? own.post;
  const spokeDiameter: Measure = params.spoke ?? DEFAULT_SPOKE_DIAMETER;
  const spokeCount: number = params.spokes ?? DEFAULT_SPOKE_COUNT;
  const authored: boolean =
    params.overall !== undefined ||
    params.stem !== undefined ||
    params.base !== undefined ||
    params.height !== undefined ||
    params.shade !== undefined ||
    params.wall !== undefined ||
    params.plate !== undefined ||
    params.post !== undefined ||
    params.spoke !== undefined ||
    params.spokes !== undefined ||
    params.shadeMass !== undefined;
  const explicitKg: Measure | undefined = params.kg ?? params.mass;
  const allocated: boolean = explicitKg !== undefined || (!isSpecimen && !authored);
  const totalKg: Measure | undefined = explicitKg ?? (isSpecimen || authored ? undefined : own.mass);
  const sameShade: boolean =
    params.shade === undefined && params.height === undefined && params.wall === undefined;
  const shadeKg: Measure | undefined =
    params.shadeMass ?? (!isSpecimen && sameShade ? own.shadeMass : undefined);
  const palette = { ...colors, ...params.colors };

  const baseRadius: Measure = AutoMovieArchetypeMeasure.product([0.5, baseDiameter]);
  const postRadius: Measure = AutoMovieArchetypeMeasure.product([0.5, postDiameter]);
  const shadeRadius: Measure = AutoMovieArchetypeMeasure.product([0.5, shadeDiameter]);
  const shadeInside: Measure = AutoMovieArchetypeMeasure.difference(shadeRadius, wall);
  const spokeRadius: Measure = AutoMovieArchetypeMeasure.product([0.5, spokeDiameter]);
  const hem: Measure = AutoMovieArchetypeMeasure.difference(overall, height);
  const stemLength: Measure = AutoMovieArchetypeMeasure.difference(stemHeight, plate);
  const gripCenter: Measure = AutoMovieArchetypeMeasure.product([
    0.5,
    AutoMovieArchetypeMeasure.difference(hem, plate),
  ]);
  const spokeY: Measure = AutoMovieArchetypeMeasure.difference(stemHeight, spokeRadius);

  const metalMatter = allocated
    ? { ...AutoMovieArchetypeMatter.shared("steel"), color: palette.metal }
    : { ...AutoMovieArchetypeMatter.weighed("steel"), color: palette.metal };
  const baseMatter = allocated
    ? { ...AutoMovieArchetypeMatter.shared("steel"), color: palette.metal }
    : {
        material: "steel",
        color: palette.metal,
        weight: { type: "density" as const, kgPerM3: FOOT_KG_PER_M3 },
      };
  const shadeMatter =
    shadeKg !== undefined
      ? AutoMovieArchetypeMatter.measured({
          material: "fabric",
          color: palette.shade,
          kg: shadeKg,
        })
      : allocated
        ? { ...AutoMovieArchetypeMatter.shared("fabric"), color: palette.shade }
        : { ...AutoMovieArchetypeMatter.weighed("fabric"), color: palette.shade };

  const base: IAutoMoviePartLeaf = AutoMovieArchetypeTurned.solid({
    matter: baseMatter,
    stations: [
      { y: 0, radius: baseRadius },
      { y: plate, radius: baseRadius },
    ],
    drawing: AutoMovieArchetypeSketch.revolve([
      { x: 0, y: 0 },
      ...TURNED_BASE_PROFILE.map(([yShare, left]) => ({
        x: AutoMovieArchetypeMeasure.sum([
          postRadius,
          AutoMovieArchetypeMeasure.product([
            left,
            AutoMovieArchetypeMeasure.difference(baseRadius, postRadius),
          ]),
        ]),
        y: AutoMovieArchetypeMeasure.product([yShare, plate]),
      })),
      { x: 0, y: plate },
    ]),
  });

  const stem: IAutoMoviePartLeaf = {
    ...AutoMovieArchetypeTurned.solid({
      matter: metalMatter,
      stations: [
        { y: 0, radius: postRadius, bore: AutoMovieArchetypeMeasure.product([STEM_BORE_SHARE, postRadius]) },
        { y: stemLength, radius: postRadius, bore: AutoMovieArchetypeMeasure.product([STEM_BORE_SHARE, postRadius]) },
      ],
    }),
    sites: {
      grip: {
        frame: { type: "facing", xyz: [0, gripCenter, 0], out: [-1, 0, 0], along: [0, 1, 0] },
        surface: {
          type: "span",
          length: AutoMovieArchetypeMeasure.difference(hem, plate),
          radius: postRadius,
        },
        material: "steel",
      },
      light: {
        frame: { type: "facing", xyz: [0, stemLength, 0], out: [0, 1, 0], along: [1, 0, 0] },
        surface: { type: "point" },
        material: "steel",
      },
    },
  };

  const shade: IAutoMoviePartLeaf = AutoMovieArchetypeTurned.solid({
    matter: shadeMatter,
    stations: [
      { y: 0, radius: shadeRadius, bore: shadeInside },
      { y: height, radius: shadeRadius, bore: shadeInside },
    ],
  });

  const spoke: IAutoMoviePartLeaf = AutoMovieArchetypeBar.between({
    matter: metalMatter,
    from: [0, spokeY, 0],
    to: [shadeInside, spokeY, 0],
    radius: spokeRadius,
  });

  const rig = AutoMovieArchetypePart.frame({
    floor: {
      accepts: "support",
      frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] },
    },
    stemMount: {
      accepts: "support",
      frame: { type: "facing", xyz: [0, plate, 0], out: [0, 1, 0], along: [1, 0, 0] },
    },
    shadeMount: {
      accepts: "support",
      frame: { type: "facing", xyz: [0, hem, 0], out: [0, 1, 0], along: [1, 0, 0] },
    },
  });

  const fixed: Partial<Record<keyof typeof LAMP_UNITS, number>> = {};
  const putFixed = (key: keyof typeof LAMP_UNITS, value: Measure | undefined): void => {
    if (typeof value === "number") fixed[key] = value;
  };
  putFixed("overall", isSpecimen ? params.overall : overall);
  putFixed("stem", isSpecimen ? params.stem : stemHeight);
  putFixed("base", isSpecimen ? params.base : baseDiameter);
  putFixed("height", isSpecimen ? params.height : height);
  putFixed("shade", isSpecimen ? params.shade : shadeDiameter);
  putFixed("wall", isSpecimen ? params.wall : wall);
  putFixed("plate", isSpecimen ? params.plate : plate);
  putFixed("post", isSpecimen ? params.post : postDiameter);
  putFixed("spoke", spokeDiameter);
  putFixed("shadeMass", isSpecimen ? params.shadeMass : shadeKg);
  putFixed("mass", isSpecimen ? explicitKg : totalKg);
  const limits: Partial<Record<keyof typeof LAMP_UNITS, IAutoMovieModelLimit<keyof typeof LAMP_UNITS>>> = {
    spoke: AutoMovieArchetypeDraw.limitRange("m", 0, "post", "The shade's wires are thinner than the stem.", {
      open: "minimum",
      required: true,
    }),
  };
  if (isSpecimen) {
    for (const size of LAMP_SIZES) {
      limits[size] = AutoMovieArchetypeDraw.limitRange<keyof typeof LAMP_UNITS>(
        LAMP_UNITS[size],
        0,
        null,
        `The lamp has a ${size}.`,
        { open: "minimum", required: true },
      );
    }
  }

  return AutoMovieArchetypePart.assemble({
    base: "rig",
    ...(totalKg === undefined ? {} : { totalKg }),
    uses: {
      rig: AutoMovieArchetypePart.use(rig),
      base: AutoMovieArchetypePart.use(base),
      stem: AutoMovieArchetypePart.use(stem),
      shade: AutoMovieArchetypePart.use(shade),
      spokes: AutoMovieArchetypePart.use(spoke, {
        course: { shape: { type: "circle" }, count: spokeCount, least: 1 },
      }),
    },
    joins: {
      base: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("rig", "floor"),
        AutoMovieArchetypePart.ref("base", "base"),
      ),
      stem: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("rig", "stemMount"),
        AutoMovieArchetypePart.ref("stem", "base"),
      ),
      shade: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("rig", "shadeMount"),
        AutoMovieArchetypePart.ref("shade", "base"),
      ),
    },
    ports: { base: AutoMovieArchetypePart.ref("rig", "floor") },
    sites: {
      grip: AutoMovieArchetypePart.ref("stem", "grip"),
      light: AutoMovieArchetypePart.ref("stem", "light"),
    },
    draw: AutoMovieArchetypeDraw.draw<keyof typeof LAMP_UNITS>({
      family: "light",
      units: LAMP_UNITS,
      fixed,
      limits,
      ...(params.form === undefined
        ? {}
        : {
            choices: {
              form: {
                value: params.form.name,
                options: { [params.form.name]: {} },
              },
            },
          }),
      constraints: [
        AutoMovieArchetypeDraw.constraint({
          terms: { overall: 1, stem: -1 },
          minimum: 0,
          reason: "The stem ends below the shade's upper rim.",
        }),
        AutoMovieArchetypeDraw.constraint({
          terms: { stem: 1, overall: -1, height: 1 },
          minimum: 0,
          reason: "The stem reaches into the shade, which its spokes carry.",
        }),
        AutoMovieArchetypeDraw.constraint({
          terms: { overall: 1, height: -1, plate: -1 },
          minimum: 0,
          reason: "The shade hangs above the base plate.",
        }),
        AutoMovieArchetypeDraw.constraint({
          terms: { shade: 1, wall: -2, post: -1 },
          minimum: 0,
          reason: "The stem stands inside the hollow shade.",
        }),
        AutoMovieArchetypeDraw.constraint({
          terms: { base: 1, post: -1 },
          minimum: 0,
          reason: "The stem stands on the base plate.",
        }),
        AutoMovieArchetypeDraw.constraint({
          terms: { mass: 1, shadeMass: -1 },
          minimum: 0,
          reason: "The shade is a part of the lamp's mass.",
        }),
      ],
    }),
  });
}
