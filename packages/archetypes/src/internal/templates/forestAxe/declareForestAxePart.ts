import { FOREST_AXE_REFERENCE } from "./FOREST_AXE_REFERENCE";
import { FOREST_AXE_COLORS } from "./FOREST_AXE_COLORS";
import { FOREST_AXE_UNITS } from "./FOREST_AXE_UNITS";
import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePart,
  IAutoMoviePartAssembly,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeBlade } from "../../../primitives/shapes/AutoMovieArchetypeBlade";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import type { AutoMovieArchetypeForestAxe } from "../../../templates/props/tool/AutoMovieArchetypeForestAxe";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** A forest axe standing on its tapered ground head with a handle up and blade toward +Z. */
export function declareForestAxePart(
  params: AutoMovieArchetypeForestAxe.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeForestAxe.REFERENCE = FOREST_AXE_REFERENCE;
  const colorsInput: typeof AutoMovieArchetypeForestAxe.COLORS = FOREST_AXE_COLORS;
  const units: typeof AutoMovieArchetypeForestAxe.UNITS = FOREST_AXE_UNITS;
  const colors = { ...colorsInput, ...params.colors };
  const keys = [
    "pollInset",
    "edge",
    "headLength",
    "headThickness",
    "bitThickness",
    "cheekLength",
    "bow",
    "headMass",
    "length",
    "handleDiameter",
  ];
  const same =
    keys.every((key) => (params as Readonly<Record<string, unknown>>)[key] === undefined) &&
    params.handleDensity === undefined &&
    params.handle === undefined;
  const kg = params.kg ?? (same ? 1.2 : undefined);
  const pollInset: M = params.pollInset ?? reference.pollInset;
  const edge: M = params.edge ?? 0.09;
  const headLength: M = params.headLength ?? 0.163;
  const headThickness: M = params.headThickness ?? 0.03;
  const bitThickness: M = params.bitThickness ?? 0.004;
  const cheekLength: M = params.cheekLength ?? AutoMovieArchetypeMeasure.product([0.55, headLength]);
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
  const halfEdge: M = AutoMovieArchetypeMeasure.product([0.5, edge]);
  const eyeZ: M = AutoMovieArchetypeMeasure.product([0.5, headLength]);
  // Tapered axe head profile from thick poll through eye cheek to ground bit edge.
  const headRaw = AutoMovieArchetypeBlade.single({
    matter: matter("steel", colors.head, 7850, headMass),
    stations: [
      { y: 0, edge: halfEdge, spine: AutoMovieArchetypeMeasure.product([-1, halfEdge]), thickness: headThickness, edgeThickness: headThickness },
      { y: cheekLength, edge: halfEdge, spine: AutoMovieArchetypeMeasure.product([-1, halfEdge]), thickness: headThickness, edgeThickness: AutoMovieArchetypeMeasure.product([0.65, headThickness]) },
      { y: headLength, edge: halfEdge, spine: AutoMovieArchetypeMeasure.product([-1, halfEdge]), thickness: bitThickness, edgeThickness: bitThickness },
    ],
  });
  const headLeaf = AutoMovieArchetypePart.leaf({
    ...headRaw,
    ports: {
      ...headRaw.ports,
      base: AutoMovieArchetypeLocalFrame.port(
        AutoMovieArchetypeLocalFrame.turns([0, eyeZ, 0], [{ axis: "x", degrees: -90 }]),
        "both",
      ),
    },
  });
  const handleLeaf = AutoMovieArchetypeTurned.solid({
    matter: matter("wood", colors.handle, params.handleDensity ?? 800),
    stations: [{ y: 0, radius }, { y: AutoMovieArchetypeMeasure.difference(length, edge), radius }],
  });
  const suppliedHandle = params.handle !== undefined;
  const ports: Record<string, IAutoMoviePartPort> = {
    base: { frame: identity, accepts: "both" },
    headMount: {
      frame: AutoMovieArchetypeLocalFrame.turns(
        [0, halfEdge, AutoMovieArchetypeMeasure.difference(eyeZ, pollInset)],
        [],
      ),
      accepts: "support",
    },
    handleMount: { frame: AutoMovieArchetypeLocalFrame.turns([0, edge, 0], []), accepts: "support" },
  };
  const rootSites: Record<string, AutoMovieArchetypeContact.Site> = {
    edge: AutoMovieArchetypeContact.face({
      frame: AutoMovieArchetypeLocalFrame.facing([0, halfEdge, headLength], [0, 0, 1], [0, 1, 0]),
      width: edge,
      depth: bitThickness,
    }),
    ...(suppliedHandle
      ? {}
      : {
          grip: AutoMovieArchetypeContact.grip({
            frame: AutoMovieArchetypeLocalFrame.facing(
              [0, AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([edge, length])]), 0],
              [0, 0, -1],
              [0, 1, 0],
            ),
            length: AutoMovieArchetypeMeasure.difference(length, edge),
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
  const fixed: Partial<Record<"length" | "edge" | "headLength" | "headThickness" | "handleDiameter", number>> = {};
  if (typeof length === "number") fixed.length = length;
  if (typeof edge === "number") fixed.edge = edge;
  if (typeof headLength === "number") fixed.headLength = headLength;
  if (typeof headThickness === "number") fixed.headThickness = headThickness;
  if (typeof handleDiameter === "number") fixed.handleDiameter = handleDiameter;
  return AutoMovieArchetypePart.assemble({
    base: "root",
    uses: {
      root: AutoMovieArchetypePart.use(root),
      head: AutoMovieArchetypePart.use(headLeaf),
      handle: params.handle === undefined ? AutoMovieArchetypePart.use(handleLeaf) : useOf(params.handle),
    },
    joins: {
      head: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("root", "headMount"),
        AutoMovieArchetypePart.ref("head", "base"),
      ),
      handle: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("root", "handleMount"),
        AutoMovieArchetypePart.ref("handle", "base"),
      ),
    },
    ports: { base: AutoMovieArchetypePart.ref("root", "base") },
    sites: {
      edge: AutoMovieArchetypePart.ref("root", "edge"),
      grip: suppliedHandle
        ? AutoMovieArchetypePart.ref("handle", "grip")
        : AutoMovieArchetypePart.ref("root", "grip"),
    },
    ...(kg === undefined ? {} : { totalKg: kg }),
    draw: AutoMovieArchetypeDraw.draw({
      family: "forestAxe",
      units,
      fixed,
      limits: {
        length: AutoMovieArchetypeDraw.limitPositive<never>("m", "Axe length must be positive."),
        headLength: AutoMovieArchetypeDraw.limitPositive<never>("m", "Head length must be positive."),
        edge: AutoMovieArchetypeDraw.limitPositive<never>("m", "Cutting edge must be positive."),
      },
    }),
  });
}
