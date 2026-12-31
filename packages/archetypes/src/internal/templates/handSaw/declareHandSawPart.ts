import type { IAutoMovieModelDeclaration, IAutoMoviePart, IAutoMoviePartAssembly, IAutoMoviePartLeaf, IAutoMoviePartPort, IAutoMoviePartUse } from "@automovie/interface";

import { AutoMovieArchetypeBar } from "../../../primitives/shapes/AutoMovieArchetypeBar";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import type { AutoMovieArchetypeHandSaw } from "../../../templates/props/tool/AutoMovieArchetypeHandSaw";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** A hand saw with a blade up from the heel, a tooth ledge and a transverse handle. */
export function declareHandSawPart(
  params: AutoMovieArchetypeHandSaw.IPartParams,
  reference: typeof AutoMovieArchetypeHandSaw.REFERENCE,
  colorsInput: typeof AutoMovieArchetypeHandSaw.COLORS,
  units: typeof AutoMovieArchetypeHandSaw.UNITS,
): IAutoMoviePartAssembly {
  const colors = { ...colorsInput, ...params.colors };
  const keys = ["bladeWidth", "blade", "sheet", "toothDepth", "cheekDiameter", "cheekSpacing", "gripDiameter", "gripLength", "length"];
  const same = keys.every((key) => (params as Readonly<Record<string, unknown>>)[key] === undefined) &&
    params.teeth === undefined && params.handle === undefined;
  const kg = params.kg ?? (same ? reference.mass : undefined);
  const length: M = params.length ?? reference.length;
  const blade: M = params.blade ?? reference.blade;
  const bladeWidth: M = params.bladeWidth ?? reference.bladeWidth;
  const gripDiameter: M = params.gripDiameter ?? reference.gripDiameter;
  const sheet: M = params.sheet ?? 0.0015;
  const gripLength: M = AutoMovieArchetypeMeasure.difference(length, blade);
  const radius = AutoMovieArchetypeMeasure.product([0.5, gripDiameter]);
  const allocated = kg !== undefined;
  const matter = (material: string, color: string, density: number) => ({
    material,
    color,
    weight: allocated ? { type: "allocated" as const } : { type: "density" as const, kgPerM3: density },
  });
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const bladeLeaf: IAutoMoviePartLeaf = AutoMovieArchetypePart.leaf({
    element: { ...matter("steel", colors.blade, 7850), shape: { type: "box", width: bladeWidth, height: blade, depth: sheet } },
    ports: { base: { frame: identity, accepts: "both" } },
  });
  const handleLeaf: IAutoMoviePartLeaf = AutoMovieArchetypeBar.between({
    matter: matter("wood", colors.handle, 800),
    from: [AutoMovieArchetypeMeasure.product([-0.5, gripLength]), 0, 0],
    to: [AutoMovieArchetypeMeasure.product([0.5, gripLength]), 0, 0],
    radius,
  });
  const ports: Record<string, IAutoMoviePartPort> = {
    base: { frame: identity, accepts: "both" },
    bladeMount: {
      frame: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.product([0.5, blade]), 0], []),
      accepts: "base",
    },
    handleMount: { frame: identity, accepts: "base" },
  };
  const sites: Record<string, AutoMovieArchetypeContact.Site> = {
    face: AutoMovieArchetypeContact.face({
      frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.product([0.5, blade]), AutoMovieArchetypeMeasure.product([0.5, bladeWidth])], [0, 0, 1], [1, 0, 0]),
      width: bladeWidth,
      depth: sheet,
    }),
    grip: AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [1, 0, 0], [0, 1, 0]),
      length: gripLength,
      radius,
    }),
  };
  const root = AutoMovieArchetypePart.frame(ports, sites);
  const useOf = (part: IAutoMoviePart | IAutoMoviePartUse): IAutoMoviePartUse => {
    if (!("part" in part)) return AutoMovieArchetypePart.use(part, { slot: { demand: { mount: "base" } } });
    const { part: inner, ...rest } = part;
    return AutoMovieArchetypePart.use(inner, { ...rest, slot: { demand: { mount: "base" } } });
  };
  return AutoMovieArchetypePart.assemble({
    base: "root",
    uses: {
      root: AutoMovieArchetypePart.use(root),
      blade: AutoMovieArchetypePart.use(bladeLeaf),
      handle: params.handle === undefined ? AutoMovieArchetypePart.use(handleLeaf) : useOf(params.handle),
    },
    joins: {
      blade: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "bladeMount"), AutoMovieArchetypePart.ref("blade", "base")),
      handle: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "handleMount"), AutoMovieArchetypePart.ref("handle", "base")),
    },
    ports: { base: AutoMovieArchetypePart.ref("root", "base") },
    sites: {
      face: AutoMovieArchetypePart.ref("root", "face"),
      grip: AutoMovieArchetypePart.ref("root", "grip"),
    },
    ...(kg === undefined ? {} : { totalKg: kg }),
    draw: { family: "handSaw", units },
  });
}
