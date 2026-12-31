import type { IAutoMovieModelDeclaration, IAutoMoviePart, IAutoMoviePartAssembly, IAutoMoviePartPort, IAutoMoviePartUse } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import type { AutoMovieArchetypeForestAxe } from "../../../templates/props/tool/AutoMovieArchetypeForestAxe";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** A forest axe standing on its head with a handle up and blade toward +Z. */
export function declareForestAxePart(
  params: AutoMovieArchetypeForestAxe.IPartParams,
  reference: typeof AutoMovieArchetypeForestAxe.REFERENCE,
  colorsInput: typeof AutoMovieArchetypeForestAxe.COLORS,
  units: typeof AutoMovieArchetypeForestAxe.UNITS,
): IAutoMoviePartAssembly {
  const colors = { ...colorsInput, ...params.colors };
  const keys = ["pollInset", "edge", "headLength", "headThickness", "bitThickness", "cheekLength", "bow", "headMass", "length", "handleDiameter"];
  const same = keys.every((key) => (params as Readonly<Record<string, unknown>>)[key] === undefined) &&
    params.handleDensity === undefined && params.handle === undefined;
  const kg = params.kg ?? (same ? 1.2 : undefined);
  const pollInset: M = params.pollInset ?? reference.pollInset;
  const edge: M = params.edge ?? 0.09;
  const headLength: M = params.headLength ?? 0.163;
  const headThickness: M = params.headThickness ?? 0.03;
  const length: M = params.length ?? 0.635;
  const handleDiameter: M = params.handleDiameter ?? 0.03;
  const headMass: M = params.headMass ?? 0.9;
  const radius = AutoMovieArchetypeMeasure.product([0.5, handleDiameter]);
  const allocated = kg !== undefined;
  const matter = (material: string, color: string, density: number, kgPart?: M) => ({
    material,
    color,
    weight: kgPart !== undefined && !allocated
      ? { type: "measured" as const, kg: kgPart }
      : allocated ? { type: "allocated" as const } : { type: "density" as const, kgPerM3: density },
  });
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const headLeaf = AutoMovieArchetypePart.leaf({
    element: {
      ...matter("steel", colors.head, 7850, headMass),
      shape: { type: "box", width: headThickness, height: edge, depth: headLength },
    },
    ports: { base: { frame: identity, accepts: "both" } },
  });
  const handleLeaf = AutoMovieArchetypeTurned.solid({
    matter: matter("wood", colors.handle, params.handleDensity ?? 800),
    stations: [{ y: 0, radius }, { y: AutoMovieArchetypeMeasure.difference(length, edge), radius }],
  });
  const ports: Record<string, IAutoMoviePartPort> = {
    base: { frame: identity, accepts: "both" },
    headMount: {
      frame: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.product([0.5, edge]), AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.product([0.5, headLength]), pollInset)], []),
      accepts: "base",
    },
    handleMount: { frame: AutoMovieArchetypeLocalFrame.turns([0, edge, 0], []), accepts: "base" },
  };
  const sites: Record<string, AutoMovieArchetypeContact.Site> = {
    edge: AutoMovieArchetypeContact.face({
      frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.product([0.5, edge]), headLength], [0, 0, 1], [0, 1, 0]),
      width: edge,
      depth: headThickness,
    }),
    grip: AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([edge, length])]), 0], [0, 0, -1], [0, 1, 0]),
      length: AutoMovieArchetypeMeasure.difference(length, edge),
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
      head: AutoMovieArchetypePart.use(headLeaf),
      handle: params.handle === undefined ? AutoMovieArchetypePart.use(handleLeaf) : useOf(params.handle),
    },
    joins: {
      head: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "headMount"), AutoMovieArchetypePart.ref("head", "base")),
      handle: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "handleMount"), AutoMovieArchetypePart.ref("handle", "base")),
    },
    ports: { base: AutoMovieArchetypePart.ref("root", "base") },
    sites: {
      edge: AutoMovieArchetypePart.ref("root", "edge"),
      grip: AutoMovieArchetypePart.ref("root", "grip"),
    },
    ...(kg === undefined ? {} : { totalKg: kg }),
    draw: { family: "forestAxe", units },
  });
}
