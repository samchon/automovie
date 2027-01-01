import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartPort,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import { SPORT_DRAWINGS } from "./SPORT_DRAWINGS";
import { SPORT_FRAMES } from "./SPORT_FRAMES";

type M = IAutoMovieModelDeclaration.IExpression<string>;
type Section = IAutoMovieModelDeclaration.IBind<IAutoMovieVector3, string>[];

/** Declare a field hockey stick with curved J-head tube arcs, flat-front rounded-back lofted heel/shaft and wound handle. */
export function declareFieldHockeyStickPart(input: {
  readonly length?: M;
  readonly head?: M;
  readonly toeLength?: M;
  readonly width?: M;
  readonly depth?: M;
  readonly edge?: M;
  readonly ridge?: M;
  readonly handleDiameter?: M;
  readonly gripLength?: M;
  readonly massKg?: M;
  readonly colors?: Readonly<Partial<Record<"grip" | "stick", string>>>;
} = {}): IAutoMoviePartAssembly {
  const length = input.length ?? 1.05;
  const head = input.head ?? 0.1;
  const width = input.width ?? 0.046;
  const depth = input.depth ?? 0.023;
  const handleDiameter = input.handleDiameter ?? 0.03;
  const gripLength = input.gripLength ?? 0.3;
  const toeLength = input.toeLength ?? 0.1;
  const edge = input.edge ?? AutoMovieArchetypeMeasure.product([0.5, depth]);
  const ridge = input.ridge ?? AutoMovieArchetypeMeasure.product([0.5, width]);
  const massKg = input.massKg ?? 0.5;
  const colors = { grip: "#1d1d1d", stick: "#2b5797", ...input.colors };

  const bend = AutoMovieArchetypeMeasure.product([0.5, toeLength]);
  const inner = AutoMovieArchetypeMeasure.difference(bend, width);
  const fall = AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.difference(width, ridge)]);
  const middle = AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.product([0.5, width]), bend);
  const gripR = AutoMovieArchetypeMeasure.product([0.5, handleDiameter]);
  const foot = AutoMovieArchetypeMeasure.difference(length, gripLength);
  const stick = { material: "composite", color: colors.stick, weight: { type: "allocated" as const } };
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);

  const quarter = (from: number) => AutoMovieArchetypePart.leaf({
    element: {
      ...stick,
      shape: {
        type: "tube",
        stations: [
          { y: AutoMovieArchetypeMeasure.product([-1, depth]), outer: AutoMovieArchetypeMeasure.difference(bend, fall), inner: AutoMovieArchetypeMeasure.sum([inner, fall]) },
          { y: AutoMovieArchetypeMeasure.product([-1, edge]), outer: bend, inner },
          { y: 0, outer: bend, inner },
        ],
        arc: { from, to: from + 90 },
      },
    },
    ports: { base: AutoMovieArchetypeLocalFrame.port(identity, "both") },
  });

  const section = (y: M, across: M, deep: M, side: M, back: M): Section => [
    { x: AutoMovieArchetypeMeasure.product([-0.5, back]), y, z: AutoMovieArchetypeMeasure.product([-1, deep]) },
    { x: AutoMovieArchetypeMeasure.product([0.5, back]), y, z: AutoMovieArchetypeMeasure.product([-1, deep]) },
    { x: AutoMovieArchetypeMeasure.product([0.5, across]), y, z: AutoMovieArchetypeMeasure.product([-1, side]) },
    { x: AutoMovieArchetypeMeasure.product([0.5, across]), y, z: 0 },
    { x: AutoMovieArchetypeMeasure.product([-0.5, across]), y, z: 0 },
    { x: AutoMovieArchetypeMeasure.product([-0.5, across]), y, z: AutoMovieArchetypeMeasure.product([-1, side]) },
  ];
  const broad = (y: M) => section(y, width, depth, edge, ridge);

  const heel = AutoMovieArchetypePart.leaf({
    element: { ...stick, shape: { type: "loft", outer: [broad(bend), broad(head)] } },
    ports: { base: AutoMovieArchetypeLocalFrame.port(identity, "both") },
  });
  const shaft = AutoMovieArchetypePart.leaf({
    element: {
      ...stick,
      shape: {
        type: "loft",
        outer: [broad(head), section(foot, handleDiameter, handleDiameter, gripR, gripR)],
      },
    },
    ports: { base: AutoMovieArchetypeLocalFrame.port(identity, "both") },
  });
  const handle = AutoMovieArchetypeTurned.solid({
    matter: { material: "composite", color: colors.grip, weight: { type: "allocated" } },
    stations: [
      { y: 0, radius: gripR },
      { y: gripLength, radius: gripR },
    ],
    drawing: SPORT_DRAWINGS.fieldHockeyHandle,
  });

  const gripSite = AutoMovieArchetypeContact.grip({
    frame: AutoMovieArchetypeLocalFrame.quaternion(
      [0, AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([length, head])]), AutoMovieArchetypeMeasure.product([-1, gripR])],
      SPORT_FRAMES.OUT_POS_Z_ALONG_POS_Y,
    ),
    length: AutoMovieArchetypeMeasure.difference(length, head),
    radius: gripR,
  });
  const bladeSite = AutoMovieArchetypeContact.of({
    frame: AutoMovieArchetypeLocalFrame.turns(
      [middle, AutoMovieArchetypeMeasure.product([0.5, width]), 0],
      [{ axis: "z", degrees: 180 }, { axis: "x", degrees: 90 }],
    ),
    shape: { type: "pad", width: toeLength, depth: width },
  });
  const arcMount = AutoMovieArchetypeLocalFrame.quaternion([middle, bend, 0], SPORT_FRAMES.Y_TO_POS_Z);
  const handleMount = AutoMovieArchetypeLocalFrame.turns([0, foot, AutoMovieArchetypeMeasure.product([-1, gripR])], []);
  const ports: Record<string, IAutoMoviePartPort> = {
    base: AutoMovieArchetypeLocalFrame.port(identity, "both"),
    mount: AutoMovieArchetypeLocalFrame.port(identity, "support"),
    arcMount: AutoMovieArchetypeLocalFrame.port(arcMount, "support"),
    handleMount: AutoMovieArchetypeLocalFrame.port(handleMount, "support"),
    grip: AutoMovieArchetypeLocalFrame.port(gripSite.frame, "support"),
    blade: AutoMovieArchetypeLocalFrame.port(bladeSite.frame, "support"),
  };
  const frame = AutoMovieArchetypePart.frame(ports, { grip: gripSite, blade: bladeSite });
  return AutoMovieArchetypePart.assemble({
    base: "frame",
    uses: {
      frame: AutoMovieArchetypePart.use(frame),
      head: AutoMovieArchetypePart.use(quarter(0)),
      toe: AutoMovieArchetypePart.use(quarter(90)),
      heel: AutoMovieArchetypePart.use(heel),
      shaft: AutoMovieArchetypePart.use(shaft),
      handle: AutoMovieArchetypePart.use(handle),
    },
    joins: {
      head: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "arcMount"), AutoMovieArchetypePart.ref("head", "base")),
      toe: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "arcMount"), AutoMovieArchetypePart.ref("toe", "base")),
      heel: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "mount"), AutoMovieArchetypePart.ref("heel", "base")),
      shaft: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "mount"), AutoMovieArchetypePart.ref("shaft", "base")),
      handle: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "handleMount"), AutoMovieArchetypePart.ref("handle", "base")),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("frame", "base"),
      grip: AutoMovieArchetypePart.ref("frame", "grip"),
      blade: AutoMovieArchetypePart.ref("frame", "blade"),
    },
    sites: {
      grip: AutoMovieArchetypePart.ref("frame", "grip"),
      blade: AutoMovieArchetypePart.ref("frame", "blade"),
    },
    totalKg: massKg,
  });
}
