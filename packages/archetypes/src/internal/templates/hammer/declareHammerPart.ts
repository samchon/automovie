import type { IAutoMovieModelDeclaration, IAutoMoviePart, IAutoMoviePartAssembly, IAutoMoviePartPort, IAutoMoviePartUse } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import type { AutoMovieArchetypeHammer } from "../../../templates/props/tool/AutoMovieArchetypeHammer";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** A hammer standing on its butt with a handle and a transverse head. */
export function declareHammerPart(
  params: AutoMovieArchetypeHammer.IPartParams,
  reference: typeof AutoMovieArchetypeHammer.REFERENCE,
  colorsInput: typeof AutoMovieArchetypeHammer.COLORS,
  units: typeof AutoMovieArchetypeHammer.UNITS,
): IAutoMoviePartAssembly {
  const colors = { ...colorsInput, ...params.colors };
  const keys = ["headMass", "headHeight", "headWidth", "headSpan", "peenLength", "neckDiameter", "clawGap", "clawThickness", "clawDrop", "gripDiameter", "gripLength", "length"];
  const same = keys.every((key) => (params as Readonly<Record<string, unknown>>)[key] === undefined) && params.handle === undefined && params.peen === undefined;
  const kg = params.kg ?? (same ? reference.mass : undefined);
  const length: M = params.length ?? reference.length;
  const gripDiameter: M = params.gripDiameter ?? reference.gripDiameter;
  const headHeight: M = params.headHeight ?? 0.03;
  const headWidth: M = params.headWidth ?? 0.03;
  const headSpan: M = params.headSpan ?? 0.13;
  const gripLength: M = params.gripLength ?? 0.12;
  const headMass: M = params.headMass ?? reference.headMass;
  const handleTop = AutoMovieArchetypeMeasure.difference(length, headHeight);
  const radius = AutoMovieArchetypeMeasure.product([0.5, gripDiameter]);
  const allocated = kg !== undefined;
  const matter = (material: string, color: string, density: number, kgPart?: M) => ({
    material,
    color,
    weight: kgPart !== undefined && kg === undefined
      ? { type: "measured" as const, kg: kgPart }
      : allocated ? { type: "allocated" as const } : { type: "density" as const, kgPerM3: density },
  });
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const handleLeaf = AutoMovieArchetypeTurned.solid({
    matter: matter("wood", colors.handle, 800),
    stations: [{ y: 0, radius }, { y: handleTop, radius }],
  });
  const headLeaf = AutoMovieArchetypePart.leaf({
    element: { ...matter("steel", colors.head, 7850, headMass), shape: { type: "box", width: headWidth, height: headHeight, depth: headSpan } },
    ports: { base: { frame: identity, accepts: "both" } },
  });
  const headY = AutoMovieArchetypeMeasure.sum([handleTop, AutoMovieArchetypeMeasure.product([0.5, headHeight])]);
  const ports: Record<string, IAutoMoviePartPort> = {
    base: { frame: identity, accepts: "both" },
    handleMount: { frame: identity, accepts: "base" },
    headMount: { frame: AutoMovieArchetypeLocalFrame.turns([0, headY, 0], []), accepts: "base" },
  };
  const sites: Record<string, AutoMovieArchetypeContact.Site> = {
    face: AutoMovieArchetypeContact.face({
      frame: AutoMovieArchetypeLocalFrame.facing([0, headY, AutoMovieArchetypeMeasure.product([0.5, headSpan])], [0, 0, 1], [1, 0, 0]),
      width: headWidth,
      depth: headHeight,
    }),
    grip: AutoMovieArchetypeContact.grip({
      frame: AutoMovieArchetypeLocalFrame.facing([0, gripLength, 0], [0, 0, -1], [0, 1, 0]),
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
      handle: params.handle === undefined ? AutoMovieArchetypePart.use(handleLeaf) : useOf(params.handle),
      head: AutoMovieArchetypePart.use(headLeaf),
    },
    joins: {
      handle: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "handleMount"), AutoMovieArchetypePart.ref("handle", "base")),
      head: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "headMount"), AutoMovieArchetypePart.ref("head", "base")),
    },
    ports: { base: AutoMovieArchetypePart.ref("root", "base") },
    sites: {
      face: AutoMovieArchetypePart.ref("root", "face"),
      grip: AutoMovieArchetypePart.ref("root", "grip"),
    },
    ...(kg === undefined ? {} : { totalKg: kg }),
    draw: { family: "hammer", units },
  });
}
