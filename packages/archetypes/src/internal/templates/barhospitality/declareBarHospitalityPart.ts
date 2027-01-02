import { BAR_HOSPITALITY_REFERENCE } from "./BAR_HOSPITALITY_REFERENCE";
import { BAR_HOSPITALITY_BUILD } from "./BAR_HOSPITALITY_BUILD";
import { BAR_HOSPITALITY_COLORS } from "./BAR_HOSPITALITY_COLORS";
import { BAR_HOSPITALITY_SHAKER_COLOR } from "./BAR_HOSPITALITY_SHAKER_COLOR";
import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartSurface,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeStream } from "../../../primitives/media/AutoMovieArchetypeStream";
import { AutoMovieArchetypeMatter } from "../../../primitives/physics/AutoMovieArchetypeMatter";
import { AutoMovieArchetypeBar } from "../../../primitives/shapes/AutoMovieArchetypeBar";
import { AutoMovieArchetypeBlock } from "../../../primitives/shapes/AutoMovieArchetypeBlock";
import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import type { AutoMovieArchetypeBarHospitality } from "../../../templates/props/AutoMovieArchetypeBarHospitality";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Surface = IAutoMovieModelDeclaration.IBind<IAutoMoviePartSurface, string>;

const HOLLOW = { housing: 257, tray: 600, grid: 1300, wand: 3000 } as const;
const HOUSING_BEVEL: number = 0.03;
const HANDLE_PROFILE = [
  [0, 0.5],
  [0.09, 0.9],
  [0.2, 0.86],
  [0.42, 1],
  [0.62, 1],
  [0.78, 0.95],
  [0.89, 1],
  [0.96, 0.92],
  [1, 0.4],
] as const;

