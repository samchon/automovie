import { IRONING_SET_REFERENCE } from "./IRONING_SET_REFERENCE";
import { IRONING_SET_IRON_BUILD } from "./IRONING_SET_IRON_BUILD";
import { IRONING_SET_BOARD_BUILD } from "./IRONING_SET_BOARD_BUILD";
import { IRONING_SET_COLORS } from "./IRONING_SET_COLORS";
import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartSurface,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeDraw } from "../../../primitives/assembly/AutoMovieArchetypeDraw";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeCoupling } from "../../../primitives/physics/AutoMovieArchetypeCoupling";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeBar } from "../../../primitives/shapes/AutoMovieArchetypeBar";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import type { AutoMovieArchetypeIroningSet } from "../../../templates/props/AutoMovieArchetypeIroningSet";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Surface = IAutoMovieModelDeclaration.IBind<IAutoMoviePartSurface, string>;

const SHARES = { sole: 2700, shell: 500, boardTop: 250, legBore: 0.9 } as const;
const DEFAULT_DIAL_TURN: number = 270;

function matterOf(
  kind: AutoMovieArchetypeMatter.Kind,
  allocated: boolean,
  color: string,
  density?: number,
) {
  if (allocated) return { ...AutoMovieArchetypeMatter.shared(kind), color };
  if (density !== undefined) return { material: kind, color, weight: { type: "density" as const, kgPerM3: density } };
  return { ...AutoMovieArchetypeMatter.weighed(kind), color };
}

function site(
  xyz: readonly [Measure, Measure, Measure],
  out: readonly [number, number, number],
  along: readonly [number, number, number],
  surface: Surface["surface"],
  material: string,
): Surface {
  return { frame: { type: "facing", xyz, out, along }, surface, material };
}

