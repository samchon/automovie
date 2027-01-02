import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartAxis,
  IAutoMoviePartFixed,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import type { AutoMovieArchetypeMattress } from "../../../templates/furniture/AutoMovieArchetypeMattress";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Point = readonly [Measure, Measure, Measure];
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;

const IDENTITY_FRAME = AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], [0, 0, 0, 1]);
const FLAP = 0.4;
const INSET = { side: 0.25, end: 0.05 } as const;
const HAND = 0.1;

/** Declare a loose mattress on the floor, whose foot section turns up where a lift is stated. */
export function declareMattressPart(
  params: AutoMovieArchetypeMattress.IPartParams = {},
): IAutoMoviePartAssembly {
  const { size = "single", footLift, squeeze, mass = 20, drawings, ...stated } = params;
  const width: Measure = stated.width ?? (size === "double" ? 1.35 : 0.9);
  const length: Measure = stated.length ?? 1.9;
  const thickness: Measure = stated.thickness ?? 0.2;
  const x: Measure = AutoMovieArchetypeMeasure.product([0.5, width]);
  const z: Measure = AutoMovieArchetypeMeasure.product([0.5, length]);
  const crease: Measure = AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.difference(0.5, FLAP), length]);
  const foam = AutoMovieArchetypeMatter.weighed("polyurethaneFoam");

  const uses: Record<string, IAutoMoviePartUse> = {};
  const joins: Record<string, IAutoMoviePartFixed | IAutoMoviePartAxis> = {};
  const bodyPorts: Record<string, IAutoMoviePartPort> = {
    base: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base"),
  };
  const bodySites: Record<string, Site> = {};
  const ports: Record<string, IAutoMoviePartRef> = { base: AutoMovieArchetypePart.ref("body", "base") };
  const sites: Record<string, IAutoMoviePartRef> = {};
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};

  const addSection = (
    member: string,
    memberPorts: Record<string, IAutoMoviePartPort>,
    from: Measure,
    to: Measure,
    share: number,
  ): void => {
    const id = `${member}-mattress`;
    const drawing = drawings?.[id];
    uses[id] = AutoMovieArchetypePart.use(AutoMovieArchetypePart.leaf({
      element: {
        ...foam,
        shape: {
          type: "box",
          width,
          height: thickness,
          depth: AutoMovieArchetypeMeasure.difference(to, from),
        },
        weight: { type: "allocated", share },
      },
      ports: { origin: AutoMovieArchetypeLocalFrame.port(IDENTITY_FRAME, "base") },
      ...(squeeze === undefined ? {} : { yields: squeeze }),
      ...(drawing === undefined ? {} : { drawing }),
    }));
    const at: Point = [
      0,
      AutoMovieArchetypeMeasure.product([0.5, thickness]),
      AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([from, to])]),
    ];
    memberPorts["solid-mattress"] = AutoMovieArchetypeLocalFrame.port(
      AutoMovieArchetypeLocalFrame.quaternion(at, [0, 0, 0, 1]),
      "support",
    );
    joins[id] = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref(member, "solid-mattress"),
      AutoMovieArchetypePart.ref(id, "origin"),
    );
  };

  const publish = (
    member: string,
    memberPorts: Record<string, IAutoMoviePartPort>,
    memberSites: Record<string, Site>,
    key: string,
    site: Site,
  ): void => {
    memberPorts[key] = AutoMovieArchetypeLocalFrame.port(site.frame, "support");
    memberSites[key] = site;
    const ref = AutoMovieArchetypePart.ref(member, key);
    ports[key] = ref;
    sites[key] = ref;
  };

  publish("body", bodyPorts, bodySites, "top", AutoMovieArchetypeContact.top({
    frame: AutoMovieArchetypeLocalFrame.facing([0, thickness, 0], [0, 1, 0], [1, 0, 0]),
    width,
    depth: length,
  }));
  publish("body", bodyPorts, bodySites, "leftSide", AutoMovieArchetypeContact.seat({
    frame: AutoMovieArchetypeLocalFrame.facing([x, thickness, 0], [0, 1, 0], [0, 0, -1]),
    width: length,
    depth: x,
  }));
  publish("body", bodyPorts, bodySites, "rightSide", AutoMovieArchetypeContact.seat({
    frame: AutoMovieArchetypeLocalFrame.facing(
      [AutoMovieArchetypeMeasure.product([-1, x]), thickness, 0],
      [0, 1, 0],
      [0, 0, 1],
    ),
    width: length,
    depth: x,
  }));

  if (footLift === undefined) {
    addSection("body", bodyPorts, AutoMovieArchetypeMeasure.product([-1, z]), z, 1);
    uses.body = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(bodyPorts, bodySites));
    return AutoMovieArchetypePart.assemble({
      base: "body",
      uses,
      joins,
      ports,
      sites,
      totalKg: mass,
      rig: {
        symmetries: [AutoMovieArchetypeLocalFrame.mirrorSides({
          id: "mirror",
          across: "x",
          pairs: [["leftSide", "rightSide"]],
        })],
      },
    });
  }

  addSection("body", bodyPorts, AutoMovieArchetypeMeasure.product([-1, z]), crease, 1 - FLAP);
  const footPorts: Record<string, IAutoMoviePartPort> = {
    root: AutoMovieArchetypeLocalFrame.port(
      AutoMovieArchetypeLocalFrame.facing([0, thickness, crease], [-1, 0, 0], [0, 0, 1]),
      "base",
    ),
  };
  const footSites: Record<string, Site> = {};
  addSection("footLift", footPorts, crease, z, FLAP);
  const hand = (side: 1 | -1): Site =>
    AutoMovieArchetypeContact.pad({
      frame: AutoMovieArchetypeLocalFrame.facing(
        [
          AutoMovieArchetypeMeasure.product([side, AutoMovieArchetypeMeasure.difference(x, INSET.side)]),
          0,
          AutoMovieArchetypeMeasure.difference(z, INSET.end),
        ],
        [0, -1, 0],
        [0, 0, -1],
      ),
      width: HAND,
      depth: HAND,
    });
  publish("footLift", footPorts, footSites, "frontLeftGrip", hand(1));
  publish("footLift", footPorts, footSites, "frontRightGrip", hand(-1));
  bodyPorts.footMount = AutoMovieArchetypeLocalFrame.port(
    AutoMovieArchetypeLocalFrame.facing([0, thickness, crease], [-1, 0, 0], [0, 0, 1]),
    "support",
  );
  const flap: Measure = AutoMovieArchetypeMeasure.product([FLAP, length]);
  const limit: Measure = AutoMovieArchetypeMeasure.asin(AutoMovieArchetypeMeasure.ratio(footLift, flap));
  joins.footLift = AutoMovieArchetypePart.hinge(
    AutoMovieArchetypePart.ref("body", "footMount"),
    AutoMovieArchetypePart.ref("footLift", "root"),
    [0, limit],
  );
  controls.footLift = { joint: "footLift" };
  uses.body = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(bodyPorts, bodySites));
  uses.footLift = AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(footPorts, footSites));
  const liftDraw = AutoMovieArchetypeDraw.draw<"length" | "flap" | "footLift" | "run">({
    family: "mattressLift",
    units: { length: "m", flap: "m", footLift: "m", run: "m" },
    fixed: {
      ...(typeof length === "number" ? { length } : {}),
      ...(typeof footLift === "number" ? { footLift } : {}),
    },
    laws: {
      flap: AutoMovieArchetypeMeasure.product([FLAP, AutoMovieArchetypeMeasure.quantity("length")]),
      run: { type: "offset", distance: "flap", perpendicular: "footLift", sense: "positive" },
    },
  });
  return AutoMovieArchetypePart.assemble({
    draw: liftDraw,
    base: "body",
    uses,
    joins,
    ports,
    sites,
    controls,
    totalKg: mass,
    rig: {
      symmetries: [AutoMovieArchetypeLocalFrame.mirrorSides({
        id: "mirror",
        across: "x",
        pairs: [["leftSide", "rightSide"], ["frontLeftGrip", "frontRightGrip"]],
      })],
    },
  });
}
