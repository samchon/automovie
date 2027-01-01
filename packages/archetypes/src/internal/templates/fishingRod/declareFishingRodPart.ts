import { FISHING_ROD_MODELS } from "./FISHING_ROD_MODELS";
import { FISHING_ROD_REFERENCE } from "./FISHING_ROD_REFERENCE";
import { FISHING_ROD_COLORS } from "./FISHING_ROD_COLORS";
import { FISHING_ROD_UNITS } from "./FISHING_ROD_UNITS";
import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import type { AutoMovieArchetypeFishingRod } from "../../../templates/props/tool/AutoMovieArchetypeFishingRod";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** A fishing rod standing on its butt with a hinged bending blank and axial tip. */
export function declareFishingRodPart(
  params: AutoMovieArchetypeFishingRod.IPartParams = {},
): IAutoMoviePartAssembly {
  const models: typeof AutoMovieArchetypeFishingRod.MODELS = FISHING_ROD_MODELS;
  const reference: typeof AutoMovieArchetypeFishingRod.REFERENCE = FISHING_ROD_REFERENCE;
  const colorsInput: typeof AutoMovieArchetypeFishingRod.COLORS = FISHING_ROD_COLORS;
  const units: typeof AutoMovieArchetypeFishingRod.UNITS = FISHING_ROD_UNITS;
  const colors = { ...colorsInput, ...params.colors };
  const model = params.model ?? "NJX702MLFS";
  const row = models[model];
  const keys = ["length", "shaftDiameter", "gripLength", "blankDiameter"];
  const same =
    keys.every((key) => (params as Readonly<Record<string, unknown>>)[key] === undefined) &&
    params.bend === undefined &&
    params.handle === undefined;
  const kg = params.kg ?? (same ? row.mass : undefined);
  const length: M = params.length ?? row.length!;
  const shaftDiameter: M = params.shaftDiameter ?? reference.shaftDiameter;
  const gripLength: M = params.gripLength ?? 0.12;
  const blankDiameter: M = params.blankDiameter ?? 0.006;
  const bend: M = params.bend ?? 30;
  const allocated = kg !== undefined;
  const matter = (material: string, color: string, density: number) => ({
    material,
    color,
    weight: allocated ? { type: "allocated" as const } : { type: "density" as const, kgPerM3: density },
  });
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const suppliedHandle = params.handle !== undefined;
  const rootSites: Record<string, AutoMovieArchetypeContact.Site> = {
    ...(suppliedHandle
      ? {}
      : {
          grip: AutoMovieArchetypeContact.grip({
            frame: AutoMovieArchetypeLocalFrame.facing(
              [0, AutoMovieArchetypeMeasure.product([0.5, gripLength]), 0],
              [0, 0, -1],
              [0, 1, 0],
            ),
            length: gripLength,
            radius: AutoMovieArchetypeMeasure.product([0.5, shaftDiameter]),
          }),
        }),
    tip: AutoMovieArchetypeContact.tip({
      frame: AutoMovieArchetypeLocalFrame.turns([0, length, 0], []),
    }),
  };
  const ports: Record<string, IAutoMoviePartPort> = {
    base: { frame: identity, accepts: "both" },
    handleMount: { frame: identity, accepts: "support" },
    blankMount: {
      frame: AutoMovieArchetypeLocalFrame.turns([0, gripLength, 0], [{ axis: "z", degrees: -90 }]),
      accepts: "support",
    },
  };
  const root = AutoMovieArchetypePart.frame(ports, rootSites);
  const handleLeaf = AutoMovieArchetypeTurned.solid({
    matter: matter("cork", colors.handle, 240),
    stations: [
      { y: 0, radius: AutoMovieArchetypeMeasure.product([0.5, shaftDiameter]) },
      { y: gripLength, radius: AutoMovieArchetypeMeasure.product([0.5, shaftDiameter]) },
    ],
  });
  const blankLeaf = AutoMovieArchetypeTurned.solid({
    matter: matter("composite", colors.blank, 1500),
    stations: [
      { y: 0, radius: AutoMovieArchetypeMeasure.product([0.5, blankDiameter]) },
      {
        y: AutoMovieArchetypeMeasure.difference(length, gripLength),
        radius: AutoMovieArchetypeMeasure.product([0.25, blankDiameter]),
      },
    ],
  });
  const blankOriented = AutoMovieArchetypePart.leaf({
    ...blankLeaf,
    ports: {
      ...blankLeaf.ports,
      base: AutoMovieArchetypeLocalFrame.port(
        AutoMovieArchetypeLocalFrame.turns([0, 0, 0], [{ axis: "z", degrees: -90 }]),
        "both",
      ),
    },
  });
  const useOf = (part: IAutoMoviePart | IAutoMoviePartUse): IAutoMoviePartUse => {
    const demand = { mount: "base", sites: { grip: { surface: "point" as const } } };
    if (!("part" in part)) return AutoMovieArchetypePart.use(part, { slot: { demand } });
    const { part: inner, ...rest } = part;
    return AutoMovieArchetypePart.use(inner, { ...rest, slot: AutoMovieArchetypePart.slot(rest.slot, demand) });
  };
  const fixed: Partial<Record<"length" | "shaftDiameter" | "gripLength" | "blankDiameter" | "bend", number>> = {};
  if (typeof length === "number") fixed.length = length;
  if (typeof shaftDiameter === "number") fixed.shaftDiameter = shaftDiameter;
  if (typeof gripLength === "number") fixed.gripLength = gripLength;
  if (typeof blankDiameter === "number") fixed.blankDiameter = blankDiameter;
  if (typeof bend === "number") fixed.bend = bend;
  return AutoMovieArchetypePart.assemble({
    base: "root",
    uses: {
      root: AutoMovieArchetypePart.use(root),
      handle: params.handle === undefined ? AutoMovieArchetypePart.use(handleLeaf) : useOf(params.handle),
      blank: AutoMovieArchetypePart.use(blankOriented),
    },
    joins: {
      handle: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("root", "handleMount"),
        AutoMovieArchetypePart.ref("handle", "base"),
      ),
      bend: AutoMovieArchetypePart.hinge(
        AutoMovieArchetypePart.ref("root", "blankMount"),
        AutoMovieArchetypePart.ref("blank", "base"),
        [AutoMovieArchetypeMeasure.product([-1, bend]), bend],
      ),
    },
    controls: { bend: { joint: "bend" } },
    ports: { base: AutoMovieArchetypePart.ref("root", "base") },
    sites: {
      grip: suppliedHandle
        ? AutoMovieArchetypePart.ref("handle", "grip")
        : AutoMovieArchetypePart.ref("root", "grip"),
      tip: AutoMovieArchetypePart.ref("root", "tip"),
    },
    ...(kg === undefined ? {} : { totalKg: kg }),
    draw: AutoMovieArchetypeDraw.draw<AutoMovieArchetypeFishingRod.Dimension | "bend">({
      family: "fishingRod",
      units: { ...units, bend: "degrees" },
      fixed,
      choices: {
        model: {
          value: model,
          options: Object.fromEntries(Object.keys(models).map((name) => [name, {}])),
        },
      },
      limits: {
        length: AutoMovieArchetypeDraw.limitPositive<never>("m", "Rod length must be positive."),
        shaftDiameter: AutoMovieArchetypeDraw.limitPositive<never>("m", "Shaft diameter must be positive."),
        bend: AutoMovieArchetypeDraw.limitAngle<never>(0, 180, "Bend angle must lie between 0 and 180 degrees."),
      },
    }),
  });
}