/** Declare a steam clothes iron or folding ironing board on the origin. */
export function declareIroningSetPart(
  params: AutoMovieArchetypeIroningSet.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeIroningSet.REFERENCE = IRONING_SET_REFERENCE;
  const ironBuild: AutoMovieArchetypeIroningSet.IIronBuild = IRONING_SET_IRON_BUILD;
  const boardBuild: AutoMovieArchetypeIroningSet.IBoardBuild = IRONING_SET_BOARD_BUILD;
  const defaultColors: typeof AutoMovieArchetypeIroningSet.COLORS = IRONING_SET_COLORS;
  if (params.kind === "ironingBoard") {
    const ref = reference.ironingBoard;
    const form = { ...boardBuild, ...params.build };
    const colors = { ...defaultColors.ironingBoard, ...params.colors };
    const height: Measure = params.height ?? ref.height;
    const length: Measure = params.boardLength ?? ref.boardLength;
    const width: Measure = params.boardWidth ?? ref.boardWidth;
    const thick: Measure = params.boardThickness ?? ref.boardThickness;
    const nose: Measure = params.noseLength ?? ref.noseLength;
    const legD: Measure = params.legDiameter ?? ref.legDiameter;
    const restL: Measure = params.restLength ?? ref.restLength;
    const noseW: Measure = params.noseWidth ?? AutoMovieArchetypeMeasure.product([0.4, width]);
    const restW: Measure = params.restWidth ?? AutoMovieArchetypeMeasure.product([0.6, width]);
    const rearZ: Measure = AutoMovieArchetypeMeasure.product([-1, params.rearFoot ?? AutoMovieArchetypeMeasure.product([0.44, length])]);
    const frontZ: Measure = params.frontFoot ?? AutoMovieArchetypeMeasure.product([0.16, length]);
    const outerW: Measure = params.outerFrameWidth ?? AutoMovieArchetypeMeasure.product([0.68, width]);
    const innerW: Measure = params.innerFrameWidth ?? AutoMovieArchetypeMeasure.product([0.48, width]);
    const authored: boolean =
      params.height !== undefined ||
      params.boardLength !== undefined ||
      params.boardWidth !== undefined ||
      params.boardThickness !== undefined ||
      params.noseLength !== undefined ||
      params.legDiameter !== undefined ||
      params.restLength !== undefined ||
      params.build !== undefined;
    const allocated: boolean = params.kg !== undefined || !authored;
    const totalKg: Measure | undefined = params.kg ?? (authored ? undefined : ref.mass);
    const legR: Measure = AutoMovieArchetypeMeasure.product([0.5, legD]);
    const boreR: Measure = AutoMovieArchetypeMeasure.product([SHARES.legBore, legR]);
    const halfL: Measure = AutoMovieArchetypeMeasure.product([0.5, length]);
    const halfW: Measure = AutoMovieArchetypeMeasure.product([0.5, width]);
    const tip: Measure = AutoMovieArchetypeMeasure.product([0.5, noseW]);
    const under: Measure = AutoMovieArchetypeMeasure.difference(height, thick);
    const bearing: Measure = AutoMovieArchetypeMeasure.difference(under, legR);
    const shoulderZ: Measure = AutoMovieArchetypeMeasure.difference(nose, halfL);
    const midZ: Measure = AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([frontZ, rearZ])]);
    const pinY: Measure = AutoMovieArchetypeMeasure.product([0.5, under]);
    const restH: Measure = AutoMovieArchetypeMeasure.product([form.rest, thick]);
    const folded: Measure = AutoMovieArchetypeMeasure.product([form.folded, legD]);
    const drop: Measure = AutoMovieArchetypeMeasure.difference(bearing, folded);
    const foldDeg: Measure = AutoMovieArchetypeMeasure.asin(
      AutoMovieArchetypeMeasure.ratio(AutoMovieArchetypeMeasure.difference(bearing, legR), AutoMovieArchetypeMeasure.difference(frontZ, rearZ)),
    );
    const steel = matterOf("steel", allocated, colors.frame);
    const rubber = matterOf("rubber", allocated, colors.foot);

    const topLeaf: IAutoMoviePartLeaf = AutoMovieArchetypePart.leaf({
      element: {
        ...matterOf("fabric", allocated, colors.cloth, SHARES.boardTop),
        shape: {
          type: "extrusion",
          outer: [
            { x: AutoMovieArchetypeMeasure.product([-1, halfW]), y: halfL },
            { x: halfW, y: halfL },
            { x: halfW, y: shoulderZ },
            { x: tip, y: AutoMovieArchetypeMeasure.product([-1, halfL]) },
            { x: AutoMovieArchetypeMeasure.product([-1, tip]), y: AutoMovieArchetypeMeasure.product([-1, halfL]) },
            { x: AutoMovieArchetypeMeasure.product([-1, halfW]), y: shoulderZ },
          ],
          depth: thick,
        },
      },
      ports: {
        base: { accepts: "both", frame: { type: "facing", xyz: [0, 0, 0], out: [0, 0, -1], along: [1, 0, 0] } },
      },
      sites: {
        boardTop: site([0, AutoMovieArchetypeMeasure.product([-0.5, nose]), AutoMovieArchetypeMeasure.product([-0.5, thick])], [0, 0, -1], [1, 0, 0], { type: "rectangle", width, depth: AutoMovieArchetypeMeasure.difference(length, nose) }, "fabric"),
        taperedNose: site([0, AutoMovieArchetypeMeasure.difference(halfL, AutoMovieArchetypeMeasure.product([0.5, nose])), AutoMovieArchetypeMeasure.product([-0.5, thick])], [0, 0, -1], [1, 0, 0], { type: "rectangle", width: noseW, depth: nose }, "fabric"),
      },
    });
    const restPlate: IAutoMoviePartLeaf = {
      ...AutoMovieArchetypeBlock.part({ matter: steel, width: restW, height: restH, depth: restL }),
      sites: {
        ironRest: site([0, AutoMovieArchetypeMeasure.product([0.5, restH]), 0], [0, 1, 0], [1, 0, 0], { type: "rectangle", width: restW, depth: restL }, "steel"),
      },
    };
    const topAsm = AutoMovieArchetypePart.assemble({
      base: "topRig",
      uses: {
        topRig: AutoMovieArchetypePart.use(
          AutoMovieArchetypePart.frame({
            base: { accepts: "both", frame: { type: "facing", xyz: [0, 0, 0], out: [0, -1, 0], along: [1, 0, 0] } },
            boardMount: { accepts: "support", frame: { type: "facing", xyz: [0, AutoMovieArchetypeMeasure.product([-0.5, thick]), 0], out: [0, 0, -1], along: [1, 0, 0] } },
            restMount: { accepts: "support", frame: { type: "facing", xyz: [0, AutoMovieArchetypeMeasure.product([-1, thick]), AutoMovieArchetypeMeasure.product([-1, AutoMovieArchetypeMeasure.sum([halfL, AutoMovieArchetypeMeasure.product([0.5, restL])])])], out: [0, 1, 0], along: [1, 0, 0] } },
          }),
        ),
        top: AutoMovieArchetypePart.use(topLeaf),
        restPlate: AutoMovieArchetypePart.use(restPlate),
      },
      joins: {
        top: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("topRig", "boardMount"), AutoMovieArchetypePart.ref("top", "base")),
        restPlate: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("topRig", "restMount"), AutoMovieArchetypePart.ref("restPlate", "base")),
      },
      ports: { base: AutoMovieArchetypePart.ref("topRig", "base") },
      sites: {
        boardTop: AutoMovieArchetypePart.ref("top", "boardTop"),
        taperedNose: AutoMovieArchetypePart.ref("top", "taperedNose"),
        ironRest: AutoMovieArchetypePart.ref("restPlate", "ironRest"),
      },
    });
    const legBar = (x: Measure, z0: Measure, z1: Measure) =>
      AutoMovieArchetypeBar.between({ matter: steel, from: [x, 0, z0], to: [x, AutoMovieArchetypeMeasure.difference(bearing, legR), z1], radius: legR, bore: boreR });
    const innerAsm = AutoMovieArchetypePart.assemble({
      base: "innerRig",
      uses: {
        innerRig: AutoMovieArchetypePart.use(
          AutoMovieArchetypePart.frame({
            pivot: { accepts: "both", frame: { type: "facing", xyz: [0, 0, 0], out: [-1, 0, 0], along: [0, 1, 0] } },
            origin: { accepts: "support", frame: { type: "facing", xyz: [0, AutoMovieArchetypeMeasure.difference(legR, pinY), AutoMovieArchetypeMeasure.product([-1, midZ])], out: [0, 1, 0], along: [1, 0, 0] } },
          }),
        ),
        innerLeft: AutoMovieArchetypePart.use(legBar(AutoMovieArchetypeMeasure.product([0.5, innerW]), frontZ, rearZ)),
        innerRight: AutoMovieArchetypePart.use(legBar(AutoMovieArchetypeMeasure.product([-0.5, innerW]), frontZ, rearZ)),
        innerFoot: AutoMovieArchetypePart.use(AutoMovieArchetypeBar.between({ matter: rubber, from: [AutoMovieArchetypeMeasure.product([-0.5, width]), 0, frontZ], to: [AutoMovieArchetypeMeasure.product([0.5, width]), 0, frontZ], radius: legR })),
      },
      joins: {
        innerLeft: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("innerRig", "origin"), AutoMovieArchetypePart.ref("innerLeft", "base")),
        innerRight: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("innerRig", "origin"), AutoMovieArchetypePart.ref("innerRight", "base")),
        innerFoot: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("innerRig", "origin"), AutoMovieArchetypePart.ref("innerFoot", "base")),
      },
      ports: { base: AutoMovieArchetypePart.ref("innerRig", "pivot") },
    });
    const outerAsm = AutoMovieArchetypePart.assemble({
      base: "outerRig",
      uses: {
        outerRig: AutoMovieArchetypePart.use(
          AutoMovieArchetypePart.frame({
            pivot: { accepts: "both", frame: { type: "facing", xyz: [0, 0, 0], out: [1, 0, 0], along: [0, 1, 0] } },
            origin: { accepts: "support", frame: { type: "facing", xyz: [0, 0, AutoMovieArchetypeMeasure.product([-1, rearZ])], out: [0, 1, 0], along: [1, 0, 0] } },
            pinMount: { accepts: "support", frame: { type: "facing", xyz: [0, AutoMovieArchetypeMeasure.difference(pinY, legR), AutoMovieArchetypeMeasure.difference(midZ, rearZ)], out: [-1, 0, 0], along: [0, 1, 0] } },
          }),
        ),
        outerLeft: AutoMovieArchetypePart.use(legBar(AutoMovieArchetypeMeasure.product([0.5, outerW]), rearZ, frontZ)),
        outerRight: AutoMovieArchetypePart.use(legBar(AutoMovieArchetypeMeasure.product([-0.5, outerW]), rearZ, frontZ)),
        outerFoot: AutoMovieArchetypePart.use(AutoMovieArchetypeBar.between({ matter: rubber, from: [AutoMovieArchetypeMeasure.product([-0.5, width]), 0, rearZ], to: [AutoMovieArchetypeMeasure.product([0.5, width]), 0, rearZ], radius: legR })),
        crossPin: AutoMovieArchetypePart.use(AutoMovieArchetypeBar.between({ matter: steel, from: [AutoMovieArchetypeMeasure.product([-0.5, outerW]), AutoMovieArchetypeMeasure.difference(pinY, legR), midZ], to: [AutoMovieArchetypeMeasure.product([0.5, outerW]), AutoMovieArchetypeMeasure.difference(pinY, legR), midZ], radius: legR })),
        inner: AutoMovieArchetypePart.use(innerAsm),
      },
      joins: {
        outerLeft: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("outerRig", "origin"), AutoMovieArchetypePart.ref("outerLeft", "base")),
        outerRight: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("outerRig", "origin"), AutoMovieArchetypePart.ref("outerRight", "base")),
        outerFoot: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("outerRig", "origin"), AutoMovieArchetypePart.ref("outerFoot", "base")),
        crossPin: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("outerRig", "origin"), AutoMovieArchetypePart.ref("crossPin", "base")),
        innerFrame: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("outerRig", "pinMount"), AutoMovieArchetypePart.ref("inner", "base"), [0, AutoMovieArchetypeMeasure.product([2, foldDeg])], { drive: "follower" }),
      },
      ports: { base: AutoMovieArchetypePart.ref("outerRig", "pivot") },
      controls: { innerFrame: { joint: "innerFrame" } },
    });
    const rig = AutoMovieArchetypePart.frame({
      floor: { accepts: "support", frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] } },
      topMount: { accepts: "support", frame: { type: "facing", xyz: [0, height, 0], out: [0, -1, 0], along: [1, 0, 0] } },
      outerMount: { accepts: "support", frame: { type: "facing", xyz: [0, legR, rearZ], out: [1, 0, 0], along: [0, 1, 0] } },
    });
    return AutoMovieArchetypePart.assemble({
      base: "rig",
      ...(totalKg === undefined ? {} : { totalKg }),
      uses: {
        rig: AutoMovieArchetypePart.use(rig),
        board: AutoMovieArchetypePart.use(topAsm),
        outer: AutoMovieArchetypePart.use(outerAsm),
      },
      joins: {
        boardHeight: AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("rig", "topMount"), AutoMovieArchetypePart.ref("board", "base"), [0, drop]),
        outerFrame: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("rig", "outerMount"), AutoMovieArchetypePart.ref("outer", "base"), [0, foldDeg], { drive: "follower" }),
      },
      ports: { base: AutoMovieArchetypePart.ref("rig", "floor") },
      controls: {
        boardHeight: { joint: "boardHeight" },
        outerFrame: { joint: "outerFrame" },
        innerFrame: AutoMovieArchetypePart.ref("outer", "innerFrame"),
      },
      rig: {
        couplings: [
          AutoMovieArchetypeCoupling.swing(
            { id: "outerRest", leader: "boardHeight", follower: "outerFrame" },
            { point: { part: "outer" }, against: { part: "board" }, along: { x: 0, y: 1, z: 0 } },
          ),
          AutoMovieArchetypeCoupling.follow({ id: "innerRest", leader: "outerFrame", follower: "innerFrame" }, 2),
        ],
      },
      sites: {
        boardTop: AutoMovieArchetypePart.ref("board", "boardTop"),
        taperedNose: AutoMovieArchetypePart.ref("board", "taperedNose"),
        ironRest: AutoMovieArchetypePart.ref("board", "ironRest"),
      },
    });
  }

  // Default: clothesIron.
  const ref = reference.clothesIron;
  const form = { ...ironBuild, ...params.build };
  const colors = { ...defaultColors.clothesIron, ...params.colors };
  const length: Measure = params.soleLength ?? ref.soleLength;
  const width: Measure = params.soleWidth ?? ref.soleWidth;
  const sole: Measure = params.soleThickness ?? ref.soleThickness;
  const bodyH: Measure = params.bodyHeight ?? ref.bodyHeight;
  const rise: Measure = params.handleHeight ?? ref.handleHeight;
  const dialD: Measure = params.dialDiameter ?? ref.dialDiameter;
  const travel: Measure = params.buttonTravel ?? ref.buttonTravel;
  const heelW: Measure = params.heelWidth ?? AutoMovieArchetypeMeasure.product([0.72, width]);
  const buttonZ: Measure = params.buttonAhead ?? AutoMovieArchetypeMeasure.product([0.05, length]);
  const dialZ: Measure = AutoMovieArchetypeMeasure.product([-1, params.dialBehind ?? AutoMovieArchetypeMeasure.product([0.08, length])]);
  const handleR: Measure = AutoMovieArchetypeMeasure.product([0.5, params.handleDiameter ?? ref.handleDiameter]);
  const buttonR: Measure = AutoMovieArchetypeMeasure.product([0.5, params.buttonDiameter ?? ref.buttonDiameter]);
  const halfL: Measure = AutoMovieArchetypeMeasure.product([0.5, length]);
  const heelZ: Measure = AutoMovieArchetypeMeasure.product([-0.5, length]);
  const shoulderY: Measure = AutoMovieArchetypeMeasure.sum([sole, bodyH]);
  const barY: Measure = AutoMovieArchetypeMeasure.sum([shoulderY, rise]);
  const heelDepth: Measure = AutoMovieArchetypeMeasure.product([form.heel.deep, length]);
  const heelH: Measure = AutoMovieArchetypeMeasure.sum([bodyH, rise, handleR]);
  const buttonTopY: Measure = AutoMovieArchetypeMeasure.sum([barY, handleR, AutoMovieArchetypeMeasure.product([form.button, travel])]);
  const buttonH: Measure = AutoMovieArchetypeMeasure.difference(buttonTopY, barY);
  const dialH: Measure = AutoMovieArchetypeMeasure.product([form.dial, dialD]);
  const authored: boolean =
    params.soleLength !== undefined ||
    params.soleWidth !== undefined ||
    params.soleThickness !== undefined ||
    params.bodyHeight !== undefined ||
    params.handleHeight !== undefined ||
    params.handleDiameter !== undefined ||
    params.dialDiameter !== undefined ||
    params.buttonDiameter !== undefined ||
    params.build !== undefined ||
    params.heelWidth !== undefined;
  const allocated: boolean = params.kg !== undefined || !authored;
  const totalKg: Measure | undefined = params.kg ?? (authored ? undefined : ref.mass);
  const edge = [
    ...form.plan,
    { across: 0, along: 1 },
    ...form.plan.map(({ across, along }) => ({ across: -across, along })).reverse(),
  ];
  const plastic = matterOf("plastic", allocated, colors.shell, SHARES.shell);

  const soleLeaf: IAutoMoviePartLeaf = AutoMovieArchetypePart.leaf({
    element: {
      ...matterOf("steel", allocated, colors.sole, SHARES.sole),
      shape: {
        type: "extrusion",
        outer: edge.map((p) => ({ x: AutoMovieArchetypeMeasure.product([0.5 * p.across, width]), y: AutoMovieArchetypeMeasure.difference(halfL, AutoMovieArchetypeMeasure.product([p.along, length])) })),
        depth: sole,
      },
    },
    ports: { base: { accepts: "both", frame: { type: "facing", xyz: [0, 0, 0], out: [0, 0, -1], along: [1, 0, 0] } } },
    sites: {
      soleplate: site(
        [0, 0, AutoMovieArchetypeMeasure.product([0.5, sole])],
        [0, 0, 1],
        [1, 0, 0],
        {
          type: "patch",
          outline: edge.map((p) => ({ x: AutoMovieArchetypeMeasure.product([0.5 * p.across, width]), z: AutoMovieArchetypeMeasure.difference(halfL, AutoMovieArchetypeMeasure.product([p.along, length])) })),
        },
        "steel",
      ),
    },
  });
  const bodyLeaf: IAutoMoviePartLeaf = AutoMovieArchetypePart.leaf({
    element: {
      ...plastic,
      shape: {
        type: "loft",
        outer: ([
          [sole, form.foot],
          [AutoMovieArchetypeMeasure.sum([sole, AutoMovieArchetypeMeasure.product([form.waist.up, bodyH])]), form.waist],
          [shoulderY, form.top],
        ] as const).map(([y, lv]) =>
          edge.map((p) => ({
            x: AutoMovieArchetypeMeasure.product([0.5 * p.across * lv.wide, width]),
            y,
            z: AutoMovieArchetypeMeasure.product([p.along * lv.long - form.back, length]),
          })),
        ),
      },
    },
    ports: { base: { accepts: "both", frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] } } },
  });
  const heelPlate: IAutoMoviePartLeaf = {
    ...AutoMovieArchetypeBlock.part({ matter: plastic, width: heelW, height: heelH, depth: heelDepth }),
    sites: {
      heelRest: site([0, 0, AutoMovieArchetypeMeasure.product([-0.5, heelDepth])], [0, 0, -1], [1, 0, 0], { type: "rectangle", width: heelW, depth: barY }, "plastic"),
    },
  };
  const handleLeaf: IAutoMoviePartLeaf = {
    ...AutoMovieArchetypeBar.bent({
      matter: matterOf("plastic", allocated, colors.grip),
      points: [
        [0, barY, AutoMovieArchetypeMeasure.sum([heelZ, handleR])],
        [0, barY, AutoMovieArchetypeMeasure.product([form.bar.front, length])],
        [0, AutoMovieArchetypeMeasure.sum([shoulderY, AutoMovieArchetypeMeasure.product([form.bar.bend, rise])]), AutoMovieArchetypeMeasure.product([form.bar.foot, length])],
        [0, shoulderY, AutoMovieArchetypeMeasure.product([form.bar.foot, length])],
      ],
      radius: handleR,
    }),
    sites: {
      grip: site(
        [0, barY, AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.sum([heelZ, heelDepth]), AutoMovieArchetypeMeasure.difference(buttonZ, buttonR)])])],
        [0, 1, 0],
        [0, 0, 1],
        { type: "span", length: AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.difference(buttonZ, buttonR), AutoMovieArchetypeMeasure.sum([heelZ, heelDepth])), radius: handleR },
        "plastic",
      ),
    },
  };
  const buttonLeaf: IAutoMoviePartLeaf = {
    ...AutoMovieArchetypeTurned.solid({
      matter: matterOf("plastic", allocated, colors.button),
      stations: [
        { y: 0, radius: buttonR },
        { y: buttonH, radius: buttonR },
      ],
    }),
    sites: {
      steamButtonPush: site([0, buttonH, 0], [0, 1, 0], [1, 0, 0], { type: "round", radius: buttonR }, "plastic"),
    },
  };
  const dialLeaf: IAutoMoviePartLeaf = AutoMovieArchetypeTurned.solid({
    matter: matterOf("plastic", allocated, colors.dial),
    stations: [
      { y: 0, radius: AutoMovieArchetypeMeasure.product([0.5, dialD]) },
      { y: dialH, radius: AutoMovieArchetypeMeasure.product([0.5, dialD]) },
    ],
  });
  const dialMarkLeaf: IAutoMoviePartLeaf = AutoMovieArchetypeBlock.part({
    matter: matterOf("plastic", allocated, colors.mark),
    width: AutoMovieArchetypeMeasure.product([form.mark.wide, dialD]),
    height: AutoMovieArchetypeMeasure.product([form.mark.high, dialD]),
    depth: AutoMovieArchetypeMeasure.product([form.mark.long, dialD]),
  });
  const dialAsm: IAutoMoviePartAssembly = AutoMovieArchetypePart.assemble({
    base: "dialRig",
    uses: {
      dialRig: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.frame({
          base: { accepts: "both", frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] } },
          markMount: {
            accepts: "support",
            frame: {
              type: "facing",
              xyz: [0, dialH, AutoMovieArchetypeMeasure.product([0.5 * form.mark.long, dialD])],
              out: [0, 1, 0],
              along: [1, 0, 0],
            },
          },
        }),
      ),
      dialKnob: AutoMovieArchetypePart.use(dialLeaf),
      dialMark: AutoMovieArchetypePart.use(dialMarkLeaf),
    },
    joins: {
      dialKnob: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("dialRig", "base"), AutoMovieArchetypePart.ref("dialKnob", "base")),
      dialMark: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("dialRig", "markMount"), AutoMovieArchetypePart.ref("dialMark", "base")),
    },
    ports: { base: AutoMovieArchetypePart.ref("dialRig", "base") },
  });
  const rig = AutoMovieArchetypePart.frame({
    floor: { accepts: "support", frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] } },
    soleMount: { accepts: "support", frame: { type: "facing", xyz: [0, AutoMovieArchetypeMeasure.product([0.5, sole]), 0], out: [0, 0, -1], along: [1, 0, 0] } },
    heelMount: { accepts: "support", frame: { type: "facing", xyz: [0, sole, AutoMovieArchetypeMeasure.sum([heelZ, AutoMovieArchetypeMeasure.product([0.5, heelDepth])])], out: [0, 1, 0], along: [1, 0, 0] } },
    buttonMount: { accepts: "support", frame: { type: "facing", xyz: [0, buttonTopY, buttonZ], out: [0, -1, 0], along: [1, 0, 0] } },
    dialMount: { accepts: "support", frame: { type: "facing", xyz: [0, shoulderY, dialZ], out: [0, 1, 0], along: [1, 0, 0] } },
  });
  const uses: Record<string, IAutoMoviePartUse> = {
    rig: AutoMovieArchetypePart.use(rig),
    soleplate: AutoMovieArchetypePart.use(soleLeaf),
    body: AutoMovieArchetypePart.use(bodyLeaf),
    heelPlate: AutoMovieArchetypePart.use(heelPlate),
    handle: AutoMovieArchetypePart.use(handleLeaf),
    button: AutoMovieArchetypePart.use(buttonLeaf),
    dialKnob: AutoMovieArchetypePart.use(dialAsm),
  };
  const draw =
    params.gripRoom === undefined
      ? undefined
      : AutoMovieArchetypeDraw.draw<"handleHeight" | "gripRoom" | "handleDiameter">({
          family: "ironingSet",
          units: { handleHeight: "m", gripRoom: "m", handleDiameter: "m" },
          fixed: {
            ...(typeof rise === "number" ? { handleHeight: rise } : {}),
            ...(typeof params.gripRoom === "number" ? { gripRoom: params.gripRoom } : {}),
            ...(typeof params.handleDiameter === "number"
              ? { handleDiameter: params.handleDiameter }
              : { handleDiameter: ref.handleDiameter }),
          },
          constraints: [
            AutoMovieArchetypeDraw.constraint<"handleHeight" | "gripRoom" | "handleDiameter">({
              terms: { handleHeight: 1, gripRoom: -1, handleDiameter: -0.5 },
              minimum: 0,
              reason: "Fingers need room between the handle and the dial.",
            }),
          ],
        });
  return AutoMovieArchetypePart.assemble({
    base: "rig",
    ...(draw === undefined ? {} : { draw }),
    ...(totalKg === undefined ? {} : { totalKg }),
    uses,
    joins: {
      soleplate: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "soleMount"), AutoMovieArchetypePart.ref("soleplate", "base")),
      body: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "floor"), AutoMovieArchetypePart.ref("body", "base")),
      heelPlate: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "heelMount"), AutoMovieArchetypePart.ref("heelPlate", "base")),
      handle: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "floor"), AutoMovieArchetypePart.ref("handle", "base")),
      steamButton: AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("rig", "buttonMount"), AutoMovieArchetypePart.ref("button", "base"), [0, travel]),
      dial: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("rig", "dialMount"), AutoMovieArchetypePart.ref("dialKnob", "base"), [0, params.dialTurn ?? DEFAULT_DIAL_TURN]),
    },
    ports: { base: AutoMovieArchetypePart.ref("rig", "floor") },
    controls: {
      steamButton: { joint: "steamButton" },
      dial: { joint: "dial" },
    },
    sites: {
      grip: AutoMovieArchetypePart.ref("handle", "grip"),
      soleplate: AutoMovieArchetypePart.ref("soleplate", "soleplate"),
      heelRest: AutoMovieArchetypePart.ref("heelPlate", "heelRest"),
      steamButtonPush: AutoMovieArchetypePart.ref("button", "steamButtonPush"),
    },
  });
}
