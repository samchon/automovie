import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
import type { AutoMovieArchetypeMicrowave } from "../../../templates/architecture/AutoMovieArchetypeMicrowave";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Private composition of Microwave cabinet with hinged-door contacts, cavity and keypad sites. */
export function declareMicrowavePart(input: AutoMovieArchetypeMicrowave.IPartParams = {}): IAutoMoviePartAssembly {
  const width: M = input.width ?? 0.5;
  const height: M = input.height ?? 0.3;
  const depth: M = input.depth ?? 0.35;
  const cavityWidth: M = input.cavityWidth ?? 0.4;
  const cavityHeight: M = input.cavityHeight ?? 0.2;
  const cavityDepth: M = input.cavityDepth ?? 0.3;
  const mass: M = input.mass ?? 12;
  const matter = { material: "stainlessSteel", weight: { type: "allocated" as const, density: 8000 } };
  const cabinet = AutoMovieArchetypeBlock.part({ matter, width, height, depth });
  const door = AutoMovieArchetypeBlock.part({ matter, width, height: cavityHeight, depth: 0.03, by: "back" });
  const front = AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, 1], [1, 0, 0]);
  const up = AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 1, 0], [1, 0, 0]);
  const point = AutoMovieArchetypeContact.point({ frame: front, project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "center", z: "max" }) });
  const inside = AutoMovieArchetypeContact.inside({ width: cavityWidth, depth: cavityDepth, frame: front, project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "center", z: "max" }) });
  const mouth = AutoMovieArchetypeContact.opening({ width: cavityWidth, height: cavityHeight, frame: front, project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "center", z: "max" }) });
  const top = AutoMovieArchetypeContact.top({ width, depth, frame: up, project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "max", z: "center" }) });
  const keys = Array.from({ length: 10 }, (_, index) => [String(index), point] as const);
  const surface = AutoMovieArchetypePart.leaf({
    element: cabinet.element,
    ports: {
      ...cabinet.ports,
      door: AutoMovieArchetypeLocalFrame.port(front, "both"),
      doorGrip: AutoMovieArchetypeLocalFrame.port(front, "both"),
      inside: AutoMovieArchetypeLocalFrame.port(front, "both"),
      top: AutoMovieArchetypeLocalFrame.port(up, "both"),
      mouth: AutoMovieArchetypeLocalFrame.port(front, "both"),
    },
    sites: {
      door: point,
      doorGrip: point,
      inside,
      top,
      mouth,
      ...Object.fromEntries(keys.map(([key, site]) => [`key${key}`, site])),
    },
  });
  return AutoMovieArchetypePart.assemble({
    base: "cabinet",
    uses: {
      cabinet: AutoMovieArchetypePart.use(surface),
      door: AutoMovieArchetypePart.use(door),
    },
    joins: { doorOnCabinet: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("cabinet", "door"), AutoMovieArchetypePart.ref("door", "base")) },
    ports: {
      base: AutoMovieArchetypePart.ref("cabinet", "base"),
      door: AutoMovieArchetypePart.ref("cabinet", "door"),
      doorGrip: AutoMovieArchetypePart.ref("cabinet", "doorGrip"),
      inside: AutoMovieArchetypePart.ref("cabinet", "inside"),
      top: AutoMovieArchetypePart.ref("cabinet", "top"),
      mouth: AutoMovieArchetypePart.ref("cabinet", "mouth"),
    },
    sites: {
      door: AutoMovieArchetypePart.ref("cabinet", "door"),
      doorGrip: AutoMovieArchetypePart.ref("cabinet", "doorGrip"),
      inside: AutoMovieArchetypePart.ref("cabinet", "inside"),
      top: AutoMovieArchetypePart.ref("cabinet", "top"),
      ...Object.fromEntries(keys.map(([key]) => [`key${key}`, AutoMovieArchetypePart.ref("cabinet", `key${key}`)])),
    },
    totalKg: mass,
  });
}