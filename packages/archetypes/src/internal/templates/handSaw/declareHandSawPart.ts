import { HAND_SAW_REFERENCE } from "./HAND_SAW_REFERENCE";
import { HAND_SAW_COLORS } from "./HAND_SAW_COLORS";
import { HAND_SAW_UNITS } from "./HAND_SAW_UNITS";
import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeBar } from "../../../primitives/shapes/AutoMovieArchetypeBar";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypePlate } from "../../../primitives/shapes/AutoMovieArchetypePlate";
import type { AutoMovieArchetypeHandSaw } from "../../../templates/props/tool/AutoMovieArchetypeHandSaw";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** A hand saw with a toothed blade outline, a tooth ledge and a transverse handle. */
export function declareHandSawPart(
  params: AutoMovieArchetypeHandSaw.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeHandSaw.REFERENCE = HAND_SAW_REFERENCE;
  const colorsInput: typeof AutoMovieArchetypeHandSaw.COLORS = HAND_SAW_COLORS;
  const units: typeof AutoMovieArchetypeHandSaw.UNITS = HAND_SAW_UNITS;
  const colors = { ...colorsInput, ...params.colors };
  const keys = [
    "bladeWidth",
    "blade",
    "sheet",
    "toothDepth",
    "cheekDiameter",
    "cheekSpacing",
    "gripDiameter",
    "gripLength",
    "length",
  ];
  const same =
    keys.every((key) => (params as Readonly<Record<string, unknown>>)[key] === undefined) &&
    params.teeth === undefined &&
    params.handle === undefined;
  const kg = params.kg ?? (same ? reference.mass : undefined);
  const length: M = params.length ?? reference.length;
  const blade: M = params.blade ?? reference.blade;
  const bladeWidth: M = params.bladeWidth ?? reference.bladeWidth;
  const gripDiameter: M = params.gripDiameter ?? reference.gripDiameter;
  const sheet: M = params.sheet ?? 0.0015;
  const toothDepth: M = params.toothDepth ?? 0.004;
  const rawTeeth = params.teeth ?? 24;
  const teeth = typeof rawTeeth === "number" && rawTeeth >= 2 && rawTeeth % 1 === 0 ? rawTeeth : 0;
  const gripLength: M = AutoMovieArchetypeMeasure.difference(length, blade);
  const radius = AutoMovieArchetypeMeasure.product([0.5, gripDiameter]);
  const allocated = kg !== undefined;
  const matter = (material: string, color: string, density: number) => ({
    material,
    color,
    weight: allocated ? { type: "allocated" as const } : { type: "density" as const, kgPerM3: density },
  });
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const halfBladeW: M = AutoMovieArchetypeMeasure.product([0.5, bladeWidth]);
  const halfBlade: M = AutoMovieArchetypeMeasure.product([0.5, blade]);
  const bladeLeaf: IAutoMoviePartLeaf = teeth > 0
    ? (() => {
        const points: (readonly [M, M])[] = [
          [AutoMovieArchetypeMeasure.product([-1, halfBladeW]), AutoMovieArchetypeMeasure.product([-1, halfBlade])],
          [halfBladeW, AutoMovieArchetypeMeasure.product([-1, halfBlade])],
        ];
        const step = AutoMovieArchetypeMeasure.ratio(blade, teeth);
        for (let i = 0; i < teeth; ++i) {
          const yTip = AutoMovieArchetypeMeasure.sum([
            AutoMovieArchetypeMeasure.product([-1, halfBlade]),
            AutoMovieArchetypeMeasure.product([i + 0.5, step]),
          ]);
          const yRoot = AutoMovieArchetypeMeasure.sum([
            AutoMovieArchetypeMeasure.product([-1, halfBlade]),
            AutoMovieArchetypeMeasure.product([i + 1, step]),
          ]);
          points.push([AutoMovieArchetypeMeasure.sum([halfBladeW, toothDepth]), yTip]);
          points.push([halfBladeW, yRoot]);
        }
        points.push([AutoMovieArchetypeMeasure.product([-1, halfBladeW]), halfBlade]);
        return AutoMovieArchetypePlate.part({
          outline: points.map(([x, y]) => ({ x, y })),
          thickness: sheet,
          matter: matter("steel", colors.blade, 7850),
          by: "back",
        });
      })()
    : AutoMovieArchetypePart.leaf({
        element: {
          ...matter("steel", colors.blade, 7850),
          shape: { type: "box", width: bladeWidth, height: blade, depth: sheet },
        },
        ports: {
          base: {
            frame: AutoMovieArchetypeLocalFrame.facing(
              [0, 0, AutoMovieArchetypeMeasure.product([-0.5, sheet])],
              [0, 0, 1],
              [1, 0, 0],
            ),
            accepts: "both",
          },
        },
      });
  const handleLeaf: IAutoMoviePartLeaf = AutoMovieArchetypeBar.between({
    matter: matter("wood", colors.handle, 800),
    from: [AutoMovieArchetypeMeasure.product([-0.5, gripLength]), 0, 0],
    to: [AutoMovieArchetypeMeasure.product([0.5, gripLength]), 0, 0],
    radius,
  });
  const suppliedHandle = params.handle !== undefined;
  const ports: Record<string, IAutoMoviePartPort> = {
    base: { frame: identity, accepts: "both" },
    bladeMount: {
      frame: AutoMovieArchetypeLocalFrame.facing([0, halfBlade, 0], [0, 0, 1], [1, 0, 0]),
      accepts: "support",
    },
    handleMount: {
      frame: AutoMovieArchetypeLocalFrame.turns([0, radius, 0], []),
      accepts: "support",
    },
  };
  const rootSites: Record<string, AutoMovieArchetypeContact.Site> = {
    face: AutoMovieArchetypeContact.face({
      frame: AutoMovieArchetypeLocalFrame.facing([0, halfBlade, halfBladeW], [0, 0, 1], [1, 0, 0]),
      width: bladeWidth,
      depth: sheet,
    }),
    ...(suppliedHandle
      ? {}
      : {
          grip: AutoMovieArchetypeContact.grip({
            frame: AutoMovieArchetypeLocalFrame.facing([0, radius, 0], [1, 0, 0], [0, 1, 0]),
            length: gripLength,
            radius,
          }),
        }),
  };
  const root = AutoMovieArchetypePart.frame(ports, rootSites);
  const useOf = (part: IAutoMoviePart | IAutoMoviePartUse): IAutoMoviePartUse => {
    const demand = { mount: "base", sites: { grip: { surface: "point" as const } } };
    if (!("part" in part)) return AutoMovieArchetypePart.use(part, { slot: { demand } });
    const { part: inner, ...rest } = part;
    return AutoMovieArchetypePart.use(inner, { ...rest, slot: AutoMovieArchetypePart.slot(rest.slot, demand) });
  };
  const fixed: Partial<Record<"length" | "blade" | "bladeWidth" | "gripDiameter" | "teeth", number>> = {
    teeth: rawTeeth,
  };
  if (typeof length === "number") fixed.length = length;
  if (typeof blade === "number") fixed.blade = blade;
  if (typeof bladeWidth === "number") fixed.bladeWidth = bladeWidth;
  if (typeof gripDiameter === "number") fixed.gripDiameter = gripDiameter;
  return AutoMovieArchetypePart.assemble({
    base: "root",
    uses: {
      root: AutoMovieArchetypePart.use(root),
      blade: AutoMovieArchetypePart.use(bladeLeaf),
      handle: params.handle === undefined ? AutoMovieArchetypePart.use(handleLeaf) : useOf(params.handle),
    },
    joins: {
      blade: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("root", "bladeMount"),
        AutoMovieArchetypePart.ref("blade", "base"),
      ),
      handle: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("root", "handleMount"),
        AutoMovieArchetypePart.ref("handle", "base"),
      ),
    },
    ports: { base: AutoMovieArchetypePart.ref("root", "base") },
    sites: {
      face: AutoMovieArchetypePart.ref("root", "face"),
      grip: suppliedHandle
        ? AutoMovieArchetypePart.ref("handle", "grip")
        : AutoMovieArchetypePart.ref("root", "grip"),
    },
    ...(kg === undefined ? {} : { totalKg: kg }),
    draw: AutoMovieArchetypeDraw.draw({
      family: "handSaw",
      units: { ...units, teeth: "" },
      fixed,
      limits: {
        teeth: AutoMovieArchetypeDraw.limitCount(2, "A saw blade needs at least two teeth."),
        length: AutoMovieArchetypeDraw.limitPositive("m", "Saw length must be positive."),
        blade: AutoMovieArchetypeDraw.limitPositive("m", "Blade length must be positive."),
        bladeWidth: AutoMovieArchetypeDraw.limitPositive("m", "Blade width must be positive."),
      },
    }),
  });
}
