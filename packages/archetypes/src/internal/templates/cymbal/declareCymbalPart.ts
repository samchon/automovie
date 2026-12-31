import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeUnits } from "../../../primitives/physics/AutoMovieArchetypeUnits";
import type { AutoMovieArchetypeCymbal } from "../../../templates/music/AutoMovieArchetypeCymbal";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;

const IDENTITY_FRAME = AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], [0, 0, 0, 1]);
const STEEL = AutoMovieArchetypeMatter.weighed("steel");
const FABRIC = AutoMovieArchetypeMatter.weighed("fabric");
const RUBBER = AutoMovieArchetypeMatter.weighed("rubber");

/** A cymbal that rocks on the felt of a straight tripod stand, one leg toward `+Z`. */
export function declareCymbalPart(params: AutoMovieArchetypeCymbal.IPartParams = {}): IAutoMoviePartAssembly {
  const height: Measure = params.height ?? 0.85;
  const thickness: Measure = params.thickness ?? 0.002;
  const joint: Measure = params.joint ?? 0.18;
  const leg: Measure = params.leg ?? 0.009;
  const bellRadius: Measure = params.bellRadius ?? 0.055;
  const bellRise: Measure = params.bellRise ?? 0.022;
  const mastRadius: Measure = params.mastRadius ?? 0.011;
  const reach: Measure = params.reach ?? 0.25;
  const diameter: Measure = params.diameter ?? 16 * AutoMovieArchetypeUnits.INCH;
  const felt: Measure = params.felt ?? 0.008;
  const feltRadius: Measure = params.feltRadius ?? AutoMovieArchetypeMeasure.product([2, mastRadius]);
  const tilt: Measure = params.tilt ?? 12;
  const isDefault = Object.keys(params).length === 0;
  const kg: number | undefined = params.kg ?? (isDefault ? 3 : undefined);
  const w = (density: number) => (kg === undefined ? { type: "density" as const, kgPerM3: density } : { type: "allocated" as const, density });

  const face: Measure = AutoMovieArchetypeMeasure.difference(height, thickness);
  const mastTop: Measure = AutoMovieArchetypeMeasure.difference(face, felt);
  const radius: Measure = AutoMovieArchetypeMeasure.product([0.5, diameter]);
  const mastLen: Measure = AutoMovieArchetypeMeasure.difference(mastTop, joint);

  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {};
  const bodyPorts: Record<string, IAutoMoviePartPort> = { base: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") };
  const tiltFrame = AutoMovieArchetypeLocalFrame.facing([0, face, 0], [-1, 0, 0], [0, 0, 1]);
  bodyPorts.tiltMount = AutoMovieArchetypeLocalFrame.port(tiltFrame, "support");
  const tiltPorts: Record<string, IAutoMoviePartPort> = { root: AutoMovieArchetypeLocalFrame.port(tiltFrame, "base") };

  const addDisc = (owner: string, mp: Record<string, IAutoMoviePartPort>, key: string, matter: ReturnType<typeof AutoMovieArchetypeMatter.weighed>, r: Measure, h: Measure, y: Measure, density: number): void => {
    uses[key] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: {
        ...matter,
        shape: { type: "tube", stations: [{ y: AutoMovieArchetypeMeasure.product([-0.5, h]), outer: r, inner: 0 }, { y: AutoMovieArchetypeMeasure.product([0.5, h]), outer: r, inner: 0 }] },
        weight: w(density),
      },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
    }));
    mp[`piece:${key}`] = AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([0, y, 0], [0, 0, 0, 1]), "support");
    joins[key] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(owner, `piece:${key}`), AutoMovieArchetypePart.ref(key, "origin"));
  };

  addDisc("tilt", tiltPorts, "plate", STEEL, radius, thickness, AutoMovieArchetypeMeasure.sum([face, AutoMovieArchetypeMeasure.product([0.5, thickness])]), 2350);
  addDisc("tilt", tiltPorts, "bell", STEEL, bellRadius, bellRise, AutoMovieArchetypeMeasure.sum([height, AutoMovieArchetypeMeasure.product([0.5, bellRise])]), 2350);
  addDisc("body", bodyPorts, "felt", FABRIC, feltRadius, felt, AutoMovieArchetypeMeasure.sum([mastTop, AutoMovieArchetypeMeasure.product([0.5, felt])]), 200);
  addDisc("body", bodyPorts, "mast", STEEL, mastRadius, mastLen, AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([joint, mastTop])]), 3940);

  for (const [index, heading] of [0, 120, 240].entries()) {
    const bearing = `mastBearing${index}`;
    const frame = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], [{ axis: "y", degrees: heading }]);
    bodyPorts[`mount:${bearing}`] = AutoMovieArchetypeLocalFrame.port(frame, "support");
    uses[bearing] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame({
      base: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base"),
      leg: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "support"),
      foot: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.quaternion([0, leg, reach], [0, 0, 0, 1]), "support"),
    }, {}));
    joins[bearing] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("body", `mount:${bearing}`), AutoMovieArchetypePart.ref(bearing, "base"));
    uses[`mastLeg${index}`] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: {
        ...STEEL,
        shape: {
          type: "strut",
          from: { part: null, offset: { x: 0, y: leg, z: reach } },
          to: { part: null, offset: { x: 0, y: joint, z: 0 } },
          wall: { from: { outer: leg, inner: 0 }, to: { outer: leg, inner: 0 } },
        },
        weight: w(3940),
      },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
    }));
    uses[`mastFoot${index}`] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: { ...RUBBER, shape: { type: "sphere", radius: leg }, weight: w(1200) },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
    }));
    joins[`mastLeg${index}`] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(bearing, "leg"), AutoMovieArchetypePart.ref(`mastLeg${index}`, "origin"));
    joins[`mastFoot${index}`] = AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref(bearing, "foot"), AutoMovieArchetypePart.ref(`mastFoot${index}`, "origin"));
  }

  const edgeSite: Site = AutoMovieArchetypeContact.point({
    frame: AutoMovieArchetypeLocalFrame.facing([0, height, AutoMovieArchetypeMeasure.product([-1, radius])], [0, 1, 0], [1, 0, 0]),
    material: "steel",
  });
  const bellSite: Site = AutoMovieArchetypeContact.point({
    frame: AutoMovieArchetypeLocalFrame.facing([0, AutoMovieArchetypeMeasure.sum([height, bellRise]), 0], [0, 1, 0], [1, 0, 0]),
    material: "steel",
  });
  tiltPorts.edge = AutoMovieArchetypeLocalFrame.port(edgeSite.frame, "support");
  tiltPorts.bell = AutoMovieArchetypeLocalFrame.port(bellSite.frame, "support");
  uses.body = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(bodyPorts, {}));
  uses.tilt = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(tiltPorts, { edge: edgeSite, bell: bellSite }));
  joins.tilt = AutoMovieArchetypePart.hinge(
    AutoMovieArchetypePart.ref("body", "tiltMount"),
    AutoMovieArchetypePart.ref("tilt", "root"),
    [AutoMovieArchetypeMeasure.product([-1, tilt]), tilt],
  );

  return AutoMovieArchetypePart.assemble({
    base: "body",
    uses,
    joins,
    ports: {
      base: AutoMovieArchetypePart.ref("body", "base"),
      edge: AutoMovieArchetypePart.ref("tilt", "edge"),
      bell: AutoMovieArchetypePart.ref("tilt", "bell"),
    },
    sites: {
      edge: AutoMovieArchetypePart.ref("tilt", "edge"),
      bell: AutoMovieArchetypePart.ref("tilt", "bell"),
    },
    controls: { tilt: { joint: "tilt" } },
    ...(kg === undefined ? {} : { totalKg: kg }),
  });
}
