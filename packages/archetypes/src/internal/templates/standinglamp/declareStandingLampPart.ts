import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeBar } from "../../../primitives/shapes/AutoMovieArchetypeBar";
import { AutoMovieArchetypeSketch } from "../../../primitives/shapes/AutoMovieArchetypeSketch";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import type { AutoMovieArchetypeStandingLamp } from "../../../templates/props/AutoMovieArchetypeStandingLamp";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;

const DEFAULT_SPOKE_DIAMETER: number = 0.003;
const DEFAULT_SPOKE_COUNT: number = 3;
const STEM_BORE_SHARE: number = 0.87;
const FOOT_KG_PER_M3: number = 1500;

const TURNED_BASE_PROFILE = [
  [0, 1],
  [0.3, 0.92],
  [0.75, 0.35],
  [1, 0.2],
] as const;

/** A standing table or floor lamp with revolved base, bored stem, radial spokes and shade. */
export function declareStandingLampPart(
  params: AutoMovieArchetypeStandingLamp.IPartParams,
  sizes: typeof AutoMovieArchetypeStandingLamp.SIZES,
  colors: typeof AutoMovieArchetypeStandingLamp.COLORS,
): IAutoMoviePartAssembly {
  const kind: AutoMovieArchetypeStandingLamp.Kind = params.kind ?? "tableLamp";
  const own = sizes[kind];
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
  const allocated: boolean = params.kg !== undefined || !authored;
  const totalKg: Measure | undefined = params.kg ?? (authored ? undefined : own.mass);
  const sameShade: boolean =
    params.shade === undefined && params.height === undefined && params.wall === undefined;
  const shadeKg: Measure | undefined =
    params.shadeMass ?? (sameShade ? own.shadeMass : undefined);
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
  });
}
