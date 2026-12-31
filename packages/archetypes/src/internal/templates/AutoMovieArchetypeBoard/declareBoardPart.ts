import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeOutline } from "../../../primitives/shapes/AutoMovieArchetypeOutline";
import { AutoMovieArchetypePlate } from "../../../primitives/shapes/AutoMovieArchetypePlate";
import type { AutoMovieArchetypeBoard } from "../../../templates/architecture/AutoMovieArchetypeBoard";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Private composition of Mounted marker board with writing face, tray edge and top. */
export function declareBoardPart(input: AutoMovieArchetypeBoard.IPartParams = {}): IAutoMoviePartAssembly {
  const width: M = input.width ?? 0.9;
  const height: M = input.height ?? 1.2;
  const depth: M = input.depth ?? 0.04;
  const mass: M = input.mass ?? 12;
  const matter = { material: "plastic", weight: { type: "allocated" as const, density: 1100 } };
  const plate = AutoMovieArchetypePlate.part({ matter, outline: AutoMovieArchetypeOutline.rectangle({ width, height }), thickness: depth, by: "back" });
  const face = AutoMovieArchetypeContact.face({
    width,
    depth: height,
    frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, 1], [1, 0, 0]),
    project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "center", z: "max" }),
  });
  const top = AutoMovieArchetypeContact.edge({
    length: width,
    frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 1, 0], [1, 0, 0]),
    project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "max", z: "center" }),
  });
  const surface = AutoMovieArchetypePart.leaf({
    element: plate.element,
    ports: {
      ...plate.ports,
      top: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 1, 0], [1, 0, 0]), "both"),
      tray: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, -1, 0], [1, 0, 0]), "both"),
    },
    sites: { face, top },
  });
  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses: { body: AutoMovieArchetypePart.use(surface) },
    joins: {},
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      face: AutoMovieArchetypePart.ref("body", "front"),
      top: AutoMovieArchetypePart.ref("body", "top"),
      tray: AutoMovieArchetypePart.ref("body", "tray"),
    },
    sites: {
      face: AutoMovieArchetypePart.ref("body", "face"),
      top: AutoMovieArchetypePart.ref("body", "top"),
    },
    totalKg: mass,
  });
}