import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeOutline } from "../../../primitives/shapes/AutoMovieArchetypeOutline";
import { AutoMovieArchetypePlate } from "../../../primitives/shapes/AutoMovieArchetypePlate";
import type { AutoMovieArchetypeFloorHazardPatch } from "../../../templates/architecture/AutoMovieArchetypeFloorHazardPatch";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Private composition of Floor hazard patch or wet floor marker with edge and center contacts. */
export function declareFloorHazardPatchPart(input: AutoMovieArchetypeFloorHazardPatch.IPartParams = {}): IAutoMoviePartAssembly {
  const width: M = input.width ?? 0.6;
  const height: M = input.height ?? 0.8;
  const thickness: M = input.thickness ?? 0.004;
  const mass: M = input.mass ?? 1;
  const matter = { material: "plastic", weight: { type: "allocated" as const, density: 1000 } };
  const sheet = AutoMovieArchetypePlate.part({
    matter,
    outline: AutoMovieArchetypeOutline.rectangle({ width, height, corner: 0.04 }),
    thickness,
    by: "back",
  });
  const perimeter = AutoMovieArchetypeContact.edge({
    length: width,
    frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 1, 0], [1, 0, 0]),
    project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "center", z: "max" }),
  });
  const center = AutoMovieArchetypeContact.top({
    width: 0.2,
    depth: 0.2,
    frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 1, 0], [1, 0, 0]),
    project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "center", z: "max" }),
  });
  const grip = AutoMovieArchetypeContact.grip({
    length: width,
    radius: thickness,
    frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 1, 0], [1, 0, 0]),
    project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "max", z: "center" }),
  });
  const body = AutoMovieArchetypePart.leaf({
    element: sheet.element,
    ports: {
      ...sheet.ports,
      center: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 1, 0], [1, 0, 0]), "both"),
      perimeter: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 1, 0], [0, 1, 0], [1, 0, 0]), "both"),
      signGrip: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 1, 0], [0, 1, 0], [1, 0, 0]), "both"),
    },
    sites: {
      perimeter,
      center,
      signGrip: grip,
      frontFold: perimeter,
      backFold: perimeter,
    },
  });
  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses: { body: AutoMovieArchetypePart.use(body) },
    joins: {},
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      center: AutoMovieArchetypePart.ref("body", "center"),
      perimeter: AutoMovieArchetypePart.ref("body", "perimeter"),
      signGrip: AutoMovieArchetypePart.ref("body", "signGrip"),
    },
    sites: {
      perimeter: AutoMovieArchetypePart.ref("body", "perimeter"),
      center: AutoMovieArchetypePart.ref("body", "center"),
      signGrip: AutoMovieArchetypePart.ref("body", "signGrip"),
      frontFold: AutoMovieArchetypePart.ref("body", "frontFold"),
      backFold: AutoMovieArchetypePart.ref("body", "backFold"),
    },
    totalKg: mass,
  });
}