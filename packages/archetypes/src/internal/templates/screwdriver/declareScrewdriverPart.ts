import { SCREWDRIVER_REFERENCE } from "./SCREWDRIVER_REFERENCE";
import { SCREWDRIVER_COLORS } from "./SCREWDRIVER_COLORS";
import { SCREWDRIVER_UNITS } from "./SCREWDRIVER_UNITS";
import type { IAutoMovieModelDeclaration, IAutoMoviePart, IAutoMoviePartAssembly, IAutoMoviePartPort, IAutoMoviePartUse } from "@automovie/interface";

import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeScrewdriver } from "../../../templates/props/tool/AutoMovieArchetypeScrewdriver";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** An axial screwdriver with a round grip, shank and working point. */
export function declareScrewdriverPart(
  params: AutoMovieArchetypeScrewdriver.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeScrewdriver.REFERENCE = SCREWDRIVER_REFERENCE;
  const colorsInput: typeof AutoMovieArchetypeScrewdriver.COLORS = SCREWDRIVER_COLORS;
  const units: typeof AutoMovieArchetypeScrewdriver.UNITS = SCREWDRIVER_UNITS;
  const colors = { ...colorsInput, ...params.colors };
  const keys = ["blade", "shankDiameter", "tipLength", "tipThickness", "tipWidth", "tipEdge", "gripDiameter", "gripLength", "length", "tip"];
  const same = keys.every((key) => (params as Readonly<Record<string, unknown>>)[key] === undefined) && params.handle === undefined;
  const defaultMass = 4 * AutoMovieArchetypeUnits.OUNCE;
  const kg = params.kg ?? (same ? defaultMass : undefined);
  const blade: M = params.blade ?? 4 * AutoMovieArchetypeUnits.INCH;
  const shankDiameter: M = params.shankDiameter ?? 0.006;
  const tipLength: M = params.tipLength ?? 0.01;
  const tipWidth: M = params.tipWidth ?? shankDiameter;
  const tipThickness: M = params.tipThickness ?? 0.001;
  const gripDiameter: M = params.gripDiameter ?? reference.gripDiameter;
  const gripLength: M = params.gripLength ?? 0.108;
  const length: M = params.length ?? AutoMovieArchetypeMeasure.sum([gripLength, blade]);
  const shankRadius = AutoMovieArchetypeMeasure.product([0.5, shankDiameter]);
  const gripRadius = AutoMovieArchetypeMeasure.product([0.5, gripDiameter]);
  const allocated = kg !== undefined;
  const matter = (material: string, color: string, density: number) => ({
    material,
    color,
    weight: allocated ? { type: "allocated" as const } : { type: "density" as const, kgPerM3: density },
  });
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const handleLeaf = AutoMovieArchetypeTurned.solid({
    matter: matter("plastic", colors.handle, 1200),
    stations: [{ y: 0, radius: gripRadius }, { y: gripLength, radius: gripRadius }],
  });
  const shankLeaf = AutoMovieArchetypeTurned.solid({
    matter: matter("steel", colors.shank, 7850),
    stations: [
      { y: 0, radius: shankRadius },
      { y: AutoMovieArchetypeMeasure.difference(blade, tipLength), radius: shankRadius },
      { y: blade, radius: AutoMovieArchetypeMeasure.product([0.25, shankRadius]) },
    ],
  });
  const ports: Record<string, IAutoMoviePartPort> = {
    base: { frame: identity, accepts: "both" },
    handleMount: { frame: identity, accepts: "support" },
    shankMount: { frame: AutoMovieArchetypeLocalFrame.turns([0, gripLength, 0], []), accepts: "support" },
  };
  const suppliedHandle = params.handle !== undefined;
  const rootSites: Record<string, AutoMovieArchetypeContact.Site> = {
    ...(suppliedHandle
      ? {}
      : {
          grip: AutoMovieArchetypeContact.grip({
            frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.product([0.5, gripLength]), 0], [0, 0, -1], [0, 1, 0]),
            length: gripLength,
            radius: gripRadius,
          }),
        }),
    face: AutoMovieArchetypeContact.face({
      frame: AutoMovieArchetypeLocalFrame.turns([0, length, 0], []),
      width: tipWidth,
      depth: tipThickness,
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
      shank: AutoMovieArchetypePart.use(shankLeaf),
    },
    joins: {
      handle: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "handleMount"), AutoMovieArchetypePart.ref("handle", "base")),
      shank: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "shankMount"), AutoMovieArchetypePart.ref("shank", "base")),
    },
    ports: { base: AutoMovieArchetypePart.ref("root", "base") },
    sites: {
      grip: suppliedHandle
        ? AutoMovieArchetypePart.ref("handle", "grip")
        : AutoMovieArchetypePart.ref("root", "grip"),
      face: AutoMovieArchetypePart.ref("root", "face"),
    },
    ...(kg === undefined ? {} : { totalKg: kg }),
    draw: { family: "screwdriver", units },
  });
}
