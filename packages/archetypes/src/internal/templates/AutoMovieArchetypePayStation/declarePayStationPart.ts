import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
import type { AutoMovieArchetypePayStation } from "../../../templates/architecture/AutoMovieArchetypePayStation";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Private composition of Parking pay station cabinet with display and payment interfaces. */
export function declarePayStationPart(input: AutoMovieArchetypePayStation.IPartParams = {}): IAutoMoviePartAssembly {
  const width: M = input.width ?? 0.35;
  const height: M = input.height ?? 1.4;
  const depth: M = input.depth ?? 0.4;
  const mass: M = input.mass ?? 180;
  const matter = { material: "steel", weight: { type: "allocated" as const, density: 7850 } };
  const cabinet = AutoMovieArchetypeBlock.part({ matter, width, height, depth });
  const display = AutoMovieArchetypeBlock.part({ matter, width: 0.2, height: 0.15, depth: 0.02, by: "back" });
  const front = AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, 1], [1, 0, 0]);
  const sideFrame = AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [-1, 0, 0], [0, 0, 1]);
  const faceSite = AutoMovieArchetypeContact.face({ width, depth: height, frame: front, project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "center", z: "max" }) });
  const sideSite = AutoMovieArchetypeContact.face({ width: depth, depth: height, frame: sideFrame, project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "min", y: "center", z: "center" }) });
  const buttonSite = AutoMovieArchetypeContact.point({ frame: front, project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "max", y: "center", z: "max" }) });
  const slotSite = AutoMovieArchetypeContact.opening({ width: 0.04, height: 0.01, frame: front, project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "max", z: "max" }) });
  const surface = AutoMovieArchetypePart.leaf({
    element: cabinet.element,
    ports: {
      ...cabinet.ports,
      front: AutoMovieArchetypeLocalFrame.port(front, "both"),
      side: AutoMovieArchetypeLocalFrame.port(sideFrame, "both"),
      face: AutoMovieArchetypeLocalFrame.port(front, "both"),
      button: AutoMovieArchetypeLocalFrame.port(front, "both"),
      slot: AutoMovieArchetypeLocalFrame.port(front, "both"),
    },
    sites: {
      front: faceSite,
      side: sideSite,
      face: faceSite,
      button: buttonSite,
      slot: slotSite,
      card: buttonSite,
      cash: buttonSite,
      receipt: buttonSite,
    },
  });
  return AutoMovieArchetypePart.assemble({
    base: "cabinet",
    uses: {
      cabinet: AutoMovieArchetypePart.use(surface),
      display: AutoMovieArchetypePart.use(display),
    },
    joins: { displayOnCabinet: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("cabinet", "front"), AutoMovieArchetypePart.ref("display", "base")) },
    ports: {
      base: AutoMovieArchetypePart.ref("cabinet", "base"),
      front: AutoMovieArchetypePart.ref("cabinet", "front"),
      side: AutoMovieArchetypePart.ref("cabinet", "side"),
      face: AutoMovieArchetypePart.ref("cabinet", "face"),
      button: AutoMovieArchetypePart.ref("cabinet", "button"),
      slot: AutoMovieArchetypePart.ref("cabinet", "slot"),
    },
    sites: {
      front: AutoMovieArchetypePart.ref("cabinet", "front"),
      side: AutoMovieArchetypePart.ref("cabinet", "side"),
      face: AutoMovieArchetypePart.ref("cabinet", "face"),
      button: AutoMovieArchetypePart.ref("cabinet", "button"),
      slot: AutoMovieArchetypePart.ref("cabinet", "slot"),
      card: AutoMovieArchetypePart.ref("cabinet", "card"),
      cash: AutoMovieArchetypePart.ref("cabinet", "cash"),
      receipt: AutoMovieArchetypePart.ref("cabinet", "receipt"),
    },
    totalKg: mass,
    ground: AutoMovieArchetypePart.ground({ stands: true }),
  });
}