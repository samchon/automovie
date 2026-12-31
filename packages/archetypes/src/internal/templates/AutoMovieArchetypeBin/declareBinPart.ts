import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
import type { AutoMovieArchetypeBin } from "../../../templates/architecture/AutoMovieArchetypeBin";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Private composition of Wheeled bin with lid, grips and service pockets. */
export function declareBinPart(input: AutoMovieArchetypeBin.IPartParams = {}): IAutoMoviePartAssembly {
  const width: M = input.width ?? 0.58;
  const depth: M = input.depth ?? 0.72;
  const height: M = input.height ?? 1.0;
  const top: M = input.top ?? 0.1;
  const overallDepth: M = input.overallDepth ?? depth;
  const wheel: M = input.wheel ?? 0.2;
  const mass: M = input.mass ?? 18;
  const matter = { material: "plastic", weight: { type: "allocated" as const, density: 950 } };
  const body = AutoMovieArchetypeBlock.part({ matter, width, height, depth });
  const lid = AutoMovieArchetypeBlock.part({ matter, width, height: top, depth: overallDepth });
  const wheelBlock = AutoMovieArchetypeBlock.part({ matter: { material: "rubber", weight: { type: "allocated" as const, density: 1100 } }, width: wheel, height: wheel, depth: 0.08 });
  const faceSite = AutoMovieArchetypeContact.face({ width, depth: height, frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, 1], [1, 0, 0]), project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "center", z: "max" }) });
  const upPoint = AutoMovieArchetypeContact.point({
    frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 1, 0], [1, 0, 0]),
    project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "max", z: "center" }),
  });
  const backPoint = AutoMovieArchetypeContact.point({
    frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, -1], [1, 0, 0]),
    project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "center", z: "min" }),
  });
  const leftPoint = AutoMovieArchetypeContact.point({
    frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [-1, 0, 0], [0, 0, 1]),
    project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "min", y: "center", z: "center" }),
  });
  const rightPoint = AutoMovieArchetypeContact.point({
    frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [1, 0, 0], [0, 0, 1]),
    project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "max", y: "center", z: "center" }),
  });
  const surface = AutoMovieArchetypePart.leaf({
    element: body.element,
    ports: {
      ...body.ports,
      lid: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 1, 0], [1, 0, 0]), "both"),
      "wheel-left": AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [-1, 0, 0], [0, 0, 1]), "both"),
      "wheel-right": AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [1, 0, 0], [0, 0, 1]), "both"),
      "pocket-left": AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [-1, 0, 0], [0, 0, 1]), "both"),
      "pocket-right": AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [1, 0, 0], [0, 0, 1]), "both"),
      grip: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, -1], [1, 0, 0]), "both"),
      mouth: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 1, 0], [1, 0, 0]), "both"),
      face: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, 1], [1, 0, 0]), "both"),
    },
    sites: {
      lid: upPoint,
      face: faceSite,
      mouth: upPoint,
      grip: backPoint,
      "wheel-left": leftPoint,
      "wheel-right": rightPoint,
      "pocket-left": leftPoint,
      "pocket-right": rightPoint,
    },
  });
  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses: {
      body: AutoMovieArchetypePart.use(surface),
      lid: AutoMovieArchetypePart.use(lid),
      wheelLeft: AutoMovieArchetypePart.use(wheelBlock),
      wheelRight: AutoMovieArchetypePart.use(wheelBlock),
    },
    joins: {
      lidOnBody: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "top"), AutoMovieArchetypePart.ref("lid", "base")),
      leftWheel: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "left"), AutoMovieArchetypePart.ref("wheelLeft", "base")),
      rightWheel: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "right"), AutoMovieArchetypePart.ref("wheelRight", "base")),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      lid: AutoMovieArchetypePart.ref("body", "lid"),
      face: AutoMovieArchetypePart.ref("body", "face"),
      mouth: AutoMovieArchetypePart.ref("body", "mouth"),
      grip: AutoMovieArchetypePart.ref("body", "grip"),
      "wheel-left": AutoMovieArchetypePart.ref("body", "wheel-left"),
      "wheel-right": AutoMovieArchetypePart.ref("body", "wheel-right"),
      "pocket-left": AutoMovieArchetypePart.ref("body", "pocket-left"),
      "pocket-right": AutoMovieArchetypePart.ref("body", "pocket-right"),
    },
    sites: {
      lid: AutoMovieArchetypePart.ref("body", "lid"),
      face: AutoMovieArchetypePart.ref("body", "face"),
      mouth: AutoMovieArchetypePart.ref("body", "mouth"),
      grip: AutoMovieArchetypePart.ref("body", "grip"),
      "wheel-left": AutoMovieArchetypePart.ref("body", "wheel-left"),
      "wheel-right": AutoMovieArchetypePart.ref("body", "wheel-right"),
      "pocket-left": AutoMovieArchetypePart.ref("body", "pocket-left"),
      "pocket-right": AutoMovieArchetypePart.ref("body", "pocket-right"),
    },
    totalKg: mass,
    ground: AutoMovieArchetypePart.ground({ stands: true }),
  });
}