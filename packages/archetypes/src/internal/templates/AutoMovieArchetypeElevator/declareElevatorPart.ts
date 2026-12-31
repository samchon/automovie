import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
import type { AutoMovieArchetypeElevator } from "../../../templates/architecture/AutoMovieArchetypeElevator";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Private composition of Elevator car and landing doors with interior and call contacts. */
export function declareElevatorPart(input: AutoMovieArchetypeElevator.IPartParams = {}): IAutoMoviePartAssembly {
  const width: M = input.width ?? 1.4;
  const depth: M = input.depth ?? 1.4;
  const door: M = input.door ?? 0.9;
  const height: M = input.height ?? 2.3;
  const doorHeight: M = input.doorHeight ?? 2.1;
  const mass: M = input.mass ?? 1200;
  const matter = { material: "stainlessSteel", weight: { type: "allocated" as const, density: 8000 } };
  const car = AutoMovieArchetypeBlock.part({ matter, width, height, depth });
  const doorLeaf = AutoMovieArchetypeBlock.part({ matter, width: door, height: doorHeight, depth: 0.04, by: "back" });
  const front = AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, 1], [1, 0, 0]);
  const rear = AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, -1], [1, 0, 0]);
  const insideSite = AutoMovieArchetypeContact.inside({ width, depth, frame: front, project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "center", z: "min" }) });
  const entranceSite = AutoMovieArchetypeContact.opening({ width: door, height: doorHeight, frame: front, project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "center", z: "max" }) });
  const callSite = AutoMovieArchetypeContact.point({ frame: front, project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "max", y: "center", z: "max" }) });
  const rearSite = AutoMovieArchetypeContact.opening({ width: door, height: doorHeight, frame: rear, project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "center", z: "min" }) });
  const surface = AutoMovieArchetypePart.leaf({
    element: car.element,
    ports: {
      ...car.ports,
      entrance: AutoMovieArchetypeLocalFrame.port(front, "both"),
      inside: AutoMovieArchetypeLocalFrame.port(front, "both"),
      call: AutoMovieArchetypeLocalFrame.port(front, "both"),
      rearEntrance: AutoMovieArchetypeLocalFrame.port(rear, "both"),
    },
    sites: { entrance: entranceSite, inside: insideSite, call: callSite, rearEntrance: rearSite },
  });
  return AutoMovieArchetypePart.assemble({
    base: "car",
    uses: {
      car: AutoMovieArchetypePart.use(surface),
      door: AutoMovieArchetypePart.use(doorLeaf),
    },
    joins: { doorOnCar: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("car", "front"), AutoMovieArchetypePart.ref("door", "base")) },
    ports: {
      base: AutoMovieArchetypePart.ref("car", "base"),
      entrance: AutoMovieArchetypePart.ref("car", "entrance"),
      inside: AutoMovieArchetypePart.ref("car", "inside"),
      call: AutoMovieArchetypePart.ref("car", "call"),
      rearEntrance: AutoMovieArchetypePart.ref("car", "rearEntrance"),
    },
    sites: {
      entrance: AutoMovieArchetypePart.ref("car", "entrance"),
      inside: AutoMovieArchetypePart.ref("car", "inside"),
      call: AutoMovieArchetypePart.ref("car", "call"),
      rearEntrance: AutoMovieArchetypePart.ref("car", "rearEntrance"),
    },
    totalKg: mass,
  });
}