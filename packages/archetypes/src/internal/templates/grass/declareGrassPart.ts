import { GRASS_FORM } from "./GRASS_FORM";
import { GRASS_COLORS } from "./GRASS_COLORS";
import { GRASS_UNITS } from "./GRASS_UNITS";
import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
  IAutoMoviePartPort,
} from "@automovie/interface";

import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import type { AutoMovieArchetypeGrass } from "../../../templates/nature/AutoMovieArchetypeGrass";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** A bunchgrass clump with hinged flat leaf blades and hinged flowering culms carrying racemes. */
export function declareGrassPart(
  params: AutoMovieArchetypeGrass.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: { readonly mass: number } = { mass: 0.02 };
  const defaultForm: typeof AutoMovieArchetypeGrass.FORM = GRASS_FORM;
  const defaultColors: typeof AutoMovieArchetypeGrass.COLORS = GRASS_COLORS;
  const units: typeof AutoMovieArchetypeGrass.UNITS = GRASS_UNITS;
  const form = { ...defaultForm, ...params.form };
  const colors = { ...defaultColors, ...params.colors };
  const height: M = params.height ?? 0.8;
  const width: M = params.width ?? 0.45;
  const blade: M = params.blade ?? 0.25;
  const bladeWidth: M = params.bladeWidth ?? 0.01;
  const massKg: M = params.massKg ?? reference.mass;
  const material = params.material ?? "wood";
  const crownHalf = AutoMovieArchetypeMeasure.product([
    0.5,
    AutoMovieArchetypeMeasure.product([form.crown, width]),
  ]);
  // Compiler builds no members when counts violate draw.limits.
  const bladeCount = form.blades;
  const culmCount = form.culms;
  const validBlades =
    typeof bladeCount === "number" && bladeCount >= 1 && bladeCount <= 64 && bladeCount % 1 === 0
      ? bladeCount
      : 0;
  const validCulms =
    typeof culmCount === "number" && culmCount >= 1 && culmCount <= 64 && culmCount % 1 === 0
      ? culmCount
      : 0;
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const ports: Record<string, IAutoMoviePartPort> = {
    base: { frame: identity, accepts: "both" },
  };
  const uses: Record<string, ReturnType<typeof AutoMovieArchetypePart.use>> = {};
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};

  // Flat leaf blades hinged at the crown.
  const bladeLeaf = AutoMovieArchetypeBlock.part({
    width: bladeWidth,
    height: blade,
    depth: form.bladeThickness,
    by: "bottom",
    matter: { material, color: colors.blade, weight: { type: "allocated" } },
  });
  for (let i = 0; i < validBlades; ++i) {
    const angle = AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.ratio(360, validBlades), i]);
    const x = AutoMovieArchetypeMeasure.product([crownHalf, AutoMovieArchetypeMeasure.cos(angle)]);
    const z = AutoMovieArchetypeMeasure.product([crownHalf, AutoMovieArchetypeMeasure.sin(angle)]);
    const id = `blade${i}`;
    ports[`${id}Mount`] = {
      frame: AutoMovieArchetypeLocalFrame.turns([x, 0, z], [
        { axis: "y", degrees: angle },
        { axis: "x", degrees: form.bladeLean },
      ]),
      accepts: "support",
    };
    uses[id] = AutoMovieArchetypePart.use(bladeLeaf);
    joins[id] = AutoMovieArchetypePart.hinge(
      AutoMovieArchetypePart.ref("root", `${id}Mount`),
      AutoMovieArchetypePart.ref(id, "base"),
      [-90, 90],
    );
    controls[id] = { joint: id };
  }

  // Flowering culms hinged at the crown, each topped by a raceme.
  const racemeLength: M = AutoMovieArchetypeMeasure.product([form.raceme, height]);
  const culmStemHeight: M = AutoMovieArchetypeMeasure.difference(height, racemeLength);
  const racemeLeaf = AutoMovieArchetypeTurned.solid({
    matter: { material: "fabric", color: colors.raceme, weight: { type: "allocated" } },
    stations: [
      { y: 0, radius: form.racemeRadius },
      { y: racemeLength, radius: AutoMovieArchetypeMeasure.product([0.4, form.racemeRadius]) },
    ],
  });
  for (let i = 0; i < validCulms; ++i) {
    const angle = AutoMovieArchetypeMeasure.sum([
      form.culmBearing,
      AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.ratio(360, validCulms), i]),
    ]);
    const x = AutoMovieArchetypeMeasure.product([crownHalf, AutoMovieArchetypeMeasure.cos(angle)]);
    const z = AutoMovieArchetypeMeasure.product([crownHalf, AutoMovieArchetypeMeasure.sin(angle)]);
    const id = `culm${i}`;
    const culm = AutoMovieArchetypeTurned.solid({
      matter: { material, color: colors.culm, weight: { type: "allocated" } },
      stations: [
        { y: 0, radius: form.culmRadius },
        { y: culmStemHeight, radius: form.culmRadius },
      ],
      ...(i === 0 && params.drawing !== undefined ? { drawing: params.drawing } : {}),
    });
    ports[`${id}Mount`] = {
      frame: AutoMovieArchetypeLocalFrame.turns([x, 0, z], [{ axis: "y", degrees: angle }]),
      accepts: "support",
    };
    ports[`${id}Tip`] = {
      frame: AutoMovieArchetypeLocalFrame.turns([x, height, z], []),
      accepts: "both",
    };
    uses[id] = AutoMovieArchetypePart.use(culm);
    joins[id] = AutoMovieArchetypePart.hinge(
      AutoMovieArchetypePart.ref("root", `${id}Mount`),
      AutoMovieArchetypePart.ref(id, "base"),
      [-90, 90],
    );
    uses[`raceme${i}`] = AutoMovieArchetypePart.use(racemeLeaf);
    joins[`raceme${i}`] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref(id, "top"),
      AutoMovieArchetypePart.ref(`raceme${i}`, "base"),
    );
    controls[id] = { joint: id };
  }

  const root = AutoMovieArchetypePart.frame(ports);
  const fixed: Partial<Record<"height" | "width" | "blade" | "bladeWidth" | "mass" | "blades" | "culms" | "raceme", number>> = {
    blades: bladeCount,
    culms: culmCount,
    raceme: form.raceme,
  };
  if (typeof height === "number") fixed.height = height;
  if (typeof width === "number") fixed.width = width;
  if (typeof blade === "number") fixed.blade = blade;
  if (typeof bladeWidth === "number") fixed.bladeWidth = bladeWidth;
  if (typeof massKg === "number") fixed.mass = massKg;

  return AutoMovieArchetypePart.assemble({
    base: "root",
    uses: { root: AutoMovieArchetypePart.use(root), ...uses },
    joins,
    controls,
    ports: {
      base: AutoMovieArchetypePart.ref("root", "base"),
      ...Object.fromEntries(
        Array.from({ length: validCulms }, (_, i) => [
          `culm${i}Tip`,
          AutoMovieArchetypePart.ref("root", `culm${i}Tip`),
        ]),
      ),
    },
    totalKg: massKg,
    draw: AutoMovieArchetypeDraw.draw({
      family: "grass",
      units: { ...units, blades: "", culms: "", raceme: "" },
      fixed,
      limits: {
        height: AutoMovieArchetypeDraw.limitPositive("m", "Grass height must be positive."),
        width: AutoMovieArchetypeDraw.limitPositive("m", "Grass width must be positive."),
        blade: AutoMovieArchetypeDraw.limitPositive("m", "Blade length must be positive."),
        bladeWidth: AutoMovieArchetypeDraw.limitPositive("m", "Blade width must be positive."),
        mass: AutoMovieArchetypeDraw.limitPositive("kg", "Grass mass must be positive."),
        blades: AutoMovieArchetypeDraw.limitCount(1, "Blade count must be between 1 and 64.", 64),
        culms: AutoMovieArchetypeDraw.limitCount(1, "Culm count must be between 1 and 64.", 64),
        raceme: AutoMovieArchetypeDraw.limitRange("", 0, 1, "The raceme fits along its culm.", {
          open: "both",
        }),
      },
    }),
  });
}
