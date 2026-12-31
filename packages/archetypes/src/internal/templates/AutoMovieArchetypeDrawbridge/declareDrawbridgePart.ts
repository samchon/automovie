import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
import type { AutoMovieArchetypeDrawbridge } from "../../../templates/architecture/AutoMovieArchetypeDrawbridge";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Private composition of Hinged timber drawbridge deck with heel, toe and corner contacts. */
export function declareDrawbridgePart(input: AutoMovieArchetypeDrawbridge.IPartParams = {}): IAutoMoviePartAssembly {
  const length: M = input.length ?? 2.4;
  const width: M = input.width ?? 2.0;
  const plank: M = input.plank ?? 0.12;
  const raise: M = input.raise ?? 60;
  const mass: M = input.mass ?? 500;
  const matter = { material: "wood", weight: { type: "allocated" as const, density: 750 } };
  const deck = AutoMovieArchetypeBlock.part({ matter, width: length, height: plank, depth: width });
  const rig = AutoMovieArchetypePart.frame({
    base: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, -1, 0], [1, 0, 0]), "support"),
    heel: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 1, 0], [1, 0, 0]), "both"),
  });
  const point = AutoMovieArchetypeContact.point({
    frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, 1], [1, 0, 0]),
    project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "center", z: "max" }),
  });
  const heelSite = AutoMovieArchetypeContact.point({
    frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 1, 0], [1, 0, 0]),
    project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "min", z: "center" }),
  });
  const leftCornerSite = AutoMovieArchetypeContact.point({
    frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [-1, 0, 0], [0, 0, 1]),
    project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "min", y: "center", z: "center" }),
  });
  const rightCornerSite = AutoMovieArchetypeContact.point({
    frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [1, 0, 0], [0, 0, 1]),
    project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "max", y: "center", z: "center" }),
  });
  const top = AutoMovieArchetypeContact.top({
    width: length,
    depth: width,
    frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 1, 0], [1, 0, 0]),
    project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "max", z: "center" }),
  });
  const leaf = AutoMovieArchetypePart.leaf({
    element: deck.element,
    ports: {
      ...deck.ports,
      leaf: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, 1], [1, 0, 0]), "both"),
      top: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 1, 0], [1, 0, 0]), "both"),
      heel: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 1, 0], [1, 0, 0]), "both"),
      toe: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, 1], [1, 0, 0]), "both"),
      leftCorner: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [-1, 0, 0], [0, 0, 1]), "both"),
      rightCorner: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [1, 0, 0], [0, 0, 1]), "both"),
    },
    sites: {
      leaf: point,
      top,
      heel: heelSite,
      toe: point,
      leftCorner: leftCornerSite,
      rightCorner: rightCornerSite,
    },
  });
  return AutoMovieArchetypePart.assemble({
    base: "rig",
    uses: {
      rig: AutoMovieArchetypePart.use(rig),
      leaf: AutoMovieArchetypePart.use(leaf),
    },
    joins: {
      leaf: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("rig", "heel"), AutoMovieArchetypePart.ref("leaf", "heel"), [0, raise]),
    },
    controls: { leaf: { joint: "leaf" } },
    ports: {
      base: AutoMovieArchetypePart.ref("rig", "base"),
      leaf: AutoMovieArchetypePart.ref("leaf", "leaf"),
      top: AutoMovieArchetypePart.ref("leaf", "top"),
      heel: AutoMovieArchetypePart.ref("leaf", "heel"),
      toe: AutoMovieArchetypePart.ref("leaf", "toe"),
      leftCorner: AutoMovieArchetypePart.ref("leaf", "leftCorner"),
      rightCorner: AutoMovieArchetypePart.ref("leaf", "rightCorner"),
    },
    sites: {
      leaf: AutoMovieArchetypePart.ref("leaf", "leaf"),
      top: AutoMovieArchetypePart.ref("leaf", "top"),
      heel: AutoMovieArchetypePart.ref("leaf", "heel"),
      toe: AutoMovieArchetypePart.ref("leaf", "toe"),
      leftCorner: AutoMovieArchetypePart.ref("leaf", "leftCorner"),
      rightCorner: AutoMovieArchetypePart.ref("leaf", "rightCorner"),
    },
    totalKg: mass,
  });
}