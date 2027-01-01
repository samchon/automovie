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

/** Declare a cricket bat with a cambered, bowed, spine-swelled lofted blade and ringed round handle. */
export function declareCricketBatPart(input: {
  readonly length?: M;
  readonly head?: M;
  readonly width?: M;
  readonly depth?: M;
  readonly edge?: M;
  readonly ridge?: M;
  readonly handleDiameter?: M;
  readonly swell?: M;
  readonly toeDepth?: M;
  readonly shoulder?: M;
  readonly shoulderDepth?: M;
  readonly camber?: M;
  readonly crown?: M;
  readonly bow?: M;
  readonly massKg?: M;
  readonly colors?: Readonly<Partial<Record<"blade" | "handle", string>>>;
} = {}): IAutoMoviePartAssembly {
  const length = input.length ?? 0.9652;
  const width = input.width ?? 0.108;
  const depth = input.depth ?? 0.067;
  const edge = input.edge ?? 0.04;
  const swell = input.swell ?? 0.2;
  const toeDepth = input.toeDepth ?? 0.035;
  const shoulder = input.shoulder ?? 0.03;
  const shoulderDepth = input.shoulderDepth ?? 0.035;
  const camber = input.camber ?? 0.002;
  const bow = input.bow ?? 0.012;
  const handleDiameter = input.handleDiameter ?? 0.035;
  const head = input.head ?? AutoMovieArchetypeMeasure.product([0.48, length]);
  const ridge = input.ridge ?? AutoMovieArchetypeMeasure.product([0.15, width]);
  const crown = input.crown ?? AutoMovieArchetypeMeasure.product([0.5, width]);
  const massKg = input.massKg ?? 1.1;
  const colors = { blade: "#e8d3a1", handle: "#1d1d1d", ...input.colors };

  const gripR = AutoMovieArchetypeMeasure.product([0.5, handleDiameter]);
  const front = AutoMovieArchetypeMeasure.product([0.5, shoulderDepth]);
  const drawIn = AutoMovieArchetypeMeasure.difference(head, shoulder);
  const middle = AutoMovieArchetypeMeasure.product([0.5, head]);
  const bowed = AutoMovieArchetypeMeasure.product([
    bow,
    AutoMovieArchetypeMeasure.least([
      AutoMovieArchetypeMeasure.ratio(middle, swell),
      AutoMovieArchetypeMeasure.ratio(AutoMovieArchetypeMeasure.difference(drawIn, middle), AutoMovieArchetypeMeasure.difference(drawIn, swell)),
    ]),
  ]);

  const section = (y: M, face: M, across: M, deep: M): Section => {
    const part = AutoMovieArchetypeMeasure.ratio(across, width);
    const spine = AutoMovieArchetypeMeasure.product([0.5, ridge, part]);
    const flat = AutoMovieArchetypeMeasure.product([0.5, crown, part]);
    const half = AutoMovieArchetypeMeasure.product([0.5, across]);
    const back = AutoMovieArchetypeMeasure.difference(face, deep);
    const corner = AutoMovieArchetypeMeasure.difference(face, AutoMovieArchetypeMeasure.product([camber, part]));
    const behind = AutoMovieArchetypeMeasure.difference(corner, AutoMovieArchetypeMeasure.product([edge, AutoMovieArchetypeMeasure.ratio(deep, depth)]));
    return [
      { x: AutoMovieArchetypeMeasure.product([-1, spine]), y, z: back },
      { x: spine, y, z: back },
      { x: half, y, z: behind },
      { x: half, y, z: corner },
      { x: flat, y, z: face },
      { x: AutoMovieArchetypeMeasure.product([-1, flat]), y, z: face },
      { x: AutoMovieArchetypeMeasure.product([-1, half]), y, z: corner },
      { x: AutoMovieArchetypeMeasure.product([-1, half]), y, z: behind },
    ];
  };

  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);
  const blade = AutoMovieArchetypePart.leaf({
    element: {
      material: "wood",
      color: colors.blade,
      weight: { type: "allocated" },
      shape: {
        type: "loft",
        outer: [
          section(0, front, width, toeDepth),
          section(swell, AutoMovieArchetypeMeasure.difference(front, bow), width, depth),
          section(drawIn, front, width, shoulderDepth),
          section(head, gripR, handleDiameter, handleDiameter),
        ],
      },
    },
    ports: { base: AutoMovieArchetypeLocalFrame.port(identity, "both") },
  });
  const handle = AutoMovieArchetypeTurned.solid({
    matter: { material: "wood", color: colors.handle, weight: { type: "allocated" } },
    stations: [
      { y: 0, radius: gripR },
      { y: AutoMovieArchetypeMeasure.difference(length, head), radius: gripR },
    ],
    drawing: SPORT_DRAWINGS.cricketBatHandle,
  });

  const bladeSite = AutoMovieArchetypeContact.of({
    frame: AutoMovieArchetypeLocalFrame.quaternion(
      [0, middle, AutoMovieArchetypeMeasure.difference(front, bowed)],
      SPORT_FRAMES.Y_TO_POS_Z,
    ),
    shape: { type: "pad", width, depth: head },
  });
  const gripSite = AutoMovieArchetypeContact.grip({
    frame: AutoMovieArchetypeLocalFrame.quaternion(
      [0, AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([length, head])]), 0],
      SPORT_FRAMES.OUT_POS_Z_ALONG_POS_Y,
    ),
    length: AutoMovieArchetypeMeasure.difference(length, head),
    radius: gripR,
  });
  const ports: Record<string, IAutoMoviePartPort> = {
    base: AutoMovieArchetypeLocalFrame.port(identity, "both"),
    bladeMount: AutoMovieArchetypeLocalFrame.port(identity, "support"),
    handleMount: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.turns([0, head, 0], []), "support"),
    blade: AutoMovieArchetypeLocalFrame.port(bladeSite.frame, "support"),
    grip: AutoMovieArchetypeLocalFrame.port(gripSite.frame, "support"),
  };
  const frame = AutoMovieArchetypePart.frame(ports, { blade: bladeSite, grip: gripSite });
  return AutoMovieArchetypePart.assemble({
    base: "frame",
    uses: {
      frame: AutoMovieArchetypePart.use(frame),
      blade: AutoMovieArchetypePart.use(blade),
      handle: AutoMovieArchetypePart.use(handle),
    },
    joins: {
      blade: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "bladeMount"), AutoMovieArchetypePart.ref("blade", "base")),
      handle: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "handleMount"), AutoMovieArchetypePart.ref("handle", "base")),
    },
    ports: {
      base: AutoMovieArchetypePart.ref("frame", "base"),
      blade: AutoMovieArchetypePart.ref("frame", "blade"),
      grip: AutoMovieArchetypePart.ref("frame", "grip"),
    },
    sites: {
      blade: AutoMovieArchetypePart.ref("frame", "blade"),
      grip: AutoMovieArchetypePart.ref("frame", "grip"),
    },
    totalKg: massKg,
  });
}
