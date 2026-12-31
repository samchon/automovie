import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
import type { AutoMovieArchetypeGate } from "../../../templates/architecture/AutoMovieArchetypeGate";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Private composition of Turnstile or speed gate cabinets with barrier arm and release channel. */
export function declareGatePart(input: AutoMovieArchetypeGate.IPartParams = {}): IAutoMoviePartAssembly {
  const width: M = input.width ?? 0.3;
  const height: M = input.height ?? 1.0;
  const length: M = input.length ?? 0.9;
  const barrier: M = input.barrier ?? 0.08;
  const arm: M = input.arm ?? 0.5;
  const passage: M = input.passage ?? 0.9;
  const mass: M = input.mass ?? 35;
  const matter = { material: "stainlessSteel", weight: { type: "allocated" as const, density: 8000 } };
  const cabinet = AutoMovieArchetypeBlock.part({ matter, width, height, depth: length });
  const barrierArm = AutoMovieArchetypeBlock.part({ matter, width: arm, height: barrier, depth: barrier, by: "back" });
  const front = AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, 1], [1, 0, 0]);
  const up = AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 1, 0], [1, 0, 0]);
  const sideL = AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [-1, 0, 0], [0, 0, 1]);
  const sideR = AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [1, 0, 0], [0, 0, 1]);
  const point = AutoMovieArchetypeContact.point({ frame: front, project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "center", z: "max" }) });
  const passageSite = AutoMovieArchetypeContact.way({ width: passage, depth: length, height, frame: front, project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "center", z: "max" }) });
  const topSite = AutoMovieArchetypeContact.top({ width, depth: length, frame: up, project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "max", z: "center" }) });
  const leftWingSite = AutoMovieArchetypeContact.pad({ width: length, depth: height, frame: sideL, project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "min", y: "center", z: "center" }) });
  const rightWingSite = AutoMovieArchetypeContact.pad({ width: length, depth: height, frame: sideR, project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "max", y: "center", z: "center" }) });
  const surface = AutoMovieArchetypePart.leaf({
    element: cabinet.element,
    ports: {
      ...cabinet.ports,
      passage: AutoMovieArchetypeLocalFrame.port(front, "both"),
      top: AutoMovieArchetypeLocalFrame.port(up, "both"),
      barrierArm: AutoMovieArchetypeLocalFrame.port(front, "both"),
      armBar: AutoMovieArchetypeLocalFrame.port(front, "both"),
      leftWing: AutoMovieArchetypeLocalFrame.port(sideL, "both"),
      rightWing: AutoMovieArchetypeLocalFrame.port(sideR, "both"),
    },
    sites: {
      passage: passageSite,
      top: topSite,
      barrierArm: point,
      armBar: point,
      leftWing: leftWingSite,
      rightWing: rightWingSite,
    },
  });
  return AutoMovieArchetypePart.assemble({
    base: "cabinet",
    uses: {
      cabinet: AutoMovieArchetypePart.use(surface),
      barrier: AutoMovieArchetypePart.use(barrierArm),
    },
    joins: { barrierOnCabinet: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("cabinet", "front"), AutoMovieArchetypePart.ref("barrier", "base")) },
    controls: { release: { channel: "release" } },
    ports: {
      base: AutoMovieArchetypePart.ref("cabinet", "base"),
      passage: AutoMovieArchetypePart.ref("cabinet", "passage"),
      top: AutoMovieArchetypePart.ref("cabinet", "top"),
      barrierArm: AutoMovieArchetypePart.ref("cabinet", "barrierArm"),
      armBar: AutoMovieArchetypePart.ref("cabinet", "armBar"),
      leftWing: AutoMovieArchetypePart.ref("cabinet", "leftWing"),
      rightWing: AutoMovieArchetypePart.ref("cabinet", "rightWing"),
    },
    sites: {
      passage: AutoMovieArchetypePart.ref("cabinet", "passage"),
      top: AutoMovieArchetypePart.ref("cabinet", "top"),
      barrierArm: AutoMovieArchetypePart.ref("cabinet", "barrierArm"),
      armBar: AutoMovieArchetypePart.ref("cabinet", "armBar"),
      leftWing: AutoMovieArchetypePart.ref("cabinet", "leftWing"),
      rightWing: AutoMovieArchetypePart.ref("cabinet", "rightWing"),
    },
    totalKg: mass,
    ground: AutoMovieArchetypePart.ground({ stands: true }),
  });
}