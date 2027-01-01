import { SHOVEL_REFERENCE } from "./SHOVEL_REFERENCE";
import { SHOVEL_COLORS } from "./SHOVEL_COLORS";
import { SHOVEL_UNITS } from "./SHOVEL_UNITS";
import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartPort,
} from "@automovie/interface";

import { AutoMovieArchetypeBar } from "../../../primitives/shapes/AutoMovieArchetypeBar";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeTaper } from "../../../primitives/shapes/AutoMovieArchetypeTaper";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import type { AutoMovieArchetypeShovel } from "../../../templates/props/tool/AutoMovieArchetypeShovel";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** A shovel on its blade edge with a dished blade loft, shaft slot and D-grip arms. */
export function declareShovelPart(
  params: AutoMovieArchetypeShovel.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeShovel.REFERENCE = SHOVEL_REFERENCE;
  const colorsInput: typeof AutoMovieArchetypeShovel.COLORS = SHOVEL_COLORS;
  const units: typeof AutoMovieArchetypeShovel.UNITS = SHOVEL_UNITS;
  const colors = { ...colorsInput, ...params.colors };
  const keys = [
    "width",
    "length",
    "crossbar",
    "shaftDiameter",
    "bladeHeight",
    "gripHeight",
    "sheet",
    "dish",
    "step",
    "forkHeight",
    "armThickness",
    "armDepth",
    "barDiameter",
  ];
  const same =
    keys.every((key) => (params as Readonly<Record<string, unknown>>)[key] === undefined) &&
    params.handle === undefined;
  const kg = params.kg ?? (same ? reference.mass : undefined);
  const width: M = params.width ?? reference.width;
  const length: M = params.length ?? reference.length;
  const crossbar: M = params.crossbar ?? reference.crossbar;
  const shaftDiameter: M = params.shaftDiameter ?? reference.shaftDiameter;
  const bladeHeight: M = params.bladeHeight ?? 0.29;
  const sheet: M = params.sheet ?? 0.002;
  const dish: M = params.dish ?? 0.025;
  const step: M = params.step ?? 0.015;
  const forkHeight: M = params.forkHeight ?? 0.09;
  const armThickness: M = params.armThickness ?? 0.018;
  const radius = AutoMovieArchetypeMeasure.product([0.5, shaftDiameter]);
  const barRadius = AutoMovieArchetypeMeasure.product([0.5, params.barDiameter ?? shaftDiameter]);
  const shaftBottom = bladeHeight;
  const barY = AutoMovieArchetypeMeasure.difference(length, barRadius);
  const forkBottom = AutoMovieArchetypeMeasure.difference(barY, forkHeight);
  const shaftLength = AutoMovieArchetypeMeasure.difference(forkBottom, shaftBottom);
  const allocated = kg !== undefined;
  const matter = (material: string, color: string, density: number) => ({
    material,
    color,
    weight: allocated ? { type: "allocated" as const } : { type: "density" as const, kgPerM3: density },
  });
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const suppliedHandle = params.handle !== undefined;

  // Dished shovel blade lofted from narrow point edge up to wider curved step shoulder.
  const blade = AutoMovieArchetypeTaper.square({
    matter: matter("steel", colors.blade, 7850),
    stations: [
      { y: 0, width: AutoMovieArchetypeMeasure.product([0.55, width]), depth: sheet, middle: [0, dish] },
      { y: AutoMovieArchetypeMeasure.product([0.5, bladeHeight]), width: AutoMovieArchetypeMeasure.product([0.95, width]), depth: AutoMovieArchetypeMeasure.product([0.5, dish]), middle: [0, AutoMovieArchetypeMeasure.product([0.5, dish])] },
      { y: bladeHeight, width, depth: dish },
    ],
  });

  const shaft = AutoMovieArchetypeTurned.solid({
    matter: matter("wood", colors.shaft, 800),
    stations: [{ y: 0, radius }, { y: shaftLength, radius }],
  });
  const halfCross = AutoMovieArchetypeMeasure.product([0.5, crossbar]);
  const bar = AutoMovieArchetypeBar.between({
    matter: matter("wood", colors.grip, 800),
    from: [AutoMovieArchetypeMeasure.product([-1, halfCross]), 0, 0],
    to: [halfCross, 0, 0],
    radius: barRadius,
  });
  const armRadius = AutoMovieArchetypeMeasure.product([0.5, armThickness]);
  const leftArm = AutoMovieArchetypeBar.between({
    matter: matter("wood", colors.grip, 800),
    from: [0, 0, 0],
    to: [halfCross, forkHeight, 0],
    radius: armRadius,
  });
  const rightArm = AutoMovieArchetypeBar.between({
    matter: matter("wood", colors.grip, 800),
    from: [0, 0, 0],
    to: [AutoMovieArchetypeMeasure.product([-1, halfCross]), forkHeight, 0],
    radius: armRadius,
  });

  const ports: Record<string, IAutoMoviePartPort> = {
    base: { frame: identity, accepts: "both" },
    bladeMount: { frame: identity, accepts: "support" },
    shaftMount: { frame: AutoMovieArchetypeLocalFrame.turns([0, shaftBottom, 0], []), accepts: "support" },
    forkMount: { frame: AutoMovieArchetypeLocalFrame.turns([0, forkBottom, 0], []), accepts: "support" },
    barMount: { frame: AutoMovieArchetypeLocalFrame.turns([0, barY, 0], []), accepts: "support" },
  };
  const face = AutoMovieArchetypeContact.rest({
    frame: AutoMovieArchetypeLocalFrame.turns([0, 0, 0], [{ axis: "x", degrees: 180 }]),
    width,
    depth: sheet,
  });
  const stepSite = AutoMovieArchetypeContact.pad({
    frame: AutoMovieArchetypeLocalFrame.turns([0, bladeHeight, AutoMovieArchetypeMeasure.product([0.5, dish])], []),
    width,
    depth: step,
  });
  const rootSites: Record<string, AutoMovieArchetypeContact.Site> = {
    face,
    step: stepSite,
    ...(suppliedHandle
      ? {}
      : {
          supportGrip: AutoMovieArchetypeContact.grip({
            frame: AutoMovieArchetypeLocalFrame.facing(
              [0, AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([shaftBottom, forkBottom])]), 0],
              [0, 0, -1],
              [0, 1, 0],
            ),
            length: shaftLength,
            radius,
          }),
          grip: AutoMovieArchetypeContact.handle({
            frame: AutoMovieArchetypeLocalFrame.turns([0, barY, 0], []),
            length: crossbar,
            radius: barRadius,
          }),
        }),
  };
  const root = AutoMovieArchetypePart.frame(ports, rootSites);
  const handleDemand = {
    mount: "base",
    sites: {
      grip: { surface: "point" as const },
      supportGrip: { surface: "point" as const },
    },
  };
  const fixed: Partial<Record<"width" | "length" | "crossbar" | "shaftDiameter" | "bladeHeight", number>> = {};
  if (typeof width === "number") fixed.width = width;
  if (typeof length === "number") fixed.length = length;
  if (typeof crossbar === "number") fixed.crossbar = crossbar;
  if (typeof shaftDiameter === "number") fixed.shaftDiameter = shaftDiameter;
  if (typeof bladeHeight === "number") fixed.bladeHeight = bladeHeight;
  return AutoMovieArchetypePart.assemble({
    base: "root",
    uses: {
      root: AutoMovieArchetypePart.use(root),
      blade: AutoMovieArchetypePart.use(blade),
      shaft: params.handle === undefined
        ? AutoMovieArchetypePart.use(shaft)
        : ("part" in params.handle
            ? AutoMovieArchetypePart.use(params.handle.part, {
                ...params.handle,
                slot: AutoMovieArchetypePart.slot(params.handle.slot, handleDemand),
              })
            : AutoMovieArchetypePart.use(params.handle, { slot: { demand: handleDemand } })),
      leftArm: AutoMovieArchetypePart.use(leftArm),
      rightArm: AutoMovieArchetypePart.use(rightArm),
      bar: AutoMovieArchetypePart.use(bar),
    },
    joins: {
      blade: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("root", "bladeMount"),
        AutoMovieArchetypePart.ref("blade", "base"),
      ),
      shaft: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("root", "shaftMount"),
        AutoMovieArchetypePart.ref("shaft", "base"),
      ),
      leftArm: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("root", "forkMount"),
        AutoMovieArchetypePart.ref("leftArm", "base"),
      ),
      rightArm: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("root", "forkMount"),
        AutoMovieArchetypePart.ref("rightArm", "base"),
      ),
      bar: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("root", "barMount"),
        AutoMovieArchetypePart.ref("bar", "base"),
      ),
    },
    ports: { base: AutoMovieArchetypePart.ref("root", "base") },
    sites: {
      face: AutoMovieArchetypePart.ref("root", "face"),
      step: AutoMovieArchetypePart.ref("root", "step"),
      supportGrip: AutoMovieArchetypePart.ref(suppliedHandle ? "shaft" : "root", "supportGrip"),
      grip: AutoMovieArchetypePart.ref(suppliedHandle ? "shaft" : "root", "grip"),
    },
    ...(kg === undefined ? {} : { totalKg: kg }),
    draw: AutoMovieArchetypeDraw.draw({
      family: "shovel",
      units,
      fixed,
      limits: {
        width: AutoMovieArchetypeDraw.limitPositive<never>("m", "Blade width must be positive."),
        length: AutoMovieArchetypeDraw.limitPositive<never>("m", "Shovel length must be positive."),
      },
    }),
  });
}
