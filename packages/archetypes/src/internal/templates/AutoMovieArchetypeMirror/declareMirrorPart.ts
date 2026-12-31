import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
import { AutoMovieArchetypeOutline } from "../../../primitives/shapes/AutoMovieArchetypeOutline";
import { AutoMovieArchetypePlate } from "../../../primitives/shapes/AutoMovieArchetypePlate";
import type { AutoMovieArchetypeMirror } from "../../../templates/architecture/AutoMovieArchetypeMirror";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Private composition of Wall or cheval mirror with frame, glass face and tilt site. */
export function declareMirrorPart(input: AutoMovieArchetypeMirror.IPartParams = {}): IAutoMoviePartAssembly {
  const width: M = input.width ?? 0.6;
  const height: M = input.height ?? 1.2;
  const depth: M = input.depth ?? 0.03;
  const glass: M = input.glass ?? 0.004;
  const mass: M = input.mass ?? 8;
  const frameMatter = { material: "wood", weight: { type: "allocated" as const, density: 750 } };
  const glassMatter = { material: "glass", weight: { type: "allocated" as const, density: 2500 } };
  const frame = AutoMovieArchetypeBlock.part({ matter: frameMatter, width, height, depth });
  const pane = AutoMovieArchetypePlate.part({ matter: glassMatter, outline: AutoMovieArchetypeOutline.rectangle({ width, height }), thickness: glass, by: "back" });
  const front = AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, 1], [1, 0, 0]);
  const up = AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 1, 0], [1, 0, 0]);
  const faceSite = AutoMovieArchetypeContact.face({ width, depth: height, frame: front, project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "center", z: "max" }) });
  const tiltSite = AutoMovieArchetypeContact.point({ frame: up, project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "min", z: "center" }) });
  const leaf = AutoMovieArchetypePart.leaf({
    element: frame.element,
    ports: { ...frame.ports, face: AutoMovieArchetypeLocalFrame.port(front, "both"), tilt: AutoMovieArchetypeLocalFrame.port(up, "both") },
    sites: { face: faceSite, tilt: tiltSite },
  });
  return AutoMovieArchetypePart.assemble({
    base: "frame",
    uses: {
      frame: AutoMovieArchetypePart.use(leaf),
      pane: AutoMovieArchetypePart.use(pane),
    },
    joins: { paneOnFrame: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "front"), AutoMovieArchetypePart.ref("pane", "base")) },
    ports: {
      base: AutoMovieArchetypePart.ref("frame", "base"),
      face: AutoMovieArchetypePart.ref("frame", "face"),
      tilt: AutoMovieArchetypePart.ref("frame", "tilt"),
    },
    sites: {
      face: AutoMovieArchetypePart.ref("frame", "face"),
      tilt: AutoMovieArchetypePart.ref("frame", "tilt"),
    },
    totalKg: mass,
  });
}