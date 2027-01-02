import { TABLE_KNIFE_MODELS } from "./TABLE_KNIFE_MODELS";
import { TABLE_KNIFE_REFERENCE } from "./TABLE_KNIFE_REFERENCE";
import { TABLE_KNIFE_COLORS } from "./TABLE_KNIFE_COLORS";
import { TABLE_KNIFE_UNITS } from "./TABLE_KNIFE_UNITS";
import type { IAutoMovieModelDeclaration, IAutoMoviePart, IAutoMoviePartAssembly, IAutoMoviePartPort, IAutoMoviePartUse } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import type { AutoMovieArchetypeTableKnife } from "../../../templates/props/tool/AutoMovieArchetypeTableKnife";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** A table knife standing on its butt with a precision grip and food-side edge. */
export function declareTableKnifePart(
  params: AutoMovieArchetypeTableKnife.IPartParams = {},
): IAutoMoviePartAssembly {
  const models: typeof AutoMovieArchetypeTableKnife.MODELS = TABLE_KNIFE_MODELS;
  const reference: typeof AutoMovieArchetypeTableKnife.REFERENCE = TABLE_KNIFE_REFERENCE;
  const colorsInput: typeof AutoMovieArchetypeTableKnife.COLORS = TABLE_KNIFE_COLORS;
  const units: typeof AutoMovieArchetypeTableKnife.UNITS = TABLE_KNIFE_UNITS;
  const colors = { ...colorsInput, ...params.colors };
  const model = params.model ?? "eichenlaub";
  const row = models[model];
  const keys = ["blade", "bladeWidth", "bladeThickness", "gripDiameter", "gripLength", "length"];
  const same = keys.every((key) => (params as Readonly<Record<string, unknown>>)[key] === undefined) && params.handle === undefined;
  const kg = params.kg ?? (same ? row.mass : undefined);
  const length: M = params.length ?? row.length!;
  const blade: M = params.blade ?? row.blade!;
  const bladeWidth: M = params.bladeWidth ?? row.bladeWidth!;
  const bladeThickness: M = params.bladeThickness ?? 0.0015;
  const gripDiameter: M = params.gripDiameter ?? reference.gripDiameter;
  const gripLength: M = params.gripLength ?? AutoMovieArchetypeMeasure.difference(length, blade);
  const radius = AutoMovieArchetypeMeasure.product([0.5, gripDiameter]);
  const allocated = kg !== undefined;
  const matter = (material: string, color: string, density: number) => ({
    material,
    color,
    weight: allocated ? { type: "allocated" as const } : { type: "density" as const, kgPerM3: density },
  });
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const handleLeaf = AutoMovieArchetypeTurned.solid({
    matter: matter("wood", colors.handle, 800),
    stations: [{ y: 0, radius }, { y: gripLength, radius }],
  });
  const bladeLeaf = AutoMovieArchetypePart.leaf({
    element: {
      ...matter("steel", colors.blade, 7850),
      shape: { type: "box", width: bladeThickness, height: blade, depth: bladeWidth },
    },
    ports: { base: { frame: identity, accepts: "both" } },
  });
  const ports: Record<string, IAutoMoviePartPort> = {
    base: { frame: identity, accepts: "both" },
    handleMount: { frame: identity, accepts: "support" },
    bladeMount: { frame: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.sum([gripLength, AutoMovieArchetypeMeasure.product([0.5, blade])]), 0], []), accepts: "support" },
  };
  const suppliedHandle = params.handle !== undefined;
  const rootSites: Record<string, AutoMovieArchetypeContact.Site> = {
    ...(suppliedHandle
      ? {}
      : {
          grip: AutoMovieArchetypeContact.grip({
            frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.product([0.5, gripLength]), 0], [0, 0, -1], [0, 1, 0]),
            length: gripLength,
            radius,
          }),
        }),
    face: AutoMovieArchetypeContact.face({
      frame: AutoMovieArchetypeLocalFrame.facing(
        [0, AutoMovieArchetypeMeasure.sum([gripLength, AutoMovieArchetypeMeasure.product([0.5, blade])]), AutoMovieArchetypeMeasure.product([0.5, bladeWidth])],
        [0, 0, 1],
        [0, 1, 0],
      ),
      width: blade,
      depth: bladeThickness,
    }),
    tip: AutoMovieArchetypeContact.tip({
      frame: AutoMovieArchetypeLocalFrame.turns([0, length, 0], []),
    }),
  };
  const root = AutoMovieArchetypePart.frame(ports, rootSites);
  const useOf = (part: IAutoMoviePart | IAutoMoviePartUse): IAutoMoviePartUse => {
    const demand = { mount: "base", sites: { grip: { surface: "point" as const } } };
    if (!("part" in part)) return AutoMovieArchetypePart.use(part, { slot: { demand } });
    const { part: inner, ...rest } = part;
    return AutoMovieArchetypePart.use(inner, { ...rest, slot: AutoMovieArchetypePart.slot(rest.slot, demand) });
  };
  return AutoMovieArchetypePart.assemble({
    base: "root",
    uses: {
      root: AutoMovieArchetypePart.use(root),
      handle: params.handle === undefined ? AutoMovieArchetypePart.use(handleLeaf) : useOf(params.handle),
      blade: AutoMovieArchetypePart.use(bladeLeaf),
    },
    joins: {
      handle: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "handleMount"), AutoMovieArchetypePart.ref("handle", "base")),
      blade: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "bladeMount"), AutoMovieArchetypePart.ref("blade", "base")),
    },
    ports: { base: AutoMovieArchetypePart.ref("root", "base") },
    sites: {
      grip: suppliedHandle
        ? AutoMovieArchetypePart.ref("handle", "grip")
        : AutoMovieArchetypePart.ref("root", "grip"),
      face: AutoMovieArchetypePart.ref("root", "face"),
      tip: AutoMovieArchetypePart.ref("root", "tip"),
    },
    ...(kg === undefined ? {} : { totalKg: kg }),
    draw: {
      family: "tableKnife",
      units,
      choices: { model: { value: model, options: { eichenlaub: {}, robertWelch: {} } } },
    },
  });
}
