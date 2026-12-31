import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
import type { AutoMovieArchetypeAtm } from "../../../templates/architecture/AutoMovieArchetypeAtm";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Private composition of Cash machine cabinet with screen and service sites. */
export function declareAtmPart(input: AutoMovieArchetypeAtm.IPartParams = {}): IAutoMoviePartAssembly {
  const width: M = input.width ?? 0.8;
  const height: M = input.height ?? 1.5;
  const depth: M = input.depth ?? 0.7;
  const mass: M = input.mass ?? 600;
  const matter = { material: "steel", weight: { type: "allocated" as const, density: 7850 } };
  const cabinet = AutoMovieArchetypeBlock.part({ matter, width, height, depth });
  const screen = AutoMovieArchetypeBlock.part({ matter: { material: "glass", weight: { type: "allocated" as const, density: 2500 } }, width: 0.4, height: 0.3, depth: 0.03, by: "back" });
  const point = AutoMovieArchetypeContact.point({
    frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, 1], [1, 0, 0]),
    project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "center", z: "max" }),
  });
  const faceSite = AutoMovieArchetypeContact.face({
    width,
    depth,
    frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, 1], [1, 0, 0]),
    project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "center", z: "max" }),
  });
  const sideSite = AutoMovieArchetypeContact.face({
    width: depth,
    depth: height,
    frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [-1, 0, 0], [0, 0, 1]),
    project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "min", y: "center", z: "center" }),
  });
  const surface = AutoMovieArchetypePart.leaf({
    element: cabinet.element,
    ports: { ...cabinet.ports, face: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, 1], [1, 0, 0]), "both") },
    sites: {
      cardReader: point,
      cash: point,
      receipt: point,
      front: faceSite,
      face: faceSite,
      side: sideSite,
    },
  });
  return AutoMovieArchetypePart.assemble({
    base: "cabinet",
    uses: {
      cabinet: AutoMovieArchetypePart.use(surface),
      screen: AutoMovieArchetypePart.use(screen),
    },
    joins: { screenOnFront: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("cabinet", "front"), AutoMovieArchetypePart.ref("screen", "base")) },
    ports: {
      base: AutoMovieArchetypePart.ref("cabinet", "base"),
      front: AutoMovieArchetypePart.ref("cabinet", "front"),
      side: AutoMovieArchetypePart.ref("cabinet", "right"),
      face: AutoMovieArchetypePart.ref("cabinet", "face"),
      screen: AutoMovieArchetypePart.ref("screen", "base"),
    },
    sites: {
      cardReader: AutoMovieArchetypePart.ref("cabinet", "cardReader"),
      cash: AutoMovieArchetypePart.ref("cabinet", "cash"),
      receipt: AutoMovieArchetypePart.ref("cabinet", "receipt"),
      front: AutoMovieArchetypePart.ref("cabinet", "front"),
      side: AutoMovieArchetypePart.ref("cabinet", "side"),
      face: AutoMovieArchetypePart.ref("cabinet", "face"),
    },
    totalKg: mass,
    ground: AutoMovieArchetypePart.ground({ stands: true }),
  });
}