function matterOf(
  kind: AutoMovieArchetypeMatter.Kind,
  allocated: boolean,
  color: string,
  density?: number,
) {
  if (allocated) {
    return { ...AutoMovieArchetypeMatter.shared(kind), color };
  }
  if (density !== undefined) {
    return {
      material: kind,
      color,
      weight: { type: "density" as const, kgPerM3: density },
    };
  }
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

function turnedLeaf(
  matter: AutoMovieArchetypeTurned.ISolidInput["matter"],
  stations: readonly AutoMovieArchetypeTurned.IStation[],
  sites?: IAutoMoviePartLeaf["sites"],
): IAutoMoviePartLeaf {
  const [first, second, ...rest] = stations;
  const base: IAutoMoviePartLeaf =
    first !== undefined && second !== undefined
      ? AutoMovieArchetypeTurned.solid({ matter, stations: [first, second, ...rest] })
      : AutoMovieArchetypePart.leaf({
          element: {
            ...matter,
            shape: {
              type: "tube",
              stations: stations.map(({ y, radius, bore }) => ({
                y,
                outer: radius,
                ...(bore !== undefined ? { inner: bore } : {}),
              })),
            },
          },
          ports: {
            base: {
              frame: { type: "turns", xyz: [0, first?.y ?? 0, 0], turns: [] },
              accepts: "both",
            },
          },
        });
  return sites === undefined ? base : { ...base, sites };
}

function buildTamperLeaves(
  tamperDiameter: Measure,
  tamperHeight: Measure,
  build: AutoMovieArchetypeBarHospitality.ITamperBuild,
  colors: Readonly<Record<AutoMovieArchetypeBarHospitality.TamperColored, string>>,
  allocated: boolean,
): { readonly face: IAutoMoviePartLeaf; readonly knob: IAutoMoviePartLeaf; readonly faceHeight: Measure } {
  const radius: Measure = AutoMovieArchetypeMeasure.product([0.5, tamperDiameter]);
  const faceHeight: Measure = AutoMovieArchetypeMeasure.product([build.tamperFace, tamperHeight]);
  const knobHeight: Measure = AutoMovieArchetypeMeasure.difference(tamperHeight, faceHeight);
  const face: IAutoMoviePartLeaf = {
    ...AutoMovieArchetypeTurned.solid({
      matter: matterOf("steel", allocated, colors.tamperFace),
      stations: [
        { y: 0, radius },
        { y: faceHeight, radius },
      ],
    }),
    sites: {
      seat: site([0, 0, 0], [0, -1, 0], [1, 0, 0], { type: "round", radius }, "steel"),
    },
  };
  const knob: IAutoMoviePartLeaf = turnedLeaf(
    matterOf("wood", allocated, colors.tamperKnob),
    build.tamperKnob.map(([h, r]) => ({
      y: AutoMovieArchetypeMeasure.product([h, knobHeight]),
      radius: AutoMovieArchetypeMeasure.product([r, radius]),
    })),
    {
      tamper: site(
        [0, AutoMovieArchetypeMeasure.product([0.5, knobHeight]), 0],
        [0, 0, 1],
        [0, 1, 0],
        { type: "span", length: knobHeight, radius },
        "wood",
      ),
    },
  );
  return { face, knob, faceHeight };
}

/** Declare a cocktail shaker, its cap, an espresso machine or a tamper on the origin. */
export function declareBarHospitalityPart(
  params: AutoMovieArchetypeBarHospitality.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeBarHospitality.REFERENCE = BAR_HOSPITALITY_REFERENCE;
  const builds: typeof AutoMovieArchetypeBarHospitality.BUILD = BAR_HOSPITALITY_BUILD;
  const defaultColors: typeof AutoMovieArchetypeBarHospitality.COLORS = BAR_HOSPITALITY_COLORS;
  const shakerColor: string = BAR_HOSPITALITY_SHAKER_COLOR;
  if (params.kind === "shakerCap") {
    const ref = reference.shakerCap;
    const build = { ...builds.shakerCap, ...params.build };
    const height: Measure = params.capHeight ?? ref.capHeight;
    const wall: Measure = params.wallThickness ?? ref.wallThickness;
    const neck: Measure = AutoMovieArchetypeMeasure.product([0.5, params.neckDiameter ?? ref.neckDiameter]);
    const radius: Measure = AutoMovieArchetypeMeasure.sum([neck, wall]);
    const crown: Measure = AutoMovieArchetypeMeasure.product([build.crown, radius]);
    const under: Measure = AutoMovieArchetypeMeasure.difference(height, wall);
    const held: Measure = AutoMovieArchetypeMeasure.product([build.straight, height]);
    const authored: boolean =
      params.capHeight !== undefined ||
      params.wallThickness !== undefined ||
      params.neckDiameter !== undefined ||
      params.neckHeight !== undefined ||
      params.build !== undefined;
    const allocated: boolean = params.kg !== undefined || !authored;
    const totalKg: Measure | undefined = params.kg ?? (authored ? undefined : ref.mass);
    const steel = matterOf("steel", allocated, params.color ?? shakerColor);
    const wallLeaf: IAutoMoviePartLeaf = {
      ...AutoMovieArchetypeTurned.solid({
        matter: steel,
        stations: [
          { y: 0, radius, bore: neck },
          { y: held, radius, bore: neck },
          { y: under, radius: crown, bore: AutoMovieArchetypeMeasure.difference(crown, wall) },
        ],
      }),
      sites: {
        grip: site(
          [0, AutoMovieArchetypeMeasure.product([0.5, held]), 0],
          [0, 0, 1],
          [0, 1, 0],
          { type: "span", length: held, radius },
          "steel",
        ),
        seat: site(
          [0, 0, 0],
          [0, -1, 0],
          [1, 0, 0],
          { type: "round", radius: AutoMovieArchetypeMeasure.sum([neck, AutoMovieArchetypeMeasure.product([0.5, wall])]), thickness: wall },
          "steel",
        ),
      },
    };
    const topLeaf: IAutoMoviePartLeaf = AutoMovieArchetypeTurned.solid({
      matter: steel,
      stations: [
        { y: 0, radius: crown },
        { y: wall, radius: crown },
      ],
    });
    const rig = AutoMovieArchetypePart.frame({
      floor: { accepts: "support", frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] } },
      topMount: { accepts: "support", frame: { type: "facing", xyz: [0, under, 0], out: [0, 1, 0], along: [1, 0, 0] } },
    });
    return AutoMovieArchetypePart.assemble({
      base: "rig",
      ...(totalKg === undefined ? {} : { totalKg }),
      uses: {
        rig: AutoMovieArchetypePart.use(rig),
        wall: AutoMovieArchetypePart.use(wallLeaf),
        top: AutoMovieArchetypePart.use(topLeaf),
      },
      joins: {
        wall: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "floor"), AutoMovieArchetypePart.ref("wall", "base")),
        top: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "topMount"), AutoMovieArchetypePart.ref("top", "base")),
      },
      ports: { base: AutoMovieArchetypePart.ref("rig", "floor") },
      sites: {
        grip: AutoMovieArchetypePart.ref("wall", "grip"),
        seat: AutoMovieArchetypePart.ref("wall", "seat"),
      },
    });
  }

  if (params.kind === "tamper") {
    const ref = reference.tamper;
    const build = { ...builds.tamper, ...params.build };
    const palette = { ...defaultColors.tamper, ...params.colors };
    const diameter: Measure = params.tamperDiameter ?? ref.tamperDiameter;
    const height: Measure = params.tamperHeight ?? ref.tamperHeight;
    const authored: boolean =
      params.tamperDiameter !== undefined ||
      params.tamperHeight !== undefined ||
      params.build !== undefined;
    const allocated: boolean = params.kg !== undefined || !authored;
    const totalKg: Measure | undefined = params.kg ?? (authored ? undefined : ref.mass);
    const { face, knob, faceHeight } = buildTamperLeaves(diameter, height, build, palette, allocated);
    const rig = AutoMovieArchetypePart.frame({
      floor: { accepts: "support", frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] } },
      knobMount: { accepts: "support", frame: { type: "facing", xyz: [0, faceHeight, 0], out: [0, 1, 0], along: [1, 0, 0] } },
    });
    return AutoMovieArchetypePart.assemble({
      base: "rig",
      ...(totalKg === undefined ? {} : { totalKg }),
      uses: {
        rig: AutoMovieArchetypePart.use(rig),
        face: AutoMovieArchetypePart.use(face),
        knob: AutoMovieArchetypePart.use(knob),
      },
      joins: {
        face: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "floor"), AutoMovieArchetypePart.ref("face", "base")),
        knob: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "knobMount"), AutoMovieArchetypePart.ref("knob", "base")),
      },
      ports: { base: AutoMovieArchetypePart.ref("rig", "floor") },
      sites: {
        tamper: AutoMovieArchetypePart.ref("knob", "tamper"),
        seat: AutoMovieArchetypePart.ref("face", "seat"),
      },
    });
  }

  if (params.kind === "espressoMachine") {
    const ref = reference.espressoMachine;
    const build = { ...builds.espressoMachine, ...params.build };
    const palette = { ...defaultColors.espressoMachine, ...params.colors };
    const width: Measure = params.width ?? ref.width;
    const depth: Measure = params.depth ?? ref.depth;
    const height: Measure = params.height ?? ref.height;
    const plinth: Measure = params.plinthHeight ?? ref.plinthHeight;
    const column: Measure = params.columnDepth ?? ref.columnDepth;
    const head: Measure = params.headHeight ?? ref.headHeight;
    const groupDiam: Measure = params.groupDiameter ?? ref.groupDiameter;
    const groupDrop: Measure = params.groupDrop ?? ref.groupDrop;
    const basketHeight: Measure = params.basketHeight ?? ref.basketHeight;
    const handleLength: Measure = params.handleLength ?? ref.handleLength;
    const handleDiameter: Measure = params.handleDiameter ?? ref.handleDiameter;
    const trayDepth: Measure = params.trayDepth ?? ref.trayDepth;
    const trayHeight: Measure = params.trayHeight ?? ref.trayHeight;
    const wandDiameter: Measure = params.wandDiameter ?? ref.wandDiameter;
    const wandLength: Measure = params.wandLength ?? ref.wandLength;
    const buttonDiameter: Measure = params.buttonDiameter ?? ref.buttonDiameter;
    const travel: Measure = params.buttonTravel ?? ref.buttonTravel;
    const tamperDiameter: Measure = params.tamperDiameter ?? ref.tamperDiameter;
    const tamperHeight: Measure = params.tamperHeight ?? ref.tamperHeight;
    const authored: boolean =
      params.width !== undefined ||
      params.depth !== undefined ||
      params.height !== undefined ||
      params.build !== undefined ||
      params.tamper === false;
    const allocated: boolean = params.kg !== undefined || !authored;
    const totalKg: Measure | undefined = params.kg ?? (authored ? undefined : ref.mass);

    const halfDepth: Measure = AutoMovieArchetypeMeasure.product([0.5, depth]);
    const under: Measure = AutoMovieArchetypeMeasure.difference(height, head);
    const columnH: Measure = AutoMovieArchetypeMeasure.difference(under, plinth);
    const groupR: Measure = AutoMovieArchetypeMeasure.product([0.5, groupDiam]);
    const spoutZ: Measure = AutoMovieArchetypeMeasure.difference(halfDepth, groupDiam);
    const seatY: Measure = AutoMovieArchetypeMeasure.difference(under, groupDrop);
    const deep: Measure = AutoMovieArchetypeMeasure.product([build.cupHeight, basketHeight]);
    const cupR: Measure = AutoMovieArchetypeMeasure.product([build.cupOuter, groupR]);
    const handleR: Measure = AutoMovieArchetypeMeasure.product([0.5, handleDiameter]);
    const near: Measure = AutoMovieArchetypeMeasure.product([build.gripStart, groupR]);
    const held: Measure = AutoMovieArchetypeMeasure.difference(handleLength, near);
    const trayW: Measure = AutoMovieArchetypeMeasure.product([build.trayWidth, width]);
    const gridH: Measure = AutoMovieArchetypeMeasure.product([build.gridHeight, trayHeight]);
    const trayTop: Measure = AutoMovieArchetypeMeasure.sum([plinth, trayHeight]);
    const trayZ: Measure = AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.difference(depth, trayDepth)]);
    const wandR: Measure = AutoMovieArchetypeMeasure.product([0.5, wandDiameter]);
    const wandX: Measure = AutoMovieArchetypeMeasure.product([-build.wandPlace, width]);
    const wandY: Measure = AutoMovieArchetypeMeasure.difference(under, wandDiameter);
    const buttonR: Measure = AutoMovieArchetypeMeasure.product([0.5, buttonDiameter]);
    const stand: Measure = AutoMovieArchetypeMeasure.product([build.buttonStand, travel]);
    const panelY: Measure = AutoMovieArchetypeMeasure.sum([under, AutoMovieArchetypeMeasure.product([0.5, head])]);
    const pipeR: Measure = AutoMovieArchetypeMeasure.product([build.spoutRadius, basketHeight]);
    const pipeL: Measure = AutoMovieArchetypeMeasure.product([build.spoutLength, basketHeight]);
    const pipeY: Measure = AutoMovieArchetypeMeasure.difference(
      seatY,
      AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.difference(1, build.spoutLength), basketHeight]),
    );
    const beside: Measure = AutoMovieArchetypeMeasure.product([build.spoutPlace, groupR]);
    const neckFromZ: Measure = AutoMovieArchetypeMeasure.product([build.portafilterNeck.from, groupR]);
    const neckR: Measure = AutoMovieArchetypeMeasure.product([build.portafilterNeck.thick, handleR]);

    const housingMatter = matterOf("steel", allocated, palette.body, HOLLOW.housing);
    const darkMatter = matterOf("steel", allocated, palette.dark, HOLLOW.tray);
    const brightMatter = matterOf("steel", allocated, palette.bright, HOLLOW.grid);
    const filterMatter = matterOf("steel", allocated, palette.filter);

    const plinthLeaf = AutoMovieArchetypeBlock.part({
      matter: housingMatter,
      width,
      height: plinth,
      depth,
      drawing: AutoMovieArchetypeFinish.eased({ edge: HOUSING_BEVEL }),
    });
    const columnLeaf = AutoMovieArchetypeBlock.part({
      matter: housingMatter,
      width,
      height: columnH,
      depth: column,
      drawing: AutoMovieArchetypeFinish.eased({ edge: HOUSING_BEVEL }),
    });
    const headLeaf = AutoMovieArchetypeBlock.part({
      matter: housingMatter,
      width,
      height: head,
      depth,
      drawing: AutoMovieArchetypeFinish.eased({ edge: HOUSING_BEVEL }),
    });
    const trayLeaf: IAutoMoviePartLeaf = {
      ...AutoMovieArchetypeBlock.part({
        matter: darkMatter,
        width: trayW,
        height: AutoMovieArchetypeMeasure.difference(trayHeight, gridH),
        depth: trayDepth,
      }),
      sites: {
        cupTop: {
          ...site(
            [0, AutoMovieArchetypeMeasure.product([0.5, trayHeight]), 0],
            [0, 1, 0],
            [1, 0, 0],
            { type: "rectangle", width: trayW, depth: trayDepth },
            "steel",
          ),
          height: build.cupRoom,
        },
      },
    };
    const slotCorner = (x: 1 | -1, y: 1 | -1) => ({
      x: AutoMovieArchetypeMeasure.product([0.5, x, trayW]),
      y: AutoMovieArchetypeMeasure.product([0.5, y, trayDepth]),
    });
    const slotHole = (share: number) =>
      ([
        [-1, -1],
        [1, -1],
        [1, 1],
        [-1, 1],
      ] as const).map(([x, y]) => ({
        x: AutoMovieArchetypeMeasure.product([
          AutoMovieArchetypeMeasure.sum([share, AutoMovieArchetypeMeasure.product([0.5, x, build.slotWidth])]),
          trayW,
        ]),
        y: AutoMovieArchetypeMeasure.product([0.5, y, build.slotLength, trayDepth]),
      }));
    const trayGrid: IAutoMoviePartLeaf = AutoMovieArchetypePart.leaf({
      element: {
        ...brightMatter,
        shape: {
          type: "extrusion",
          outer: [slotCorner(-1, -1), slotCorner(1, -1), slotCorner(1, 1), slotCorner(-1, 1)],
          holes: build.slots.map(slotHole),
          depth: gridH,
        },
      },
      ports: {
        base: {
          accepts: "both",
          frame: { type: "facing", xyz: [0, 0, 0], out: [0, 0, 1], along: [1, 0, 0] },
        },
      },
    });
    const groupLeaf: IAutoMoviePartLeaf = {
      ...AutoMovieArchetypeTurned.solid({
        matter: darkMatter,
        stations: [
          { y: 0, radius: groupR },
          { y: groupDrop, radius: groupR },
        ],
      }),
      sites: {
        groupHead: site([0, 0, 0], [0, -1, 0], [1, 0, 0], { type: "round", radius: groupR }, "steel"),
      },
    };

    const pfRig = AutoMovieArchetypePart.frame({
      pivot: { accepts: "both", frame: { type: "facing", xyz: [0, 0, 0], out: [0, -1, 0], along: [1, 0, 0] } },
      basketMount: { accepts: "support", frame: { type: "facing", xyz: [0, AutoMovieArchetypeMeasure.product([-1, deep]), 0], out: [0, 1, 0], along: [1, 0, 0] } },
      handleMount: {
        accepts: "support",
        frame: { type: "facing", xyz: [0, AutoMovieArchetypeMeasure.product([-0.5, deep]), near], out: [0, 0, 1], along: [1, 0, 0] },
      },
      neckMount: {
        accepts: "support",
        frame: { type: "facing", xyz: [0, AutoMovieArchetypeMeasure.product([-0.5, deep]), neckFromZ], out: [0, 0, 1], along: [1, 0, 0] },
      },
      spoutBarMount: {
        accepts: "support",
        frame: {
          type: "facing",
          xyz: [AutoMovieArchetypeMeasure.product([-1, beside]), AutoMovieArchetypeMeasure.difference(pipeY, seatY), 0],
          out: [1, 0, 0],
          along: [0, 1, 0],
        },
      },
      ...(params.stream === undefined
        ? {}
        : {
            coffeeMount: {
              accepts: "support" as const,
              frame: {
                type: "facing" as const,
                xyz: [0, AutoMovieArchetypeMeasure.difference(pipeY, AutoMovieArchetypeMeasure.sum([seatY, pipeL])), 0] as const,
                out: [0, 1, 0] as const,
                along: [1, 0, 0] as const,
              },
            },
          }),
    });
    const basketLeaf: IAutoMoviePartLeaf = AutoMovieArchetypeTurned.vessel({
      matter: filterMatter,
      stations: [
        { y: 0, radius: AutoMovieArchetypeMeasure.product([build.basketFoot.wide, groupR]) },
        { y: deep, radius: cupR },
      ],
      wall: AutoMovieArchetypeMeasure.product([
        AutoMovieArchetypeMeasure.difference(build.cupOuter, build.cupInner),
        groupR,
      ]),
      floor: AutoMovieArchetypeMeasure.product([build.basketFoot.high, deep]),
    });
    const pfNeckLeaf: IAutoMoviePartLeaf = AutoMovieArchetypeBar.straight({
      matter: filterMatter,
      length: AutoMovieArchetypeMeasure.difference(near, neckFromZ),
      radius: neckR,
    });
    const toHandleStation = ([share, wide]: readonly [number, number]): AutoMovieArchetypeTurned.IStation => ({
      y: AutoMovieArchetypeMeasure.product([share, held]),
      radius: AutoMovieArchetypeMeasure.product([wide, handleR]),
    });
    const [h0, h1, ...hRest] = HANDLE_PROFILE;
    const pfHandleLeaf: IAutoMoviePartLeaf = {
      ...AutoMovieArchetypeTurned.solid({
        matter: matterOf("plastic", allocated, palette.dark),
        stations: [toHandleStation(h0), toHandleStation(h1), ...hRest.map(toHandleStation)],
      }),
      sites: {
        portafilterGrip: {
          ...site(
            [0, AutoMovieArchetypeMeasure.product([0.5, held]), 0],
            [0, 1, 0],
            [0, 0, 1],
            { type: "span", length: held, radius: handleR },
            "plastic",
          ),
          ...(build.gripRoom === undefined ? {} : { height: build.gripRoom }),
        },
      },
    };
    const spoutBarLeaf: IAutoMoviePartLeaf = AutoMovieArchetypeBar.straight({
      matter: filterMatter,
      length: AutoMovieArchetypeMeasure.product([2, beside]),
      radius: pipeR,
    });
    const coffeeOutlet =
      params.stream === undefined
        ? undefined
        : AutoMovieArchetypePart.leaf({
            element: {
              shape: { type: "box", width: 0.001, height: 0.001, depth: 0.001 },
              weight: { type: "drawing" },
              material: "liquid",
              color: params.stream.color,
            },
            ports: {
              base: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
            },
          });
    const coffeeAsm =
      params.stream === undefined || coffeeOutlet === undefined
        ? undefined
        : AutoMovieArchetypePart.assemble({
            base: "origin",
            uses: {
              origin: AutoMovieArchetypePart.use(
                AutoMovieArchetypePart.frame({
                  base: { frame: { xyz: [0, 0, 0], xyzw: [0, 0, 0, 1] }, accepts: "both" },
                }),
              ),
              outlet: AutoMovieArchetypePart.use(coffeeOutlet, {
                course: {
                  shape: {
                    type: "line",
                    along: "x",
                    align: "center",
                    length: AutoMovieArchetypeMeasure.product([2, beside]),
                  },
                  count: 2,
                },
              }),
            },
            joins: {},
            ports: { base: AutoMovieArchetypePart.ref("origin", "base") },
            controls: { pouring: { channel: "pouring" } },
            rig: {
              channels: [{
                id: "pouring",
                unit: "share",
                range: { least: 0, most: 1 },
                rest: 0,
              }],
            },
            outputs: [{
              channel: "pouring",
              factor: params.stream.flow,
              to: { type: "stream", part: "outlet", speed: params.stream.speed, falls: params.stream.falls },
            }],
          });
    const portafilterAsm: IAutoMoviePartAssembly = AutoMovieArchetypePart.assemble({
      base: "pfRig",
      uses: {
        pfRig: AutoMovieArchetypePart.use(pfRig),
        basket: AutoMovieArchetypePart.use(basketLeaf),
        neck: AutoMovieArchetypePart.use(pfNeckLeaf),
        handle: AutoMovieArchetypePart.use(pfHandleLeaf),
        spoutBar: AutoMovieArchetypePart.use(spoutBarLeaf),
        ...(coffeeAsm === undefined ? {} : { coffee: AutoMovieArchetypePart.use(coffeeAsm) }),
      },
      joins: {
        basket: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("pfRig", "basketMount"), AutoMovieArchetypePart.ref("basket", "base")),
        neck: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("pfRig", "neckMount"), AutoMovieArchetypePart.ref("neck", "base")),
        handle: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("pfRig", "handleMount"), AutoMovieArchetypePart.ref("handle", "base")),
        spoutBar: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("pfRig", "spoutBarMount"), AutoMovieArchetypePart.ref("spoutBar", "base")),
        ...(coffeeAsm === undefined
          ? {}
          : {
              coffee: AutoMovieArchetypePart.fixed(
                AutoMovieArchetypePart.ref("pfRig", "coffeeMount"),
                AutoMovieArchetypePart.ref("coffee", "base"),
              ),
            }),
      },
      ports: { base: AutoMovieArchetypePart.ref("pfRig", "pivot") },
      ...(coffeeAsm === undefined ? {} : { controls: { pouring: AutoMovieArchetypePart.ref("coffee", "pouring") } }),
      sites: { portafilterGrip: AutoMovieArchetypePart.ref("handle", "portafilterGrip") },
    });

    const wandLeaf: IAutoMoviePartLeaf = AutoMovieArchetypeBar.bent({
      matter: matterOf("steel", allocated, palette.bright, HOLLOW.wand),
      points: [
        [0, 0, 0],
        [0, AutoMovieArchetypeMeasure.product([-0.5, wandLength]), 0],
        [0, AutoMovieArchetypeMeasure.product([-1, wandLength]), AutoMovieArchetypeMeasure.product([build.wandBend, wandLength])],
      ],
      radius: wandR,
    });
    const wandBall: IAutoMoviePartLeaf = AutoMovieArchetypeTurned.ball({
      matter: darkMatter,
      radius: AutoMovieArchetypeMeasure.product([build.wandBall, wandR]),
      by: "middle",
    });
    const buttonLeaf: IAutoMoviePartLeaf = AutoMovieArchetypeTurned.solid({
      matter: matterOf("plastic", allocated, palette.button),
      stations: [
        { y: 0, radius: buttonR },
        { y: stand, radius: buttonR },
      ],
    });

    const rig = AutoMovieArchetypePart.frame({
      floor: { accepts: "support", frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] } },
      columnMount: {
        accepts: "support",
        frame: { type: "facing", xyz: [0, plinth, AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.difference(column, depth)])], out: [0, 1, 0], along: [1, 0, 0] },
      },
      headMount: { accepts: "support", frame: { type: "facing", xyz: [0, under, 0], out: [0, 1, 0], along: [1, 0, 0] } },
      trayMount: { accepts: "support", frame: { type: "facing", xyz: [0, plinth, trayZ], out: [0, 1, 0], along: [1, 0, 0] } },
      trayGridMount: { accepts: "support", frame: { type: "facing", xyz: [0, AutoMovieArchetypeMeasure.difference(trayTop, gridH), trayZ], out: [0, 0, 1], along: [1, 0, 0] } },
      groupMount: { accepts: "support", frame: { type: "facing", xyz: [0, seatY, spoutZ], out: [0, 1, 0], along: [1, 0, 0] } },
      portafilterMount: { accepts: "support", frame: { type: "facing", xyz: [0, seatY, spoutZ], out: [0, -1, 0], along: [1, 0, 0] } },
      wandMount: { accepts: "support", frame: { type: "facing", xyz: [wandX, wandY, spoutZ], out: [-1, 0, 0], along: [0, 1, 0] } },
      buttonMount: { accepts: "support", frame: { type: "facing", xyz: [0, panelY, AutoMovieArchetypeMeasure.sum([halfDepth, stand])], out: [0, 0, -1], along: [1, 0, 0] } },
      ...(params.tamper === false ? {} : { tamperMount: { accepts: "support" as const, frame: { type: "facing" as const, xyz: [0, height, 0] as const, out: [0, 1, 0] as const, along: [1, 0, 0] as const } } }),
    });

    const uses: Record<string, IAutoMoviePartUse> = {
      rig: AutoMovieArchetypePart.use(rig),
      plinth: AutoMovieArchetypePart.use(plinthLeaf),
      column: AutoMovieArchetypePart.use(columnLeaf),
      head: AutoMovieArchetypePart.use(headLeaf),
      tray: AutoMovieArchetypePart.use(trayLeaf),
      trayGrid: AutoMovieArchetypePart.use(trayGrid),
      group: AutoMovieArchetypePart.use(groupLeaf),
      portafilter: AutoMovieArchetypePart.use(portafilterAsm),
      wandBall: AutoMovieArchetypePart.use(wandBall),
      wand: AutoMovieArchetypePart.use(wandLeaf),
      brewButton: AutoMovieArchetypePart.use(buttonLeaf),
    };
    const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {
      plinth: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "floor"), AutoMovieArchetypePart.ref("plinth", "base")),
      column: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "columnMount"), AutoMovieArchetypePart.ref("column", "base")),
      head: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "headMount"), AutoMovieArchetypePart.ref("head", "base")),
      tray: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "trayMount"), AutoMovieArchetypePart.ref("tray", "base")),
      trayGrid: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "trayGridMount"), AutoMovieArchetypePart.ref("trayGrid", "base")),
      group: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "groupMount"), AutoMovieArchetypePart.ref("group", "base")),
      portafilter: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("rig", "portafilterMount"), AutoMovieArchetypePart.ref("portafilter", "base"), [0, build.portafilterTurn]),
      wandBall: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "wandMount"), AutoMovieArchetypePart.ref("wandBall", "base")),
      steamWand: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("rig", "wandMount"), AutoMovieArchetypePart.ref("wand", "base"), [0, build.wandSwing]),
      brewButton: AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("rig", "buttonMount"), AutoMovieArchetypePart.ref("brewButton", "base"), [0, travel]),
    };
    const controls: Record<string, IAutoMoviePartAssembly.Control> = {
      portafilter: { joint: "portafilter" },
      steamWand: { joint: "steamWand" },
      brewButton: { joint: "brewButton" },
      ...(params.stream === undefined ? {} : { pouring: AutoMovieArchetypePart.ref("portafilter", "pouring") }),
    };
    const sites: Record<string, IAutoMoviePartAssembly.IRef> = {
      groupHead: AutoMovieArchetypePart.ref("group", "groupHead"),
      portafilterGrip: AutoMovieArchetypePart.ref("portafilter", "portafilterGrip"),
      cupTop: AutoMovieArchetypePart.ref("tray", "cupTop"),
    };
    if (params.tamper !== false) {
      const { face, knob, faceHeight } = buildTamperLeaves(tamperDiameter, tamperHeight, build, palette, allocated);
      const tRig = AutoMovieArchetypePart.frame({
        floor: { accepts: "both", frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] } },
        knobMount: { accepts: "support", frame: { type: "facing", xyz: [0, faceHeight, 0], out: [0, 1, 0], along: [1, 0, 0] } },
      });
      uses.tamper = AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.assemble({
          base: "tRig",
          uses: { tRig: AutoMovieArchetypePart.use(tRig), face: AutoMovieArchetypePart.use(face), knob: AutoMovieArchetypePart.use(knob) },
          joins: {
            face: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("tRig", "floor"), AutoMovieArchetypePart.ref("face", "base")),
            knob: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("tRig", "knobMount"), AutoMovieArchetypePart.ref("knob", "base")),
          },
          ports: { base: AutoMovieArchetypePart.ref("tRig", "floor") },
          sites: { tamper: AutoMovieArchetypePart.ref("knob", "tamper") },
        }),
      );
      joins.tamperLift = AutoMovieArchetypePart.slide(AutoMovieArchetypePart.ref("rig", "tamperMount"), AutoMovieArchetypePart.ref("tamper", "base"), [0, tamperHeight]);
      controls.tamperLift = { joint: "tamperLift" };
      sites.tamper = AutoMovieArchetypePart.ref("tamper", "tamper");
    }

    return AutoMovieArchetypePart.assemble({
      base: "rig",
      ...(totalKg === undefined ? {} : { totalKg }),
      uses,
      joins,
      ports: { base: AutoMovieArchetypePart.ref("rig", "floor") },
      controls,
      sites,
    });
  }

  // Default: cocktailShaker.
  const ref = reference.cocktailShaker;
  const build = { ...builds.cocktailShaker, ...params.build };
  const height: Measure = params.tinHeight ?? ref.tinHeight;
  const wall: Measure = params.wallThickness ?? ref.wallThickness;
  const shoulder: Measure = params.shoulderHeight ?? ref.shoulderHeight;
  const neckHeight: Measure = params.neckHeight ?? ref.neckHeight;
  const baseR: Measure = AutoMovieArchetypeMeasure.product([0.5, params.baseDiameter ?? ref.baseDiameter]);
  const tinR: Measure = AutoMovieArchetypeMeasure.product([0.5, params.tinDiameter ?? ref.tinDiameter]);
  const neckR: Measure = AutoMovieArchetypeMeasure.product([0.5, params.neckDiameter ?? ref.neckDiameter]);
  const mouthR: Measure = AutoMovieArchetypeMeasure.difference(neckR, wall);
  const topY: Measure = AutoMovieArchetypeMeasure.sum([height, shoulder]);
  const rimY: Measure = AutoMovieArchetypeMeasure.sum([topY, neckHeight]);
  const waist: Measure = AutoMovieArchetypeMeasure.sum([
    AutoMovieArchetypeMeasure.product([AutoMovieArchetypeMeasure.difference(1, build.shoulderTurn), tinR]),
    AutoMovieArchetypeMeasure.product([build.shoulderTurn, neckR]),
  ]);
  const authored: boolean =
    params.baseDiameter !== undefined ||
    params.tinDiameter !== undefined ||
    params.tinHeight !== undefined ||
    params.wallThickness !== undefined ||
    params.neckDiameter !== undefined ||
    params.shoulderHeight !== undefined ||
    params.neckHeight !== undefined ||
    params.build !== undefined;
  const allocated: boolean = params.kg !== undefined || !authored;
  const totalKg: Measure | undefined = params.kg ?? (authored ? undefined : ref.mass);
  const steel = matterOf("steel", allocated, params.color ?? shakerColor);

  const tin: IAutoMoviePartLeaf = {
    ...AutoMovieArchetypeTurned.vessel({
      matter: steel,
      stations: [
        { y: 0, radius: baseR },
        { y: height, radius: tinR },
      ],
      wall,
      floor: wall,
    }),
    sites: {
      tinGrip: site(
        [0, AutoMovieArchetypeMeasure.product([0.5, height]), 0],
        [0, 0, 1],
        [0, 1, 0],
        { type: "span", length: height, radius: AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([baseR, tinR])]) },
        "steel",
      ),
    },
  };
  const strainer: IAutoMoviePartLeaf = AutoMovieArchetypeTurned.solid({
    matter: steel,
    stations: [
      { y: 0, radius: tinR, bore: AutoMovieArchetypeMeasure.difference(tinR, wall) },
      { y: AutoMovieArchetypeMeasure.product([0.5, shoulder]), radius: waist, bore: AutoMovieArchetypeMeasure.difference(waist, wall) },
      { y: shoulder, radius: neckR, bore: mouthR },
    ],
  });
  const circle = (x: Measure, y: Measure, radius: Measure) => [
    { center: { x, y }, radii: { x: radius, y: radius }, from: 0, to: 360 },
  ];
  const strainerPlate: IAutoMoviePartLeaf = AutoMovieArchetypePart.leaf({
    element: {
      ...steel,
      shape: {
        type: "extrusion",
        outer: circle(0, 0, mouthR),
        holes: build.holeRows.flatMap((x) =>
          build.holeRows.map((y) =>
            circle(
              AutoMovieArchetypeMeasure.product([x, mouthR]),
              AutoMovieArchetypeMeasure.product([y, mouthR]),
              AutoMovieArchetypeMeasure.product([build.hole, mouthR]),
            ),
          ),
        ),
        depth: wall,
      },
    },
    ports: {
      base: { accepts: "both", frame: { type: "facing", xyz: [0, 0, 0], out: [0, 0, 1], along: [1, 0, 0] } },
    },
    sites: {
      strainerTop: site([0, 0, wall], [0, 0, 1], [1, 0, 0], { type: "round", radius: mouthR }, "steel"),
    },
  });
  const neck: IAutoMoviePartLeaf = {
    ...AutoMovieArchetypeTurned.solid({
      matter: steel,
      stations: [
        { y: 0, radius: neckR, bore: mouthR },
        { y: neckHeight, radius: neckR, bore: mouthR },
      ],
    }),
    sites: {
      capSeat: site(
        [0, 0, 0],
        [0, 1, 0],
        [1, 0, 0],
        { type: "round", radius: AutoMovieArchetypeMeasure.sum([neckR, AutoMovieArchetypeMeasure.product([0.5, wall])]), thickness: wall },
        "steel",
      ),
      mouth: site([0, neckHeight, 0], [0, 1, 0], [1, 0, 0], { type: "round", radius: mouthR }, "steel"),
    },
  };
  const rig = AutoMovieArchetypePart.frame({
    floor: { accepts: "support", frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] } },
    strainerMount: { accepts: "support", frame: { type: "facing", xyz: [0, height, 0], out: [0, 1, 0], along: [1, 0, 0] } },
    plateMount: { accepts: "support", frame: { type: "facing", xyz: [0, topY, 0], out: [0, 0, 1], along: [1, 0, 0] } },
    neckMount: { accepts: "support", frame: { type: "facing", xyz: [0, topY, 0], out: [0, 1, 0], along: [1, 0, 0] } },
    ...(params.stream === undefined
      ? {}
      : {
          streamMount: { accepts: "support" as const, frame: { type: "facing" as const, xyz: [0, rimY, mouthR] as const, out: [0, 0, 1] as const, along: [1, 0, 0] as const } },
        }),
  });
  const uses: Record<string, IAutoMoviePartUse> = {
    rig: AutoMovieArchetypePart.use(rig),
    tin: AutoMovieArchetypePart.use(tin),
    strainer: AutoMovieArchetypePart.use(strainer),
    strainerPlate: AutoMovieArchetypePart.use(strainerPlate),
    neck: AutoMovieArchetypePart.use(neck),
  };
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {
    tin: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "floor"), AutoMovieArchetypePart.ref("tin", "base")),
    strainer: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "strainerMount"), AutoMovieArchetypePart.ref("strainer", "base")),
    strainerPlate: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "plateMount"), AutoMovieArchetypePart.ref("strainerPlate", "base")),
    neck: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "neckMount"), AutoMovieArchetypePart.ref("neck", "base")),
  };
  const controls: Record<string, IAutoMoviePartAssembly.Control> = {};
  if (params.stream !== undefined) {
    uses.drink = AutoMovieArchetypePart.use(
      AutoMovieArchetypeStream.part({
        flow: params.stream.flow,
        speed: params.stream.speed,
        falls: params.stream.falls,
        look: { material: "liquid", color: params.stream.color },
      }),
    );
    joins.drink = AutoMovieArchetypePart.fixed(
      AutoMovieArchetypePart.ref("rig", "streamMount"),
      AutoMovieArchetypePart.ref("drink", "base"),
    );
    controls.pouring = AutoMovieArchetypePart.ref("drink", "pouring");
  }
  return AutoMovieArchetypePart.assemble({
    base: "rig",
    ...(totalKg === undefined ? {} : { totalKg }),
    uses,
    joins,
    ports: { base: AutoMovieArchetypePart.ref("rig", "floor") },
    ...(Object.keys(controls).length > 0 ? { controls } : {}),
    sites: {
      tinGrip: AutoMovieArchetypePart.ref("tin", "tinGrip"),
      capSeat: AutoMovieArchetypePart.ref("neck", "capSeat"),
      strainerTop: AutoMovieArchetypePart.ref("strainerPlate", "strainerTop"),
      mouth: AutoMovieArchetypePart.ref("neck", "mouth"),
    },
  });
}
