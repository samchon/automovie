import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
import type { AutoMovieArchetypeOverheadBin } from "../../../templates/architecture/AutoMovieArchetypeOverheadBin";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Private composition of Overhead luggage bin with shell, lifting door and latch contacts. */
export function declareOverheadBinPart(input: AutoMovieArchetypeOverheadBin.IPartParams = {}): IAutoMoviePartAssembly {
  const width: M = input.width ?? 0.55;
  const height: M = input.height ?? 0.35;
  const depth: M = input.depth ?? 0.4;
  const wall: M = input.wall ?? 0.02;
  const mass: M = input.mass ?? 12;
  const matter = { material: "plastic", weight: { type: "allocated" as const, density: 1100 } };
  const shell = AutoMovieArchetypeBlock.part({ matter, width, height, depth });
  const door = AutoMovieArchetypeBlock.part({ matter, width, height, depth: wall, by: "back" });
  const front = AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, 1], [1, 0, 0]);
  const leftFrame = AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [-1, 0, 0], [0, 0, 1]);
  const back = AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, -1], [1, 0, 0]);
  const down = AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, -1, 0], [1, 0, 0]);
  const hingeSite = AutoMovieArchetypeContact.edge({ length: width, frame: leftFrame, project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "min", y: "max", z: "max" }) });
  const latchSite = AutoMovieArchetypeContact.point({ frame: down, project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "center", z: "max" }) });
  const mouthSite = AutoMovieArchetypeContact.opening({ width, height, depth, frame: front, project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "center", z: "max" }) });
  const insideSite = AutoMovieArchetypeContact.rest({ width, depth, frame: back, project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "min", z: "center" }) });
  const surface = AutoMovieArchetypePart.leaf({
    element: shell.element,
    ports: {
      ...shell.ports,
      doorHinge: AutoMovieArchetypeLocalFrame.port(leftFrame, "both"),
      latch: AutoMovieArchetypeLocalFrame.port(down, "both"),
      mouth: AutoMovieArchetypeLocalFrame.port(front, "both"),
      inside: AutoMovieArchetypeLocalFrame.port(back, "both"),
    },
    sites: { doorHinge: hingeSite, latch: latchSite, mouth: mouthSite, inside: insideSite },
  });
  return AutoMovieArchetypePart.assemble({
    base: "shell",
    uses: {
      shell: AutoMovieArchetypePart.use(surface),
      door: AutoMovieArchetypePart.use(door),
    },
    joins: { doorOnShell: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("shell", "mouth"), AutoMovieArchetypePart.ref("door", "base")) },
    ports: {
      base: AutoMovieArchetypePart.ref("shell", "base"),
      doorHinge: AutoMovieArchetypePart.ref("shell", "doorHinge"),
      latch: AutoMovieArchetypePart.ref("shell", "latch"),
      mouth: AutoMovieArchetypePart.ref("shell", "mouth"),
      inside: AutoMovieArchetypePart.ref("shell", "inside"),
    },
    sites: {
      doorHinge: AutoMovieArchetypePart.ref("shell", "doorHinge"),
      latch: AutoMovieArchetypePart.ref("shell", "latch"),
      mouth: AutoMovieArchetypePart.ref("shell", "mouth"),
      inside: AutoMovieArchetypePart.ref("shell", "inside"),
    },
    totalKg: mass,
  });
}