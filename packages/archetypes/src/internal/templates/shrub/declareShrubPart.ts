import { SHRUB_FORM } from "./SHRUB_FORM";
import { SHRUB_COLORS } from "./SHRUB_COLORS";
import { SHRUB_UNITS } from "./SHRUB_UNITS";
import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
  IAutoMoviePartPort,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import type { AutoMovieArchetypeShrub } from "../../../templates/nature/AutoMovieArchetypeShrub";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** A rounded shrub whose domed crown sits above hinged main stems. */
export function declareShrubPart(
  params: AutoMovieArchetypeShrub.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: { readonly mass: number } = { mass: 1 };
  const defaultForm: typeof AutoMovieArchetypeShrub.FORM = SHRUB_FORM;
  const defaultColors: typeof AutoMovieArchetypeShrub.COLORS = SHRUB_COLORS;
  const units: typeof AutoMovieArchetypeShrub.UNITS = SHRUB_UNITS;
  const form = { ...defaultForm, ...params.form };
  const colors = { ...defaultColors, ...params.colors };
  const height: M = params.height ?? 1.5;
  const width: M = params.width ?? 1.2;
  const massKg: M = params.massKg ?? reference.mass;
  const material = params.material ?? "wood";
  const radius = AutoMovieArchetypeMeasure.product([0.5, width]);
  const crownBase = AutoMovieArchetypeMeasure.product([form.crownBase, height]);
  const crownHeight = AutoMovieArchetypeMeasure.difference(height, crownBase);
  const crownHalfY = AutoMovieArchetypeMeasure.product([0.5, crownHeight]);
  const crownMidY = AutoMovieArchetypeMeasure.sum([crownBase, crownHalfY]);
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);

  // Rounded ellipsoidal crown shell rather than a flat cylinder.
  const crownLeaf = AutoMovieArchetypePart.leaf({
    element: {
      material,
      color: colors.crown,
      weight: { type: "allocated" },
      shape: {
        type: "ellipsoid",
        radii: { x: radius, y: crownHalfY, z: radius },
      },
    },
    ports: {
      base: AutoMovieArchetypeLocalFrame.port(identity, "both"),
    },
    ...(params.drawing === undefined ? {} : { drawing: params.drawing }),
  });

  const ports: Record<string, IAutoMoviePartPort> = {
    base: { frame: identity, accepts: "both" },
    crownMount: { frame: AutoMovieArchetypeLocalFrame.turns([0, crownMidY, 0], []), accepts: "support" },
  };
  const uses: Record<string, ReturnType<typeof AutoMovieArchetypePart.use>> = {
    crown: AutoMovieArchetypePart.use(crownLeaf),
  };
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {
    crown: AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("root", "crownMount"),
      AutoMovieArchetypePart.ref("crown", "base"),
    ),
  };
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  // Compiler builds no members when the stem count violates draw.limits.stems.
  const stemCount =
    typeof form.stems === "number" && form.stems >= 1 && form.stems <= 32 && form.stems % 1 === 0
      ? form.stems
      : 0;
  const stemLeaf = AutoMovieArchetypeTurned.solid({
    matter: { material, color: colors.stem, weight: { type: "allocated" } },
    stations: [
      { y: 0, radius: AutoMovieArchetypeMeasure.product([form.stemRadius, width]) },
      { y: height, radius: AutoMovieArchetypeMeasure.product([form.stemRadius, width]) },
    ],
  });
  for (let i = 0; i < stemCount; ++i) {
    const angle = AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.ratio(360, stemCount), i]);
    const x = AutoMovieArchetypeMeasure.product([radius, AutoMovieArchetypeMeasure.cos(angle)]);
    const z = AutoMovieArchetypeMeasure.product([radius, AutoMovieArchetypeMeasure.sin(angle)]);
    const id = `stem${i}`;
    ports[`${id}Mount`] = {
      frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], [{ axis: "y", degrees: angle }]),
      accepts: "support",
    };
    ports[`${id}Heart`] = {
      frame: AutoMovieArchetypeLocalFrame.turns([x, height, z], []),
      accepts: "both",
    };
    uses[id] = AutoMovieArchetypePart.use(stemLeaf);
    joins[id] = AutoMovieArchetypePart.hinge(
      AutoMovieArchetypePart.ref("root", `${id}Mount`),
      AutoMovieArchetypePart.ref(id, "base"),
      [-90, 90],
    );
    controls[id] = { joint: id };
  }
  const root = AutoMovieArchetypePart.frame(ports);
  const fixed: Partial<Record<"height" | "width" | "mass" | "stems" | "crownBase" | "stemHeart", number>> = {
    stems: form.stems,
    crownBase: form.crownBase,
    stemHeart: form.stemHeart,
  };
  if (typeof height === "number") fixed.height = height;
  if (typeof width === "number") fixed.width = width;
  if (typeof massKg === "number") fixed.mass = massKg;

  return AutoMovieArchetypePart.assemble({
    base: "root",
    uses: { root: AutoMovieArchetypePart.use(root), ...uses },
    joins,
    controls,
    ports: {
      base: AutoMovieArchetypePart.ref("root", "base"),
      ...Object.fromEntries(
        Array.from({ length: stemCount }, (_, i) => [
          `stem${i}Heart`,
          AutoMovieArchetypePart.ref("root", `stem${i}Heart`),
        ]),
      ),
    },
    totalKg: massKg,
    draw: AutoMovieArchetypeDraw.draw({
      family: "shrub",
      units: { ...units, stems: "", crownBase: "", stemHeart: "" },
      fixed,
      limits: {
        height: AutoMovieArchetypeDraw.limitPositive("m", "Shrub height must be positive."),
        width: AutoMovieArchetypeDraw.limitPositive("m", "Shrub width must be positive."),
        mass: AutoMovieArchetypeDraw.limitPositive("kg", "Shrub mass must be positive."),
        stems: AutoMovieArchetypeDraw.limitCount(1, "Stem count must be between 1 and 32.", 32),
        crownBase: AutoMovieArchetypeDraw.limitRange("", 0, 1, "The crown begins above the ground.", {
          open: "both",
        }),
        stemHeart: AutoMovieArchetypeDraw.limitRange("", 0, 1, "The stems end inside the crown.", {
          open: "both",
        }),
      },
    }),
  });
}
