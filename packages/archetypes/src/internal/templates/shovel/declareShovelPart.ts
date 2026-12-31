import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartPort } from "@automovie/interface";

import { AutoMovieArchetypeBar } from "../../../primitives/shapes/AutoMovieArchetypeBar";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import type { AutoMovieArchetypeShovel } from "../../../templates/props/tool/AutoMovieArchetypeShovel";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** A shovel on its blade edge with a dished sheet, shaft and D grip. */
export function declareShovelPart(
  params: AutoMovieArchetypeShovel.IPartParams,
  reference: typeof AutoMovieArchetypeShovel.REFERENCE,
  colorsInput: typeof AutoMovieArchetypeShovel.COLORS,
  units: typeof AutoMovieArchetypeShovel.UNITS,
): IAutoMoviePartAssembly {
  const colors = { ...colorsInput, ...params.colors };
  const keys = ["width", "length", "crossbar", "shaftDiameter", "bladeHeight", "gripHeight", "sheet", "dish", "step", "forkHeight", "armThickness", "armDepth", "barDiameter"];
  const same = keys.every((key) => (params as Readonly<Record<string, unknown>>)[key] === undefined) && params.handle === undefined;
  const kg = params.kg ?? (same ? reference.mass : undefined);
  const width: M = params.width ?? reference.width;
  const length: M = params.length ?? reference.length;
  const crossbar: M = params.crossbar ?? reference.crossbar;
  const shaftDiameter: M = params.shaftDiameter ?? reference.shaftDiameter;
  const bladeHeight: M = params.bladeHeight ?? 0.29;
  const sheet: M = params.sheet ?? 0.002;
  const dish: M = params.dish ?? 0.025;
  const step: M = params.step ?? 0.015;
  const radius = AutoMovieArchetypeMeasure.product([0.5, shaftDiameter]);
  const barRadius = AutoMovieArchetypeMeasure.product([0.5, params.barDiameter ?? shaftDiameter]);
  const shaftBottom = bladeHeight;
  const shaftTop = AutoMovieArchetypeMeasure.difference(length, AutoMovieArchetypeMeasure.product([2, barRadius]));
  const shaftLength = AutoMovieArchetypeMeasure.difference(shaftTop, shaftBottom);
  const allocated = kg !== undefined;
  const matter = (material: string, color: string, density: number) => ({
    material,
    color,
    weight: allocated ? { type: "allocated" as const } : { type: "density" as const, kgPerM3: density },
  });
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const halfBlade = AutoMovieArchetypeMeasure.product([0.5, bladeHeight]);
  const blade = AutoMovieArchetypePart.leaf({
    element: { ...matter("steel", colors.blade, 7850), shape: { type: "box", width, height: bladeHeight, depth: dish } },
    ports: { base: { frame: identity, accepts: "both" } },
  });
  const shaft = AutoMovieArchetypeTurned.solid({
    matter: matter("wood", colors.shaft, 800),
    stations: [{ y: 0, radius }, { y: shaftLength, radius }],
  });
  const bar = AutoMovieArchetypeBar.between({
    matter: matter("wood", colors.grip, 800),
    from: [AutoMovieArchetypeMeasure.product([-0.5, crossbar]), 0, 0],
    to: [AutoMovieArchetypeMeasure.product([0.5, crossbar]), 0, 0],
    radius: barRadius,
  });
  const ports: Record<string, IAutoMoviePartPort> = {
    base: { frame: identity, accepts: "both" },
    bladeMount: {
      frame: AutoMovieArchetypeLocalFrame.turns([0, halfBlade, dish], []),
      accepts: "base",
    },
    shaftMount: { frame: AutoMovieArchetypeLocalFrame.turns([0, shaftBottom, 0], []), accepts: "base" },
    barMount: {
      frame: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.difference(length, barRadius), 0], []),
      accepts: "base",
    },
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
  const support = AutoMovieArchetypeContact.grip({
    frame: AutoMovieArchetypeLocalFrame.facing(
      [0, AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([shaftBottom, shaftTop])]), 0],
      [0, 0, -1],
      [0, 1, 0],
    ),
    length: shaftLength,
    radius,
  });
  const grip = AutoMovieArchetypeContact.handle({
    frame: AutoMovieArchetypeLocalFrame.turns([0, AutoMovieArchetypeMeasure.difference(length, barRadius), 0], []),
    length: crossbar,
    radius: barRadius,
  });
  const root = AutoMovieArchetypePart.frame(ports, { face, step: stepSite, supportGrip: support, grip });
  return AutoMovieArchetypePart.assemble({
    base: "root",
    uses: {
      root: AutoMovieArchetypePart.use(root),
      blade: AutoMovieArchetypePart.use(blade),
      shaft: AutoMovieArchetypePart.use(shaft),
      bar: AutoMovieArchetypePart.use(bar),
    },
    joins: {
      blade: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "bladeMount"), AutoMovieArchetypePart.ref("blade", "base")),
      shaft: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "shaftMount"), AutoMovieArchetypePart.ref("shaft", "base")),
      bar: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("root", "barMount"), AutoMovieArchetypePart.ref("bar", "base")),
    },
    ports: { base: AutoMovieArchetypePart.ref("root", "base") },
    sites: {
      face: AutoMovieArchetypePart.ref("root", "face"),
      step: AutoMovieArchetypePart.ref("root", "step"),
      supportGrip: AutoMovieArchetypePart.ref("root", "supportGrip"),
      grip: AutoMovieArchetypePart.ref("root", "grip"),
    },
    ...(kg === undefined ? {} : { totalKg: kg }),
    draw: { family: "shovel", units },
  });
}
