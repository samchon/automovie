import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../../../primitives/physics/AutoMovieArchetypeMatter";
import type { AutoMovieArchetypeWheelService } from "../../../../../templates/vehicles/AutoMovieArchetypeWheelService";
import { contouredRing } from "../mechanism/contouredRing";
import { boreFit } from "./boreFit";
import { serviceSize } from "./serviceSize";

type E = IAutoMovieModelDeclaration.IExpression<string>;

const idFrame = (xyz: readonly [E, E, E] = [0, 0, 0]) => AutoMovieArchetypeLocalFrame.turns(xyz, []);
const diff = (a: E, b: E): E => AutoMovieArchetypeMeasure.difference(a, b);
const prod = (...f: readonly E[]): E =>
  f.length === 0 ? 1 : f.length === 1 ? f[0]! : AutoMovieArchetypeMeasure.product([f[0]!, f[1]!, ...f.slice(2)]);

/** Declare a tyre on a rim, upright on the floor over its origin, whose seat faces a hub at `X = 0`. */
export function declareServiceWheelPart(
  params: AutoMovieArchetypeWheelService.IPartParams = {},
): IAutoMoviePartAssembly {
  const size = serviceSize(params);
  const { radius, width, shoulder, rimRadius, rimDepth, seatRadius, seatThickness, boreRadius } = size;
  const axle: readonly [E, E, E] = [0, radius, 0];
  const across = AutoMovieArchetypeLocalFrame.facing(axle, [1, 0, 0], [0, 1, 0]);
  const tread: E = diff(radius, shoulder);
  const face: E = diff(width, shoulder);

  const ringLeaf = (
    material: AutoMovieArchetypeMatter.Kind,
    share: number,
    outline: readonly (readonly [E, E])[],
    drawing?: IAutoMoviePartLeaf["drawing"],
  ): IAutoMoviePartLeaf =>
    AutoMovieArchetypePart.leaf({
      element: {
        ...AutoMovieArchetypeMatter.shared(material),
        weight: { type: "allocated", share },
        shape: { type: "ring", profile: outline.map(([x, y]) => ({ x, y })) },
      },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(idFrame(), "base") },
      ...(drawing === undefined ? {} : { drawing }),
    });

  const gripFrame = (side: -1 | 1) =>
    AutoMovieArchetypeLocalFrame.facing([face, radius, prod(side, radius)], [0, 0, side], [0, 1, 0]);
  const gripSite = (side: -1 | 1) =>
    AutoMovieArchetypeContact.ledge({ frame: gripFrame(side), length: size.wheelGripLength, thickness: prod(2, shoulder) });

  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses: {
      body: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.frame(
          {
            base: AutoMovieArchetypeLocalFrame.port(idFrame(), "base"),
            mount: AutoMovieArchetypeLocalFrame.port(across, "both", boreFit(boreRadius)),
            wheelCenter: AutoMovieArchetypeLocalFrame.port(across, "support"),
            fastenerSeat: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.facing([seatThickness, radius, 0], [1, 0, 0], [0, 1, 0]), "support"),
            leftGrip: AutoMovieArchetypeLocalFrame.port(gripFrame(1), "both"),
            rightGrip: AutoMovieArchetypeLocalFrame.port(gripFrame(-1), "both"),
          },
          {
            mount: AutoMovieArchetypeContact.round({ frame: across, radius: boreRadius }),
            leftGrip: gripSite(1),
            rightGrip: gripSite(-1),
          },
        ),
      ),
      "body-tyre": AutoMovieArchetypePart.use(
        ringLeaf("rubber", 9, [[rimRadius, 0], [tread, 0], [radius, shoulder], [radius, face], [tread, width], [rimRadius, width]], params.drawings?.["body-tyre"] ?? contouredRing(0.55)),
      ),
      "body-rim": AutoMovieArchetypePart.use(
        ringLeaf("steel", 8, [[seatRadius, 0], [rimRadius, 0], [rimRadius, rimDepth], [seatRadius, seatThickness]], params.drawings?.["body-rim"] ?? contouredRing(0.4)),
      ),
      "body-seat": AutoMovieArchetypePart.use(
        ringLeaf("steel", 1, [[boreRadius, 0], [seatRadius, 0], [seatRadius, seatThickness], [boreRadius, seatThickness]], params.drawings?.["body-seat"]),
      ),
    },
    joins: {
      "body-tyre": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "wheelCenter"), AutoMovieArchetypePart.ref("body-tyre", "origin")),
      "body-rim": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "wheelCenter"), AutoMovieArchetypePart.ref("body-rim", "origin")),
      "body-seat": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "wheelCenter"), AutoMovieArchetypePart.ref("body-seat", "origin")),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      mount: AutoMovieArchetypePart.ref("body", "mount"),
      fastenerSeat: AutoMovieArchetypePart.ref("body", "fastenerSeat"),
      leftGrip: AutoMovieArchetypePart.ref("body", "leftGrip"),
      rightGrip: AutoMovieArchetypePart.ref("body", "rightGrip"),
    },
    sites: {
      mount: AutoMovieArchetypePart.ref("body", "mount"),
      leftGrip: AutoMovieArchetypePart.ref("body", "leftGrip"),
      rightGrip: AutoMovieArchetypePart.ref("body", "rightGrip"),
    },
    totalKg: params.mass ?? 18,
    rig: {
      symmetries: [
        AutoMovieArchetypeLocalFrame.mirrorSides({
          id: "leftRightGrip",
          across: "z",
          pairs: [["leftGrip", "rightGrip"]],
        }),
      ],
    },
  });
}
