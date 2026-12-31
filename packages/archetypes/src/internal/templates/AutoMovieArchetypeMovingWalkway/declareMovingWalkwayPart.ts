import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeBar } from "../../../primitives/shapes/AutoMovieArchetypeBar";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
import type { AutoMovieArchetypeMovingWalkway } from "../../../templates/architecture/AutoMovieArchetypeMovingWalkway";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Private composition of Horizontal moving walkway with landings, band, handrails and run channel. */
export function declareMovingWalkwayPart(input: AutoMovieArchetypeMovingWalkway.IPartParams = {}): IAutoMoviePartAssembly {
  const length: M = input.length ?? 8;
  const width: M = input.width ?? 1;
  const handrail: M = input.handrail ?? 0.9;
  const mass: M = input.mass ?? 1500;
  const matter = { material: "steel", weight: { type: "allocated" as const, density: 7850 } };
  const bed = AutoMovieArchetypeBlock.part({ matter, width, height: 0.1, depth: length });
  const rail = AutoMovieArchetypeBar.straight({ matter, length, radius: 0.04 });
  const up = AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 1, 0], [1, 0, 0]);
  const front = AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, 1], [1, 0, 0]);
  const back = AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, -1], [1, 0, 0]);
  const leftFrame = AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [-1, 0, 0], [0, 0, 1]);
  const rightFrame = AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [1, 0, 0], [0, 0, 1]);
  const bandSite = AutoMovieArchetypeContact.pad({ width, depth: length, frame: up, project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "max", z: "center" }) });
  const entrySite = AutoMovieArchetypeContact.pad({ width, depth: handrail, frame: front, project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "max", z: "max" }) });
  const exitSite = AutoMovieArchetypeContact.pad({ width, depth: handrail, frame: back, project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "max", z: "min" }) });
  const leftSite = AutoMovieArchetypeContact.grip({ length, radius: 0.04, frame: leftFrame, project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "min", y: "max", z: "center" }) });
  const rightSite = AutoMovieArchetypeContact.grip({ length, radius: 0.04, frame: rightFrame, project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "max", y: "max", z: "center" }) });
  const surface = AutoMovieArchetypePart.leaf({
    element: bed.element,
    ports: {
      ...bed.ports,
      entryLanding: AutoMovieArchetypeLocalFrame.port(front, "both"),
      exitLanding: AutoMovieArchetypeLocalFrame.port(back, "both"),
      band: AutoMovieArchetypeLocalFrame.port(up, "both"),
      leftHandrail: AutoMovieArchetypeLocalFrame.port(leftFrame, "both"),
      rightHandrail: AutoMovieArchetypeLocalFrame.port(rightFrame, "both"),
    },
    sites: { entryLanding: entrySite, exitLanding: exitSite, band: bandSite, leftHandrail: leftSite, rightHandrail: rightSite },
  });
  return AutoMovieArchetypePart.assemble({
    base: "bed",
    uses: {
      bed: AutoMovieArchetypePart.use(surface),
      leftRail: AutoMovieArchetypePart.use(rail),
      rightRail: AutoMovieArchetypePart.use(rail),
    },
    joins: {
      leftRail: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("bed", "leftHandrail"), AutoMovieArchetypePart.ref("leftRail", "base")),
      rightRail: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("bed", "rightHandrail"), AutoMovieArchetypePart.ref("rightRail", "base")),
    },
    controls: { run: { channel: "run" } },
    ports: {
      base: AutoMovieArchetypePart.ref("bed", "base"),
      entryLanding: AutoMovieArchetypePart.ref("bed", "entryLanding"),
      exitLanding: AutoMovieArchetypePart.ref("bed", "exitLanding"),
      band: AutoMovieArchetypePart.ref("bed", "band"),
      leftHandrail: AutoMovieArchetypePart.ref("bed", "leftHandrail"),
      rightHandrail: AutoMovieArchetypePart.ref("bed", "rightHandrail"),
    },
    sites: {
      entryLanding: AutoMovieArchetypePart.ref("bed", "entryLanding"),
      exitLanding: AutoMovieArchetypePart.ref("bed", "exitLanding"),
      band: AutoMovieArchetypePart.ref("bed", "band"),
      leftHandrail: AutoMovieArchetypePart.ref("bed", "leftHandrail"),
      rightHandrail: AutoMovieArchetypePart.ref("bed", "rightHandrail"),
    },
    totalKg: mass,
    ground: AutoMovieArchetypePart.ground({ stands: true }),
  });
}