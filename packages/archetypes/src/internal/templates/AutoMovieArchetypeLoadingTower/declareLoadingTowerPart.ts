import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
import type { AutoMovieArchetypeLoadingTower } from "../../../templates/architecture/AutoMovieArchetypeLoadingTower";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Private composition of Wheeled loading tower with platform, boarding and gangway. */
export function declareLoadingTowerPart(input: AutoMovieArchetypeLoadingTower.IPartParams = {}): IAutoMoviePartAssembly {
  const width: M = input.width ?? 0.8;
  const depth: M = input.depth ?? 0.6;
  const thickness: M = input.thickness ?? 0.04;
  const gangwayDepth: M = input.gangwayDepth ?? 0.8;
  const doorWidth: M = input.doorWidth ?? 0.6;
  const doorHeight: M = input.doorHeight ?? 1.0;
  const mass: M = input.mass ?? 300;
  const matter = { material: "wood", weight: { type: "allocated" as const, density: 750 } };
  const platform = AutoMovieArchetypeBlock.part({ matter, width, height: thickness, depth });
  const gangway = AutoMovieArchetypeBlock.part({ matter, width, height: thickness, depth: gangwayDepth, by: "back" });
  const door = AutoMovieArchetypeBlock.part({ matter, width: doorWidth, height: doorHeight, depth: thickness, by: "back" });
  const up = AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 1, 0], [1, 0, 0]);
  const front = AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, 1], [1, 0, 0]);
  const back = AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, -1], [1, 0, 0]);
  const topSite = AutoMovieArchetypeContact.pad({ width, depth, frame: up, project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "max", z: "center" }) });
  const frontSite = AutoMovieArchetypeContact.pad({ width: doorWidth, depth: doorHeight, frame: front, project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "center", z: "max" }) });
  const backSite = AutoMovieArchetypeContact.pad({ width, depth: gangwayDepth, frame: back, project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "min", z: "min" }) });
  const platformLeaf = AutoMovieArchetypePart.leaf({
    element: platform.element,
    ports: {
      ...platform.ports,
      boarding: AutoMovieArchetypeLocalFrame.port(back, "both"),
      platform: AutoMovieArchetypeLocalFrame.port(up, "both"),
      gangway: AutoMovieArchetypeLocalFrame.port(back, "both"),
      door: AutoMovieArchetypeLocalFrame.port(front, "both"),
    },
    sites: { boarding: backSite, platform: topSite, gangway: backSite, door: frontSite },
  });
  return AutoMovieArchetypePart.assemble({
    base: "platform",
    uses: {
      platform: AutoMovieArchetypePart.use(platformLeaf),
      gangway: AutoMovieArchetypePart.use(gangway),
      door: AutoMovieArchetypePart.use(door),
    },
    joins: {
      gangwayOnPlatform: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("platform", "gangway"), AutoMovieArchetypePart.ref("gangway", "base")),
      doorOnPlatform: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("platform", "door"), AutoMovieArchetypePart.ref("door", "base")),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("platform", "base"),
      boarding: AutoMovieArchetypePart.ref("platform", "boarding"),
      platform: AutoMovieArchetypePart.ref("platform", "platform"),
      gangway: AutoMovieArchetypePart.ref("platform", "gangway"),
      door: AutoMovieArchetypePart.ref("platform", "door"),
    },
    sites: {
      boarding: AutoMovieArchetypePart.ref("platform", "boarding"),
      platform: AutoMovieArchetypePart.ref("platform", "platform"),
      gangway: AutoMovieArchetypePart.ref("platform", "gangway"),
      door: AutoMovieArchetypePart.ref("platform", "door"),
    },
    totalKg: mass,
    ground: AutoMovieArchetypePart.ground({ stands: true }),
  });
}