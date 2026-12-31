import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeBar } from "../../../primitives/shapes/AutoMovieArchetypeBar";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
import type { AutoMovieArchetypeEscalator } from "../../../templates/architecture/AutoMovieArchetypeEscalator";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Private composition of Escalator truss, landings, rails and run channel. */
export function declareEscalatorPart(input: AutoMovieArchetypeEscalator.IPartParams = {}): IAutoMoviePartAssembly {
  const rise: M = input.rise ?? 4;
  const landing: M = input.landing ?? 1;
  const railDiameter: M = input.railDiameter ?? 0.08;
  const mass: M = input.mass ?? 7500;
  const matter = { material: "steel", weight: { type: "allocated" as const, density: 7850 } };
  const truss = AutoMovieArchetypeBlock.part({ matter, width: landing, height: rise, depth: landing });
  const rail = AutoMovieArchetypeBar.straight({ matter, length: rise, radius: railDiameter });
  const landingSite = AutoMovieArchetypeContact.pad({
    width: landing,
    depth: landing,
    frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 1, 0], [1, 0, 0]),
    project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "min", z: "center" }),
  });
  const curveSite = AutoMovieArchetypeContact.edge({
    length: landing,
    frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 1, 0], [1, 0, 0]),
    project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "max", z: "center" }),
  });
  const leftGripSite = AutoMovieArchetypeContact.grip({
    length: rise,
    radius: railDiameter,
    frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [-1, 0, 0], [0, 0, 1]),
    project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "min", y: "center", z: "center" }),
  });
  const rightGripSite = AutoMovieArchetypeContact.grip({
    length: rise,
    radius: railDiameter,
    frame: AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [1, 0, 0], [0, 0, 1]),
    project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "max", y: "center", z: "center" }),
  });
  const body = AutoMovieArchetypePart.leaf({
    element: truss.element,
    ports: {
      ...truss.ports,
      lowerLanding: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, -1, 0], [1, 0, 0]), "both"),
      upperLanding: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 1, 0], [1, 0, 0]), "both"),
      leftHandrail: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [-1, 0, 0], [0, 0, 1]), "both"),
      rightHandrail: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [1, 0, 0], [0, 0, 1]), "both"),
    },
    sites: {
      lowerLanding: landingSite,
      upperLanding: landingSite,
      leftHandrail: leftGripSite,
      rightHandrail: rightGripSite,
      lowerCurve: curveSite,
      inclineFoot: curveSite,
      inclineHead: curveSite,
      upperCurve: curveSite,
    },
  });
  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses: {
      body: AutoMovieArchetypePart.use(body),
      leftRail: AutoMovieArchetypePart.use(rail),
      rightRail: AutoMovieArchetypePart.use(rail),
    },
    joins: {
      leftRail: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "leftHandrail"), AutoMovieArchetypePart.ref("leftRail", "base")),
      rightRail: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "rightHandrail"), AutoMovieArchetypePart.ref("rightRail", "base")),
    },
    controls: { run: { channel: "run" } },
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      lowerLanding: AutoMovieArchetypePart.ref("body", "lowerLanding"),
      upperLanding: AutoMovieArchetypePart.ref("body", "upperLanding"),
      leftHandrail: AutoMovieArchetypePart.ref("body", "leftHandrail"),
      rightHandrail: AutoMovieArchetypePart.ref("body", "rightHandrail"),
    },
    sites: {
      lowerLanding: AutoMovieArchetypePart.ref("body", "lowerLanding"),
      upperLanding: AutoMovieArchetypePart.ref("body", "upperLanding"),
      leftHandrail: AutoMovieArchetypePart.ref("body", "leftHandrail"),
      rightHandrail: AutoMovieArchetypePart.ref("body", "rightHandrail"),
      lowerCurve: AutoMovieArchetypePart.ref("body", "lowerCurve"),
      inclineFoot: AutoMovieArchetypePart.ref("body", "inclineFoot"),
      inclineHead: AutoMovieArchetypePart.ref("body", "inclineHead"),
      upperCurve: AutoMovieArchetypePart.ref("body", "upperCurve"),
    },
    totalKg: mass,
    ground: AutoMovieArchetypePart.ground({ stands: true }),
  });
}