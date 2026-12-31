import type { IAutoMovieModelDeclaration, IAutoMoviePartAssembly, IAutoMoviePartLeaf } from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../../../primitives/physics/AutoMovieArchetypeMatter";
import type { AutoMovieArchetypeWheelService } from "../../../../../templates/vehicles/AutoMovieArchetypeWheelService";
import { EASED_ROD } from "../mechanism/EASED_ROD";
import { serviceSize } from "./serviceSize";

type E = IAutoMovieModelDeclaration.IExpression<string>;

const idFrame = (xyz: readonly [E, E, E] = [0, 0, 0]) => AutoMovieArchetypeLocalFrame.turns(xyz, []);
const acrossFrame = (x: E) => AutoMovieArchetypeLocalFrame.facing([x, 0, 0], [1, 0, 0], [0, 1, 0]);
const steel = () => ({ ...AutoMovieArchetypeMatter.shared("steel"), weight: { type: "allocated" as const } });

/** Declare a stem, a clamping flange and a hexagonal head that turn together about `+X`. */
export function declareServiceFastenerPart(
  params: AutoMovieArchetypeWheelService.IPartParams = {},
): IAutoMoviePartAssembly {
  const { stemRadius, clampRadius, clampThickness, fastenerRadius, fastenerHead } = serviceSize(params);
  const face: E = AutoMovieArchetypeMeasure.sum([clampThickness, fastenerHead]);
  const mountFrame = acrossFrame(0);
  const driveFrame = acrossFrame(face);

  const tube = (
    shape: IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.Shape, string>,
    drawing?: IAutoMoviePartLeaf["drawing"],
  ): IAutoMoviePartLeaf =>
    AutoMovieArchetypePart.leaf({
      element: { ...steel(), shape },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(idFrame(), "base") },
      ...(drawing === undefined ? {} : { drawing }),
    });

  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses: {
      body: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.frame(
          {
            base: AutoMovieArchetypeLocalFrame.port(idFrame(), "base"),
            mount: AutoMovieArchetypeLocalFrame.port(mountFrame, "both"),
            turnPivot: AutoMovieArchetypeLocalFrame.port(mountFrame, "support"),
          },
          { mount: AutoMovieArchetypeContact.point({ frame: mountFrame }) },
        ),
      ),
      turn: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.frame(
          {
            root: AutoMovieArchetypeLocalFrame.port(mountFrame, "base"),
            stemMount: AutoMovieArchetypeLocalFrame.port(acrossFrame(0), "support"),
            headMount: AutoMovieArchetypeLocalFrame.port(acrossFrame(clampThickness), "support"),
            drive: AutoMovieArchetypeLocalFrame.port(driveFrame, "both"),
          },
          { drive: AutoMovieArchetypeContact.round({ frame: driveFrame, radius: fastenerRadius }) },
        ),
      ),
      "turn-stem": AutoMovieArchetypePart.use(
        tube({ type: "tube", stations: [{ y: 0, outer: stemRadius, inner: 0 }, { y: clampThickness, outer: stemRadius, inner: 0 }] }, params.drawings?.["turn-stem"] ?? EASED_ROD),
      ),
      "turn-clamp": AutoMovieArchetypePart.use(
        tube({ type: "tube", stations: [{ y: 0, outer: clampRadius, inner: stemRadius }, { y: clampThickness, outer: clampRadius, inner: stemRadius }] }, params.drawings?.["turn-clamp"]),
      ),
      "turn-head": AutoMovieArchetypePart.use(
        tube({ type: "tube", segments: 6, stations: [{ y: 0, outer: fastenerRadius }, { y: fastenerHead, outer: fastenerRadius }] }, params.drawings?.["turn-head"]),
      ),
    },
    joins: {
      turn: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("body", "turnPivot"), AutoMovieArchetypePart.ref("turn", "root"), "endless"),
      "turn-stem": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("turn", "stemMount"), AutoMovieArchetypePart.ref("turn-stem", "origin")),
      "turn-clamp": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("turn", "stemMount"), AutoMovieArchetypePart.ref("turn-clamp", "origin")),
      "turn-head": AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("turn", "headMount"), AutoMovieArchetypePart.ref("turn-head", "origin")),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      mount: AutoMovieArchetypePart.ref("body", "mount"),
      drive: AutoMovieArchetypePart.ref("turn", "drive"),
    },
    sites: {
      mount: AutoMovieArchetypePart.ref("body", "mount"),
      drive: AutoMovieArchetypePart.ref("turn", "drive"),
    },
    controls: { turn: { joint: "turn" } },
    totalKg: params.mass ?? 0.25,
  });
}
