import { SHAVING_RAZOR_MODELS } from "./SHAVING_RAZOR_MODELS";
import { SHAVING_RAZOR_REFERENCE } from "./SHAVING_RAZOR_REFERENCE";
import { SHAVING_RAZOR_BUILD } from "./SHAVING_RAZOR_BUILD";
import { SHAVING_RAZOR_COLORS } from "./SHAVING_RAZOR_COLORS";
import { SHAVING_RAZOR_UNITS } from "./SHAVING_RAZOR_UNITS";
import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartPort } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import type { AutoMovieArchetypeShavingRazor } from "../../../templates/props/tool/AutoMovieArchetypeShavingRazor";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** A razor along +Z with a handle grip and a hinged pivoting cartridge head. */
export function declareShavingRazorPart(
  params: AutoMovieArchetypeShavingRazor.IPartParams = {},
): IAutoMoviePartAssembly {
  const models: typeof AutoMovieArchetypeShavingRazor.MODELS = SHAVING_RAZOR_MODELS;
  const reference: typeof AutoMovieArchetypeShavingRazor.REFERENCE = SHAVING_RAZOR_REFERENCE;
  const _buildInput: typeof AutoMovieArchetypeShavingRazor.BUILD = SHAVING_RAZOR_BUILD;
  const colorsInput: typeof AutoMovieArchetypeShavingRazor.COLORS = SHAVING_RAZOR_COLORS;
  const units: typeof AutoMovieArchetypeShavingRazor.UNITS = SHAVING_RAZOR_UNITS;
  const colors = { ...colorsInput, ...params.colors };
  const model = params.model ?? "gilletteMach3";
  const row = models[model];
  const keys = ["width", "headLength", "headHeight", "headWidth", "length"];
  const same =
    keys.every((key) => (params as Readonly<Record<string, unknown>>)[key] === undefined) &&
    params.blades === undefined &&
    params.build === undefined &&
    params.handle === undefined &&
    params.pivot === undefined &&
    params.bladeRise === undefined;
  const kg = params.kg ?? (same ? row.mass : undefined);
  const width: M = params.width ?? reference.width;
  const headLength: M = params.headLength ?? reference.headLength;
  const headHeight: M = params.headHeight ?? reference.headHeight;
  const headWidth: M = params.headWidth ?? reference.headWidth;
  const length: M = params.length ?? row.length!;
  const pivot: M = params.pivot ?? 40;
  const radius = AutoMovieArchetypeMeasure.product([0.5, width]);
  const handleLength = AutoMovieArchetypeMeasure.difference(length, headLength);
  const allocated = kg !== undefined;
  const matter = (material: string, color: string, density: number) => ({
    material,
    color,
    weight: allocated ? { type: "allocated" as const } : { type: "density" as const, kgPerM3: density },
  });
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const alongZ = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], [{ axis: "x", degrees: 90 }]);
  const pivotAxis = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], [{ axis: "z", degrees: 90 }]);
  const handleLeaf = AutoMovieArchetypeTurned.solid({
    matter: matter("plastic", colors.handle, 1200),
    stations: [{ y: 0, radius }, { y: handleLength, radius }],
  });
  const cartridgeLeaf = AutoMovieArchetypePart.leaf({
    element: {
      ...matter("plastic", colors.cartridge, 1200),
      shape: { type: "box", width: headWidth, height: headHeight, depth: headLength },
    },
    ports: {
      base: { frame: pivotAxis, accepts: "both" },
    },
    sites: {
      face: AutoMovieArchetypeContact.face({
        frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.product([0.5, headHeight]), 0], [0, 1, 0], [1, 0, 0]),
        width: headWidth,
        depth: headLength,
      }),
    },
  });
  const suppliedHandle = params.handle !== undefined;
  const ports: Record<string, IAutoMoviePartPort> = {
    base: { frame: identity, accepts: "both" },
    handleMount: { frame: alongZ, accepts: "support" },
    cartridgeMount: {
      frame: AutoMovieArchetypeLocalFrame.turns(
        [0, 0, AutoMovieArchetypeMeasure.sum([handleLength, AutoMovieArchetypeMeasure.product([0.5, headLength])])],
        [{ axis: "z", degrees: 90 }],
      ),
      accepts: "support",
    },
  };
  const rootSites: Record<string, AutoMovieArchetypeContact.Site> = suppliedHandle
    ? {}
    : {
        grip: AutoMovieArchetypeContact.grip({
          frame: AutoMovieArchetypeLocalFrame.facing(
            [0, 0, AutoMovieArchetypeMeasure.product([0.5, handleLength])],
            [0, 0, -1],
            [0, 1, 0],
          ),
          length: handleLength,
          radius,
        }),
      };
  const root = AutoMovieArchetypePart.frame(ports, rootSites);
  const fixed: Partial<Record<"length" | "width" | "headLength" | "headHeight" | "headWidth" | "pivot", number>> = {};
  if (typeof length === "number") fixed.length = length;
  if (typeof width === "number") fixed.width = width;
  if (typeof headLength === "number") fixed.headLength = headLength;
  if (typeof headHeight === "number") fixed.headHeight = headHeight;
  if (typeof headWidth === "number") fixed.headWidth = headWidth;
  if (typeof pivot === "number") fixed.pivot = pivot;
  return AutoMovieArchetypePart.assemble({
    base: "root",
    uses: {
      root: AutoMovieArchetypePart.use(root),
      handle: params.handle === undefined
        ? AutoMovieArchetypePart.use(handleLeaf)
        : ("part" in params.handle
            ? AutoMovieArchetypePart.use(params.handle.part, {
                ...params.handle,
                slot: AutoMovieArchetypePart.slot(params.handle.slot, { mount: "base", sites: { grip: { surface: "point" } } }),
              })
            : AutoMovieArchetypePart.use(params.handle, {
                slot: { demand: { mount: "base", sites: { grip: { surface: "point" } } } },
              })),
      cartridge: AutoMovieArchetypePart.use(cartridgeLeaf),
    },
    joins: {
      handle: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("root", "handleMount"),
        AutoMovieArchetypePart.ref("handle", "base"),
      ),
      pivot: AutoMovieArchetypePart.hinge(
        AutoMovieArchetypePart.ref("root", "cartridgeMount"),
        AutoMovieArchetypePart.ref("cartridge", "base"),
        [AutoMovieArchetypeMeasure.product([-1, pivot]), pivot],
      ),
    },
    controls: { pivot: { joint: "pivot" } },
    ports: { base: AutoMovieArchetypePart.ref("root", "base") },
    sites: {
      grip: suppliedHandle
        ? AutoMovieArchetypePart.ref("handle", "grip")
        : AutoMovieArchetypePart.ref("root", "grip"),
      face: AutoMovieArchetypePart.ref("cartridge", "face"),
    },
    ...(kg === undefined ? {} : { totalKg: kg }),
    draw: AutoMovieArchetypeDraw.draw({
      family: "shavingRazor",
      units,
      fixed,
      choices: { model: { value: model, options: { edwinJagger: {}, gilletteMach3: {} } } },
      limits: {
        length: AutoMovieArchetypeDraw.limitPositive<never>("m", "Razor length must be positive."),
        width: AutoMovieArchetypeDraw.limitPositive<never>("m", "Handle width must be positive."),
        pivot: AutoMovieArchetypeDraw.limitAngle<never>(0, 90, "Cartridge pivot must lie in [0, 90] degrees."),
      },
    }),
  });
}
