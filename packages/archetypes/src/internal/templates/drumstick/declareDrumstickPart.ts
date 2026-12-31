import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeDrumstick } from "../../../templates/music/AutoMovieArchetypeDrumstick";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;

const IDENTITY_FRAME = AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], [0, 0, 0, 1]);
const WOOD = AutoMovieArchetypeMatter.weighed("hickory");

/** A wooden stick along `+Y` from its butt: a straight shaft, a tapering shoulder and a bead. */
export function declareDrumstickPart(params: AutoMovieArchetypeDrumstick.IPartParams = {}): IAutoMoviePartAssembly {
  const length: Measure = params.length ?? 16 * AutoMovieArchetypeUnits.INCH;
  const diameter: Measure = params.diameter ?? 0.565 * AutoMovieArchetypeUnits.INCH;
  const bead: Measure = params.bead ?? 0.009;
  const grip: Measure = params.grip ?? 0.105;
  const shaftFraction: Measure = params.shaftFraction ?? 0.8;
  const neckRatio: number = params.neckRatio ?? 0.55;
  const isDefault = params.length === undefined && params.diameter === undefined && params.bead === undefined && params.grip === undefined && params.shaftFraction === undefined && params.neckRatio === undefined;
  const kg: number | undefined = params.kg ?? (isDefault ? 0.05 : undefined);
  const weight = kg === undefined ? WOOD.weight : { type: "allocated" as const, density: 810 };

  const radius: Measure = AutoMovieArchetypeMeasure.product([0.5, diameter]);
  const shaft: Measure = AutoMovieArchetypeMeasure.product([shaftFraction, length]);
  const middle: Measure = AutoMovieArchetypeMeasure.difference(length, bead);
  const neckLen: Measure = AutoMovieArchetypeMeasure.difference(middle, shaft);
  const neckR: Measure = AutoMovieArchetypeMeasure.product([neckRatio, radius]);

  const uses: Record<string, IAutoMoviePartUse> = {
    shaft: AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: { ...WOOD, shape: { type: "tube", stations: [{ y: AutoMovieArchetypeMeasure.product([-0.5, shaft]), outer: radius, inner: 0 }, { y: AutoMovieArchetypeMeasure.product([0.5, shaft]), outer: radius, inner: 0 }] }, weight },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
    })),
    neck: AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: { ...WOOD, shape: { type: "tube", stations: [{ y: 0, outer: radius, inner: 0 }, { y: neckLen, outer: neckR, inner: 0 }] }, weight },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
    })),
    bead: AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: { ...WOOD, shape: { type: "sphere", radius: bead }, weight },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
    })),
  };

  const gripSite: Site = AutoMovieArchetypeContact.grip({
    frame: AutoMovieArchetypeLocalFrame.facing([0, grip, 0], [0, 0, -1], [0, 1, 0]),
    length: AutoMovieArchetypeMeasure.product([2, grip]),
    radius,
    material: "wood",
  });
  const faceSite: Site = AutoMovieArchetypeContact.point({
    frame: AutoMovieArchetypeLocalFrame.facing([0, middle, bead], [0, 0, 1], [0, 1, 0]),
    material: "wood",
  });

  const bodyPorts: Record<string, IAutoMoviePartPort> = {
    base: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base"),
    "piece:shaft": AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([0, AutoMovieArchetypeMeasure.product([0.5, shaft]), 0], [0, 0, 0, 1]), "support"),
    "piece:neck": AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([0, shaft, 0], [0, 0, 0, 1]), "support"),
    "piece:bead": AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([0, middle, 0], [0, 0, 0, 1]), "support"),
    grip: AutoMovieArchetypeLocalFrame.port(gripSite.frame, "support"),
    face: AutoMovieArchetypeLocalFrame.port(faceSite.frame, "support"),
  };
  uses.body = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(bodyPorts, { grip: gripSite, face: faceSite }));

  const joins: Record<string, IAutoMoviePartFixed> = {
    shaft: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "piece:shaft"), AutoMovieArchetypePart.ref("shaft", "origin")),
    neck: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "piece:neck"), AutoMovieArchetypePart.ref("neck", "origin")),
    bead: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", "piece:bead"), AutoMovieArchetypePart.ref("bead", "origin")),
  };
  const ports: Record<string, IAutoMoviePartRef> = {
    base: AutoMovieArchetypePart.ref("body", "base"),
    grip: AutoMovieArchetypePart.ref("body", "grip"),
    face: AutoMovieArchetypePart.ref("body", "face"),
  };
  const sites: Record<string, IAutoMoviePartRef> = {
    grip: AutoMovieArchetypePart.ref("body", "grip"),
    face: AutoMovieArchetypePart.ref("body", "face"),
  };

  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports,
    sites,
    ...(kg === undefined ? {} : { totalKg: kg }),
  });
}
