import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartPort,
  IAutoMovieRigMaterial,
} from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeCoupling } from "../../../primitives/physics/AutoMovieArchetypeCoupling";
import { SPORT_DRAWINGS } from "./SPORT_DRAWINGS";
import { SPORT_FRAMES } from "./SPORT_FRAMES";

type M = IAutoMovieModelDeclaration.IExpression<string>;

/** Declare a kendo tare waist guard with hinged belt wraps, front flaps, geared rear flaps and pressed padding. */
export function declareKendoTarePart(input: {
  readonly width?: M;
  readonly height?: M;
  readonly depth?: M;
  readonly padThickness?: M;
  readonly beltHeight?: M;
  readonly beltTurn?: M;
  readonly beltBend?: M;
  readonly flapWidth?: M;
  readonly flapSwing?: M;
  readonly rearFlapWidth?: M;
  readonly rearFlapHeight?: M;
  readonly massKg?: M;
  readonly pressed?: IAutoMovieRigMaterial.IPressed;
  readonly colors?: Readonly<Partial<Record<"pad", string>>>;
} = {}): IAutoMoviePartAssembly {
  const width = input.width ?? 0.4;
  const height = input.height ?? 0.22;
  const depth = input.depth ?? 0.02;
  const pad = input.padThickness ?? 0.02;
  const beltHeight = input.beltHeight ?? AutoMovieArchetypeMeasure.product([0.2, height]);
  const beltTurn = input.beltTurn ?? 25;
  const beltBend = input.beltBend ?? 30;
  const flapWidth = input.flapWidth ?? AutoMovieArchetypeMeasure.product([0.3, width]);
  const flapSwing = input.flapSwing ?? 90;
  const rearFlapWidth = input.rearFlapWidth ?? AutoMovieArchetypeMeasure.product([0.25, width]);
  const rearFlapHeight = input.rearFlapHeight ?? AutoMovieArchetypeMeasure.product([0.8, height]);
  const massKg = input.massKg ?? 0.5;
  const colors = { pad: "#27304a", ...input.colors };

  const panelW = AutoMovieArchetypeMeasure.product([1 / 3, width]);
  const halfPanelW = AutoMovieArchetypeMeasure.product([0.5, panelW]);
  const halfDepth = AutoMovieArchetypeMeasure.product([0.5, depth]);
  const halfBeltH = AutoMovieArchetypeMeasure.product([0.5, beltHeight]);
  const halfPad = AutoMovieArchetypeMeasure.product([0.5, pad]);
  const halfFlapH = AutoMovieArchetypeMeasure.product([0.5, height]);
  const halfRearH = AutoMovieArchetypeMeasure.product([0.5, rearFlapHeight]);
  const identity = AutoMovieArchetypeLocalFrame.turns([0, 0, 0], []);

  const boxLeaf = (
    w: M,
    h: M,
    d: M,
    drawing: NonNullable<IAutoMoviePartAssembly["childDrawings"]>[string],
    baseFrame: ReturnType<typeof AutoMovieArchetypeLocalFrame.turns> | ReturnType<typeof AutoMovieArchetypeLocalFrame.quaternion> = identity,
  ) => AutoMovieArchetypePart.leaf({
    element: {
      material: "fabric",
      color: colors.pad,
      weight: { type: "allocated" },
      shape: { type: "box", width: w, height: h, depth: d },
    },
    ports: { base: AutoMovieArchetypeLocalFrame.port(baseFrame, "both") },
    drawing,
  });

  const beltCenter = boxLeaf(panelW, beltHeight, depth, SPORT_DRAWINGS.kendoTareBelt);
  const middleFlap = boxLeaf(
    flapWidth,
    height,
    pad,
    SPORT_DRAWINGS.kendoTareFlap,
    AutoMovieArchetypeLocalFrame.quaternion([0, halfFlapH, AutoMovieArchetypeMeasure.product([-1, halfPad])], SPORT_FRAMES.Y_TO_NEG_X),
  );
  const wearSite = AutoMovieArchetypeContact.point({
    frame: AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], SPORT_FRAMES.Y_TO_NEG_Z),
  });

  const framePorts: Record<string, IAutoMoviePartPort> = {
    base: AutoMovieArchetypeLocalFrame.port(identity, "both"),
    beltMount: AutoMovieArchetypeLocalFrame.port(AutoMovieArchetypeLocalFrame.turns([0, 0, halfDepth], []), "support"),
    hangMiddleMount: AutoMovieArchetypeLocalFrame.port(
      AutoMovieArchetypeLocalFrame.quaternion([0, 0, depth], SPORT_FRAMES.Y_TO_NEG_X),
      "both",
    ),
    wear: AutoMovieArchetypeLocalFrame.port(wearSite.frame, "support"),
  };

  const uses: Record<string, ReturnType<typeof AutoMovieArchetypePart.use>> = {
    belt: AutoMovieArchetypePart.use(beltCenter),
    middleFlap: AutoMovieArchetypePart.use(middleFlap),
  };
  const joins: Record<string, ReturnType<typeof AutoMovieArchetypePart.fixed> | ReturnType<typeof AutoMovieArchetypePart.hinge>> = {
    belt: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "beltMount"), AutoMovieArchetypePart.ref("belt", "base")),
    hangMiddle: AutoMovieArchetypePart.hinge(
      AutoMovieArchetypePart.ref("frame", "hangMiddleMount"),
      AutoMovieArchetypePart.ref("middleFlap", "base"),
      [0, flapSwing],
    ),
  };

  for (const { side, cap } of [
    { side: 1, cap: "Left" },
    { side: -1, cap: "Right" },
  ] as const) {
    const seamX = AutoMovieArchetypeMeasure.product([side, halfPanelW]);
    const angle = AutoMovieArchetypeMeasure.product([side, beltTurn]);
    const frontPoint: readonly [M, M, M] = [seamX, 0, depth];
    const rearPoint: readonly [M, M, M] = [0, AutoMovieArchetypeMeasure.product([-1, halfBeltH]), depth];

    const sideFrame = AutoMovieArchetypePart.frame({
      base: AutoMovieArchetypeLocalFrame.port(
        AutoMovieArchetypeLocalFrame.quaternion([0, 0, 0], side > 0 ? SPORT_FRAMES.IDENTITY : SPORT_FRAMES.Y_TO_NEG_Y),
        "both",
      ),
      panelMount: AutoMovieArchetypeLocalFrame.port(
        AutoMovieArchetypeLocalFrame.turns([seamX, 0, halfDepth], []),
        "support",
      ),
      frontHinge: AutoMovieArchetypeLocalFrame.port(
        AutoMovieArchetypeLocalFrame.quaternion(frontPoint, SPORT_FRAMES.Y_TO_NEG_X),
        "both",
      ),
      rearHinge: AutoMovieArchetypeLocalFrame.port(
        AutoMovieArchetypeLocalFrame.quaternion(rearPoint, SPORT_FRAMES.Y_TO_NEG_X),
        "both",
      ),
    });

    const panelLeaf = boxLeaf(panelW, beltHeight, depth, SPORT_DRAWINGS.kendoTareBelt);
    const frontFlapLeaf = boxLeaf(
      flapWidth,
      height,
      pad,
      SPORT_DRAWINGS.kendoTareFlap,
      AutoMovieArchetypeLocalFrame.quaternion([0, halfFlapH, AutoMovieArchetypeMeasure.product([-1, halfPad])], SPORT_FRAMES.Y_TO_NEG_X),
    );
    const rearFlapLeaf = boxLeaf(
      rearFlapWidth,
      rearFlapHeight,
      pad,
      SPORT_DRAWINGS.kendoTareFlap,
      AutoMovieArchetypeLocalFrame.quaternion(
        [AutoMovieArchetypeMeasure.product([-0.5 * side, rearFlapWidth]), halfRearH, halfPad],
        SPORT_FRAMES.Y_TO_NEG_X,
      ),
    );

    const sideAssembly = AutoMovieArchetypePart.assemble({
      base: "frame",
      uses: {
        frame: AutoMovieArchetypePart.use(sideFrame),
        panel: AutoMovieArchetypePart.use(panelLeaf),
        frontFlap: AutoMovieArchetypePart.use(frontFlapLeaf),
        rearFlap: AutoMovieArchetypePart.use(rearFlapLeaf),
      },
      joins: {
        panel: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("frame", "panelMount"), AutoMovieArchetypePart.ref("panel", "base")),
        hang: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("frame", "frontHinge"), AutoMovieArchetypePart.ref("frontFlap", "base"), [0, flapSwing]),
        hangRear: AutoMovieArchetypePart.hinge(
          AutoMovieArchetypePart.ref("frame", "rearHinge"),
          AutoMovieArchetypePart.ref("rearFlap", "base"),
          [0, flapSwing],
          { drive: "follower" },
        ),
      },
      ports: { base: AutoMovieArchetypePart.ref("frame", "base") },
      controls: {
        hang: { joint: "hang" },
      },
      rig: {
        couplings: [
          AutoMovieArchetypeCoupling.follow(
            { id: `hangRear${cap}Gear`, leader: "hang", follower: "hangRear" },
            1,
          ),
        ],
      },
    });

    const wrapPort = `wrap${cap}Mount`;
    const useName = `side${cap}`;
    framePorts[wrapPort] = AutoMovieArchetypeLocalFrame.port(
      AutoMovieArchetypeLocalFrame.turns(
        [seamX, 0, 0],
        [{ axis: "y", degrees: angle }, { axis: "x", degrees: side > 0 ? 0 : 180 }],
      ),
      "both",
    );
    uses[useName] = AutoMovieArchetypePart.use(sideAssembly);
    joins[`wrap${cap}`] = AutoMovieArchetypePart.hinge(
      AutoMovieArchetypePart.ref("frame", wrapPort),
      AutoMovieArchetypePart.ref(useName, "base"),
      [AutoMovieArchetypeMeasure.difference(0, beltTurn), beltBend],
    );
  }

  const frame = AutoMovieArchetypePart.frame(framePorts, { wear: wearSite });
  return AutoMovieArchetypePart.assemble({
    base: "frame",
    uses: { frame: AutoMovieArchetypePart.use(frame), ...uses },
    joins,
    controls: {
      wrapLeft: { joint: "wrapLeft" },
      wrapRight: { joint: "wrapRight" },
      hangMiddle: { joint: "hangMiddle" },
      hangLeft: { use: "sideLeft", name: "hang" },
      hangRight: { use: "sideRight", name: "hang" },
    },
    ports: {
      base: AutoMovieArchetypePart.ref("frame", "base"),
      wear: AutoMovieArchetypePart.ref("frame", "wear"),
    },
    sites: {
      wear: AutoMovieArchetypePart.ref("frame", "wear"),
    },
    totalKg: massKg,
    ...(input.pressed === undefined ? {} : { rig: { materials: [{ id: "fabric", pressed: input.pressed }] } }),
  });
}
