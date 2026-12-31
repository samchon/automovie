import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
import type { AutoMovieArchetypeKitchenSink } from "../../../templates/architecture/AutoMovieArchetypeKitchenSink";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Private composition of Kitchen sink cabinet, worktop, mixer and optional pouring channel. */
export function declareKitchenSinkPart(input: AutoMovieArchetypeKitchenSink.IPartParams = {}): IAutoMoviePartAssembly {
  const width: M = input.width ?? 0.6;
  const depth: M = input.depth ?? 0.55;
  const height: M = input.height ?? 0.9;
  const worktop: M = input.worktop ?? 0.04;
  const bowlWidth: M = input.bowlWidth ?? 0.48;
  const bowlLength: M = input.bowlLength ?? 0.38;
  const tapHeight: M = input.tapHeight ?? 0.16;
  const mass: M = input.mass ?? 60;
  const cabinetMatter = { material: "wood", weight: { type: "allocated" as const, density: 750 } };
  const metalMatter = { material: "stainlessSteel", weight: { type: "allocated" as const, density: 8000 } };
  const cabinet = AutoMovieArchetypeBlock.part({ matter: cabinetMatter, width, height, depth });
  const top = AutoMovieArchetypeBlock.part({ matter: metalMatter, width, height: worktop, depth });
  const tap = AutoMovieArchetypeBlock.part({ matter: metalMatter, width: 0.04, height: tapHeight, depth: 0.04 });
  const up = AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 1, 0], [1, 0, 0]);
  const front = AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, 1], [1, 0, 0]);
  const edge = AutoMovieArchetypeContact.ledge({ length: width, thickness: worktop, frame: front, project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "max", z: "max" }) });
  const bowl = AutoMovieArchetypeContact.pad({ width: bowlWidth, depth: bowlLength, frame: up, project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "max", z: "center" }) });
  const point = AutoMovieArchetypeContact.point({ frame: up, project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "max", z: "min" }) });
  const mouth = AutoMovieArchetypeContact.mouth({ radius: 0.02, frame: front, project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "center", z: "max" }) });
  const cabinetLeaf = AutoMovieArchetypePart.leaf({
    element: cabinet.element,
    ports: {
      ...cabinet.ports,
      edge: AutoMovieArchetypeLocalFrame.port(front, "both"),
      bowl: AutoMovieArchetypeLocalFrame.port(up, "both"),
      tap: AutoMovieArchetypeLocalFrame.port(up, "both"),
      lift: AutoMovieArchetypeLocalFrame.port(up, "both"),
      mouth: AutoMovieArchetypeLocalFrame.port(front, "both"),
    },
    sites: { edge, bowl, tap: point, lift: point, mouth },
  });
  return AutoMovieArchetypePart.assemble({
    base: "cabinet",
    uses: {
      cabinet: AutoMovieArchetypePart.use(cabinetLeaf),
      top: AutoMovieArchetypePart.use(top),
      tap: AutoMovieArchetypePart.use(tap),
    },
    joins: {
      topOnCabinet: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("cabinet", "top"), AutoMovieArchetypePart.ref("top", "base")),
      tapOnTop: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("top", "top"), AutoMovieArchetypePart.ref("tap", "base")),
    },
    controls: input.stream === undefined ? {} : { pouring: { channel: "pouring" } },
    ports: {
      base: AutoMovieArchetypePart.ref("cabinet", "base"),
      edge: AutoMovieArchetypePart.ref("cabinet", "edge"),
      bowl: AutoMovieArchetypePart.ref("cabinet", "bowl"),
      tap: AutoMovieArchetypePart.ref("cabinet", "tap"),
      lift: AutoMovieArchetypePart.ref("cabinet", "lift"),
      mouth: AutoMovieArchetypePart.ref("cabinet", "mouth"),
    },
    sites: {
      edge: AutoMovieArchetypePart.ref("cabinet", "edge"),
      bowl: AutoMovieArchetypePart.ref("cabinet", "bowl"),
      tap: AutoMovieArchetypePart.ref("cabinet", "tap"),
      lift: AutoMovieArchetypePart.ref("cabinet", "lift"),
      mouth: AutoMovieArchetypePart.ref("cabinet", "mouth"),
    },
    totalKg: mass,
    ground: AutoMovieArchetypePart.ground({ stands: true }),
  });
}