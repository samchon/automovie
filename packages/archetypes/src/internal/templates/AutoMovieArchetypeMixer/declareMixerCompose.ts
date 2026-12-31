import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly } from "@automovie/interface";

import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypeStream } from "../../../primitives/media/AutoMovieArchetypeStream";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
import type { AutoMovieArchetypeMixer } from "../../../templates/architecture/AutoMovieArchetypeMixer";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Private composition of a deck-mounted two-axis mixer. */
export function declareMixerCompose(input: AutoMovieArchetypeMixer.IParams = {}): IAutoMoviePartAssembly {
  const bodyHeight: M = input.bodyHeight ?? 0.16;
  const bodyDiameter: M = input.bodyDiameter ?? 0.048;
  const leverWidth: M = input.leverWidth ?? 0.036;
  const leverHeight: M = input.leverHeight ?? 0.016;
  const leverDepth: M = input.leverDepth ?? 0.11;
  const leverTurn: M = input.leverTurn ?? 45;
  const leverLift: M = input.leverLift ?? 30;
  const mass: M = input.mass ?? 1.5;
  const material = input.material ?? "brass";
  const bodyMatter = { material, weight: { type: "allocated" as const, density: 8500 } };
  const leverMatter = { material, weight: { type: "allocated" as const, density: 8500 } };
  const bodyBlock = AutoMovieArchetypeBlock.part({ matter: bodyMatter, width: bodyDiameter, height: bodyHeight, depth: bodyDiameter });
  const leverBlock = AutoMovieArchetypeBlock.part({ matter: leverMatter, width: leverWidth, height: leverHeight, depth: leverDepth });
  const liftFrame = AutoMovieArchetypePart.frame({
    base: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 1, 0], [1, 0, 0]), "both"),
    top: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 1, 0], [1, 0, 0]), "both"),
  });
  const up = AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 1, 0], [1, 0, 0]);
  const front = AutoMovieArchetypeLocalFrame.facing([0, 0, 0], [0, 0, 1], [1, 0, 0]);
  const mouth = AutoMovieArchetypeContact.mouth({
    radius: AutoMovieArchetypeMeasure.product([0.5, input.spoutDiameter ?? 0.024]),
    frame: front,
    project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "center", z: "max" }),
  });
  const upPoint = AutoMovieArchetypeContact.point({ frame: up, project: AutoMovieArchetypeLocalFrame.projectBounds({ x: "center", y: "max", z: "center" }) });
  const bodyLeaf = AutoMovieArchetypePart.leaf({
    element: bodyBlock.element,
    ports: {
      ...bodyBlock.ports,
      mouth: AutoMovieArchetypeLocalFrame.port(front, "both"),
      tap: AutoMovieArchetypeLocalFrame.port(up, "both"),
      lift: AutoMovieArchetypeLocalFrame.port(up, "both"),
    },
    sites: { mouth, tap: upPoint, lift: upPoint },
  });
  const leverLeaf = AutoMovieArchetypePart.leaf({
    element: leverBlock.element,
    ports: { ...leverBlock.ports, grip: AutoMovieArchetypeLocalFrame.port(up, "both") },
    sites: { grip: upPoint },
  });
  const water =
    input.stream === undefined
      ? undefined
      : AutoMovieArchetypeStream.part({
          flow: input.stream.flow,
          speed: input.stream.speed,
          falls: input.stream.falls,
          look: { material: input.stream.material ?? "water" },
        });
  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses: {
      body: AutoMovieArchetypePart.use(bodyLeaf),
      liftFrame: AutoMovieArchetypePart.use(liftFrame),
      lever: AutoMovieArchetypePart.use(leverLeaf),
      ...(water === undefined ? {} : { water: AutoMovieArchetypePart.use(water) }),
    },
    joins: {
      tap: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", "top"), AutoMovieArchetypePart.ref("liftFrame", "base"), [0, leverTurn]),
      lift: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("liftFrame", "top"), AutoMovieArchetypePart.ref("lever", "base"), [0, leverLift]),
      ...(water === undefined
        ? {}
        : {
            water: AutoMovieArchetypePart.fixed(
              AutoMovieArchetypePart.ref("body", "mouth"),
              AutoMovieArchetypePart.ref("water", "base"),
            ),
          }),
    },
    controls: {
      tap: { joint: "tap" },
      lift: { joint: "lift" },
      ...(water === undefined ? {} : { pouring: AutoMovieArchetypePart.ref("water", "pouring") }),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      mount: AutoMovieArchetypePart.ref("body", "base"),
      mouth: AutoMovieArchetypePart.ref("body", "mouth"),
      grip: AutoMovieArchetypePart.ref("lever", "grip"),
      tap: AutoMovieArchetypePart.ref("body", "tap"),
      lift: AutoMovieArchetypePart.ref("body", "lift"),
    },
    sites: {
      mouth: AutoMovieArchetypePart.ref("body", "mouth"),
      grip: AutoMovieArchetypePart.ref("lever", "grip"),
      tap: AutoMovieArchetypePart.ref("body", "tap"),
      lift: AutoMovieArchetypePart.ref("body", "lift"),
    },
    totalKg: mass,
  });
}
