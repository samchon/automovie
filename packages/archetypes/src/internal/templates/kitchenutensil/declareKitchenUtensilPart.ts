import { KITCHEN_UTENSIL_REFERENCE } from "./KITCHEN_UTENSIL_REFERENCE";
import { KITCHEN_UTENSIL_COLORS } from "./KITCHEN_UTENSIL_COLORS";
import { KITCHEN_UTENSIL_ROLLING_PIN_HANDLE } from "./KITCHEN_UTENSIL_ROLLING_PIN_HANDLE";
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
import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";
import { AutoMovieArchetypeTurned } from "../../../primitives/shapes/AutoMovieArchetypeTurned";
import type { AutoMovieArchetypeKitchenUtensil } from "../../../templates/props/AutoMovieArchetypeKitchenUtensil";

type Measure = IAutoMovieModelDeclaration.IExpression<string>;
type Surface = IAutoMovieModelDeclaration.IBind<IAutoMoviePartSurface, string>;

const DEFAULT_SLOTS: number = 3;
const DEFAULT_LOOPS: number = 6;
const DEFAULT_GRATER_OPENINGS = { columns: 3, rows: 5 } as const;

function matterOf(kind: AutoMovieArchetypeMatter.Kind, allocated: boolean, color: string) {
  const base = allocated
    ? AutoMovieArchetypeMatter.shared(kind)
    : AutoMovieArchetypeMatter.weighed(kind);
  return { ...base, color };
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

function rectRing(w: Measure, h: Measure) {
  const hw: Measure = AutoMovieArchetypeMeasure.product([0.5, w]);
  const hh: Measure = AutoMovieArchetypeMeasure.product([0.5, h]);
  const nhw: Measure = AutoMovieArchetypeMeasure.product([-0.5, w]);
  const nhh: Measure = AutoMovieArchetypeMeasure.product([-0.5, h]);
  return [{ x: nhw, y: nhh }, { x: hw, y: nhh }, { x: hw, y: hh }, { x: nhw, y: hh }];
}

/** Declare a peeler, grater, rolling pin, spatula, whisk or tongs on the origin. */
export function declareKitchenUtensilPart(
  params: AutoMovieArchetypeKitchenUtensil.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeKitchenUtensil.REFERENCE = KITCHEN_UTENSIL_REFERENCE;
  const defaultColors: typeof AutoMovieArchetypeKitchenUtensil.COLORS = KITCHEN_UTENSIL_COLORS;
  const rollingPinHandle: readonly AutoMovieArchetypeKitchenUtensil.ITurning[] = KITCHEN_UTENSIL_ROLLING_PIN_HANDLE;
  const colors = { ...defaultColors, ...params.colors };

  if (params.kind === "rollingPin") {
    const ref = reference.rollingPin;
    const barrelLength: Measure = params.barrelLength ?? ref.barrelLength;
    const handleLength: Measure = params.handleLength ?? ref.handleLength;
    const handleDiameter: Measure = params.handleDiameter ?? ref.handleDiameter;
    const barrelR: Measure = AutoMovieArchetypeMeasure.product([0.5, params.barrelDiameter ?? ref.barrelDiameter]);
    const half: Measure = AutoMovieArchetypeMeasure.product([0.5, barrelLength]);
    const gripR: Measure = AutoMovieArchetypeMeasure.product([0.5, handleDiameter]);
    const rodR: Measure = AutoMovieArchetypeMeasure.product([0.5, params.rodDiameter ?? AutoMovieArchetypeMeasure.product([0.35, handleDiameter])]);
    const authored: boolean =
      params.barrelLength !== undefined ||
      params.barrelDiameter !== undefined ||
      params.handleLength !== undefined ||
      params.handleDiameter !== undefined ||
      params.rodDiameter !== undefined ||
      params.handle !== undefined;
    const allocated: boolean = params.kg !== undefined || !authored;
    const totalKg: Measure | undefined = params.kg ?? (authored ? undefined : ref.mass);
    const wood = matterOf("wood", allocated, colors.wood);
    const profile: readonly AutoMovieArchetypeTurned.IStation[] = (params.handle ?? rollingPinHandle).map((row) => ({
      y: AutoMovieArchetypeMeasure.product([row.at, handleLength]),
      radius: AutoMovieArchetypeMeasure.product([row.radius, gripR]),
    }));

    const barrel: IAutoMoviePartLeaf = {
      ...AutoMovieArchetypeTurned.solid({
        matter: wood,
        stations: [
          { y: 0, radius: barrelR, bore: rodR },
          { y: barrelLength, radius: barrelR, bore: rodR },
        ],
      }),
      ports: {
        base: { accepts: "both", frame: { type: "facing", xyz: [0, half, 0], out: [0, 1, 0], along: [1, 0, 0] } },
      },
      sites: {
        barrel: site([0, half, 0], [0, 0, 1], [0, 1, 0], { type: "span", length: barrelLength, radius: barrelR }, "wood"),
      },
    };
    const rod: IAutoMoviePartLeaf = AutoMovieArchetypeBar.straight({ matter: wood, length: barrelLength, radius: rodR });
    const makeHandle = (): IAutoMoviePartLeaf =>
      turnedLeaf(wood, profile, {
        grip: site([0, AutoMovieArchetypeMeasure.product([0.5, handleLength]), 0], [0, 0, 1], [0, 1, 0], { type: "span", length: handleLength, radius: gripR }, "wood"),
      });
    const rig = AutoMovieArchetypePart.frame({
      floor: { accepts: "support", frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] } },
      rollMount: { accepts: "support", frame: { type: "facing", xyz: [0, barrelR, 0], out: [1, 0, 0], along: [0, 1, 0] } },
      rodMount: { accepts: "support", frame: { type: "facing", xyz: [AutoMovieArchetypeMeasure.product([-1, half]), barrelR, 0], out: [1, 0, 0], along: [0, 1, 0] } },
      leftMount: { accepts: "support", frame: { type: "facing", xyz: [half, barrelR, 0], out: [1, 0, 0], along: [0, 1, 0] } },
      rightMount: { accepts: "support", frame: { type: "facing", xyz: [AutoMovieArchetypeMeasure.product([-1, half]), barrelR, 0], out: [-1, 0, 0], along: [0, 1, 0] } },
    });
    return AutoMovieArchetypePart.assemble({
      base: "rig",
      ...(totalKg === undefined ? {} : { totalKg }),
      uses: {
        rig: AutoMovieArchetypePart.use(rig),
        barrel: AutoMovieArchetypePart.use(barrel),
        rod: AutoMovieArchetypePart.use(rod),
        leftHandle: AutoMovieArchetypePart.use(makeHandle()),
        rightHandle: AutoMovieArchetypePart.use(makeHandle()),
      },
      joins: {
        roll: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("rig", "rollMount"), AutoMovieArchetypePart.ref("barrel", "base"), "endless"),
        rod: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "rodMount"), AutoMovieArchetypePart.ref("rod", "base")),
        leftHandle: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "leftMount"), AutoMovieArchetypePart.ref("leftHandle", "base")),
        rightHandle: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "rightMount"), AutoMovieArchetypePart.ref("rightHandle", "base")),
      },
      ports: { base: AutoMovieArchetypePart.ref("rig", "floor") },
      controls: { roll: { joint: "roll" } },
      sites: {
        leftGrip: AutoMovieArchetypePart.ref("leftHandle", "grip"),
        rightGrip: AutoMovieArchetypePart.ref("rightHandle", "grip"),
        barrel: AutoMovieArchetypePart.ref("barrel", "barrel"),
      },
      bands: {
        barrel: {
          at: AutoMovieArchetypePart.ref("barrel", "base"),
          axis: { joint: "roll" },
          coaxialGap: 0,
          coaxialAngle: 0,
          radius: barrelR,
          interval: [AutoMovieArchetypeMeasure.product([-1, half]), half],
          material: "wood",
        },
      },
    });
  }

  if (params.kind === "grater") {
    const ref = reference.grater;
    const width: Measure = params.width ?? ref.width;
    const depth: Measure = params.depth ?? ref.depth;
    const height: Measure = params.height ?? ref.height;
    const wall: Measure = params.wallThickness ?? ref.wallThickness;
    const holeW: Measure = params.holeWidth ?? ref.holeWidth;
    const holeH: Measure = params.holeHeight ?? ref.holeHeight;
    const handleRise: Measure = params.handleRise ?? ref.handleRise;
    const handleD: Measure = params.handleDiameter ?? ref.handleDiameter;
    const columns: number = params.columns ?? DEFAULT_GRATER_OPENINGS.columns;
    const rows: number = params.rows ?? DEFAULT_GRATER_OPENINGS.rows;
    const authored: boolean =
      params.width !== undefined ||
      params.depth !== undefined ||
      params.height !== undefined ||
      params.wallThickness !== undefined ||
      params.holeWidth !== undefined ||
      params.holeHeight !== undefined ||
      params.handleRise !== undefined ||
      params.handleDiameter !== undefined ||
      params.columns !== undefined ||
      params.rows !== undefined;
    const allocated: boolean = params.kg !== undefined || !authored;
    const totalKg: Measure | undefined = params.kg ?? (authored ? undefined : ref.mass);
    const steel = matterOf("steel", allocated, colors.steel);
    const radius: Measure = AutoMovieArchetypeMeasure.product([0.5, handleD]);
    const halfW: Measure = AutoMovieArchetypeMeasure.product([0.5, width]);
    const halfH: Measure = AutoMovieArchetypeMeasure.product([0.5, height]);
    const faceZ: Measure = AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.difference(depth, wall)]);
    const sideX: Measure = AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.difference(width, wall)]);
    const withinW: Measure = AutoMovieArchetypeMeasure.difference(width, AutoMovieArchetypeMeasure.product([2, wall]));
    const withinD: Measure = AutoMovieArchetypeMeasure.difference(depth, AutoMovieArchetypeMeasure.product([2, wall]));
    const archY: Measure = AutoMovieArchetypeMeasure.sum([height, handleRise]);
    const postX: Measure = AutoMovieArchetypeMeasure.difference(halfW, handleD);
    const straightX: Measure = AutoMovieArchetypeMeasure.difference(postX, handleD);

    const reachX: Measure = AutoMovieArchetypeMeasure.product([0.5, holeW]);
    const reachY: Measure = AutoMovieArchetypeMeasure.product([0.5, holeH]);
    const toothRise: Measure | undefined = params.toothRise;
    const toothWidth: Measure | undefined = params.toothWidth;
    const faceZOut: Measure =
      toothRise === undefined
        ? AutoMovieArchetypeMeasure.product([0.5, wall])
        : AutoMovieArchetypeMeasure.sum([AutoMovieArchetypeMeasure.product([0.5, wall]), toothRise]);
    const graterHoles =
      Number.isSafeInteger(columns) && columns > 0 && Number.isSafeInteger(rows) && rows > 0
        ? Array.from({ length: rows }, (_, rowIndex) =>
            Array.from({ length: columns }, (_, colIndex) => {
              const hx: Measure = AutoMovieArchetypeMeasure.product([
                AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.ratio(colIndex + 1, columns + 1), 0.5),
                width,
              ]);
              const hy: Measure = AutoMovieArchetypeMeasure.product([
                AutoMovieArchetypeMeasure.ratio(rowIndex + 1, rows + 1),
                height,
              ]);
              return [
                { x: AutoMovieArchetypeMeasure.difference(hx, reachX), y: AutoMovieArchetypeMeasure.difference(hy, reachY) },
                { x: AutoMovieArchetypeMeasure.sum([hx, reachX]), y: AutoMovieArchetypeMeasure.difference(hy, reachY) },
                { x: AutoMovieArchetypeMeasure.sum([hx, reachX]), y: AutoMovieArchetypeMeasure.sum([hy, reachY]) },
                { x: AutoMovieArchetypeMeasure.difference(hx, reachX), y: AutoMovieArchetypeMeasure.sum([hy, reachY]) },
              ];
            }),
          ).flat()
        : [];
    const grateFace: IAutoMoviePartLeaf = {
      ...AutoMovieArchetypePart.leaf({
        element: {
          ...steel,
          shape: {
            type: "extrusion",
            outer: [
              { x: AutoMovieArchetypeMeasure.product([-1, halfW]), y: 0 },
              { x: halfW, y: 0 },
              { x: halfW, y: height },
              { x: AutoMovieArchetypeMeasure.product([-1, halfW]), y: height },
            ],
            ...(graterHoles.length > 0 ? { holes: graterHoles } : {}),
            depth: wall,
          },
        },
        ports: { base: { accepts: "both", frame: { type: "facing", xyz: [0, 0, 0], out: [0, 0, 1], along: [1, 0, 0] } } },
      }),
      sites: {
        grateFace: site([0, halfH, faceZOut], [0, 0, 1], [1, 0, 0], { type: "rectangle", width: toothWidth === undefined ? width : AutoMovieArchetypeMeasure.greatest([width, toothWidth]), depth: height }, "steel"),
      },
    };
    const back = AutoMovieArchetypeBlock.part({ matter: steel, width, height, depth: wall });
    const side = AutoMovieArchetypeBlock.part({ matter: steel, width: wall, height, depth: withinD });
    const top = AutoMovieArchetypeBlock.part({ matter: steel, width: withinW, height: wall, depth: withinD });
    const topGrip: IAutoMoviePartLeaf = {
      ...AutoMovieArchetypeBar.bent({
        matter: matterOf("plastic", allocated, colors.handle),
        points: [
          [postX, height, 0],
          [postX, AutoMovieArchetypeMeasure.difference(archY, radius), 0],
          [straightX, archY, 0],
          [AutoMovieArchetypeMeasure.product([-1, straightX]), archY, 0],
          [AutoMovieArchetypeMeasure.product([-1, postX]), AutoMovieArchetypeMeasure.difference(archY, radius), 0],
          [AutoMovieArchetypeMeasure.product([-1, postX]), height, 0],
        ],
        radius,
      }),
      sites: {
        grip: site([0, archY, 0], [0, 1, 0], [1, 0, 0], { type: "span", length: AutoMovieArchetypeMeasure.product([2, straightX]), radius }, "plastic"),
      },
    };
    const rig = AutoMovieArchetypePart.frame({
      floor: { accepts: "support", frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] } },
      faceMount: { accepts: "support", frame: { type: "facing", xyz: [0, 0, faceZ], out: [0, 0, 1], along: [1, 0, 0] } },
      backMount: { accepts: "support", frame: { type: "facing", xyz: [0, 0, AutoMovieArchetypeMeasure.product([-1, faceZ])], out: [0, 1, 0], along: [1, 0, 0] } },
      leftMount: { accepts: "support", frame: { type: "facing", xyz: [sideX, 0, 0], out: [0, 1, 0], along: [1, 0, 0] } },
      rightMount: { accepts: "support", frame: { type: "facing", xyz: [AutoMovieArchetypeMeasure.product([-1, sideX]), 0, 0], out: [0, 1, 0], along: [1, 0, 0] } },
      topMount: { accepts: "support", frame: { type: "facing", xyz: [0, AutoMovieArchetypeMeasure.difference(height, wall), 0], out: [0, 1, 0], along: [1, 0, 0] } },
    }, {
      rest: site([0, 0, 0], [0, -1, 0], [1, 0, 0], { type: "rectangle", width, depth }, "steel"),
    });
    const draw = AutoMovieArchetypeDraw.draw<string>({
      family: "kitchenUtensil",
      units: {
        columns: "",
        rows: "",
        ...(params.gripRoom === undefined
          ? {}
          : { handleRise: "m" as const, gripRoom: "m" as const, handleDiameter: "m" as const }),
        ...(toothRise === undefined ? {} : { toothRise: "m" as const }),
        ...(toothWidth === undefined ? {} : { toothWidth: "m" as const }),
      },
      fixed: {
        columns,
        rows,
        ...(params.gripRoom === undefined
          ? {}
          : {
              ...(typeof handleRise === "number" ? { handleRise } : {}),
              ...(typeof params.gripRoom === "number" ? { gripRoom: params.gripRoom } : {}),
              ...(typeof handleD === "number" ? { handleDiameter: handleD } : {}),
            }),
        ...(typeof toothRise === "number" ? { toothRise } : {}),
        ...(typeof toothWidth === "number" ? { toothWidth } : {}),
      },
      limits: {
        columns: AutoMovieArchetypeDraw.limitCount(1, "Grater face has at least one column of openings."),
        rows: AutoMovieArchetypeDraw.limitCount(1, "Grater face has at least one row of openings."),
        ...(toothRise === undefined
          ? {}
          : { toothRise: AutoMovieArchetypeDraw.limitPositive("m", "Grater tooth rise is positive.") }),
        ...(toothWidth === undefined
          ? {}
          : { toothWidth: AutoMovieArchetypeDraw.limitPositive("m", "Grater tooth width is positive.") }),
      },
      ...(params.gripRoom === undefined
        ? {}
        : {
            constraints: [
              AutoMovieArchetypeDraw.constraint<string>({
                terms: { handleRise: 1, gripRoom: -1, handleDiameter: -0.5 },
                minimum: 0,
                reason: "The fingers pass under the top handle.",
              }),
            ],
          }),
    });
    return AutoMovieArchetypePart.assemble({
      base: "rig",
      draw,
      ...(totalKg === undefined ? {} : { totalKg }),
      uses: {
        rig: AutoMovieArchetypePart.use(rig),
        grateFace: AutoMovieArchetypePart.use(grateFace),
        back: AutoMovieArchetypePart.use(back),
        sideLeft: AutoMovieArchetypePart.use(side),
        sideRight: AutoMovieArchetypePart.use(side),
        top: AutoMovieArchetypePart.use(top),
        topGrip: AutoMovieArchetypePart.use(topGrip),
      },
      joins: {
        grateFace: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "faceMount"), AutoMovieArchetypePart.ref("grateFace", "base")),
        back: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "backMount"), AutoMovieArchetypePart.ref("back", "base")),
        sideLeft: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "leftMount"), AutoMovieArchetypePart.ref("sideLeft", "base")),
        sideRight: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "rightMount"), AutoMovieArchetypePart.ref("sideRight", "base")),
        top: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "topMount"), AutoMovieArchetypePart.ref("top", "base")),
        topGrip: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "floor"), AutoMovieArchetypePart.ref("topGrip", "base")),
      },
      ports: { base: AutoMovieArchetypePart.ref("rig", "floor") },
      sites: {
        grip: AutoMovieArchetypePart.ref("topGrip", "grip"),
        grateFace: AutoMovieArchetypePart.ref("grateFace", "grateFace"),
        rest: AutoMovieArchetypePart.ref("rig", "rest"),
      },
    });
  }

  if (params.kind === "spatula") {
    const ref = reference.spatula;
    const handleLength: Measure = params.handleLength ?? ref.handleLength;
    const handleWidth: Measure = params.handleWidth ?? ref.handleWidth;
    const handleThickness: Measure = params.handleThickness ?? ref.handleThickness;
    const neckLength: Measure = params.neckLength ?? ref.neckLength;
    const bladeLength: Measure = params.bladeLength ?? ref.bladeLength;
    const bladeWidth: Measure = params.bladeWidth ?? ref.bladeWidth;
    const bladeThickness: Measure = params.bladeThickness ?? ref.bladeThickness;
    const slots: number = params.slots ?? DEFAULT_SLOTS;
    const authored: boolean =
      params.handleLength !== undefined ||
      params.handleWidth !== undefined ||
      params.handleThickness !== undefined ||
      params.neckLength !== undefined ||
      params.bladeLength !== undefined ||
      params.bladeWidth !== undefined ||
      params.bladeThickness !== undefined ||
      params.slots !== undefined;
    const allocated: boolean = params.kg !== undefined || !authored;
    const totalKg: Measure | undefined = params.kg ?? (authored ? undefined : ref.mass);
    const axisY: Measure = AutoMovieArchetypeMeasure.product([0.5, handleThickness]);
    const neckR: Measure = AutoMovieArchetypeMeasure.product([0.5, params.neckDiameter ?? AutoMovieArchetypeMeasure.product([0.7, handleThickness])]);
    const bladeRoot: Measure = params.bladeRoot ?? AutoMovieArchetypeMeasure.product([0.55, bladeWidth]);
    const shoulder: Measure = params.shoulderLength ?? AutoMovieArchetypeMeasure.product([0.3, bladeLength]);
    const levelY: Measure = AutoMovieArchetypeMeasure.product([0.5, bladeThickness]);
    const startZ: Measure = AutoMovieArchetypeMeasure.sum([handleLength, neckLength]);
    const halfBlade: Measure = AutoMovieArchetypeMeasure.product([0.5, bladeWidth]);
    const halfRoot: Measure = AutoMovieArchetypeMeasure.product([0.5, bladeRoot]);
    const steel = matterOf("steel", allocated, colors.steel);
    const handle: IAutoMoviePartLeaf = {
      ...AutoMovieArchetypeBlock.part({
        matter: matterOf("plastic", allocated, colors.handle),
        width: handleWidth,
        height: handleThickness,
        depth: handleLength,
        drawing: AutoMovieArchetypeFinish.eased({ edge: 0.3 }),
      }),
      sites: {
        grip: site([0, 0, 0], [0, 1, 0], [0, 0, 1], { type: "span", length: handleLength, radius: axisY }, "plastic"),
      },
    };
    const neck: IAutoMoviePartLeaf = AutoMovieArchetypeBar.between({
      matter: steel,
      from: [0, axisY, handleLength],
      to: [0, AutoMovieArchetypeMeasure.sum([levelY, neckR]), AutoMovieArchetypeMeasure.sum([startZ, AutoMovieArchetypeMeasure.product([2, neckR])])],
      radius: neckR,
    });
    const slotW: Measure = params.slotWidth ?? AutoMovieArchetypeMeasure.product([0.06, bladeWidth]);
    const slotL: Measure = params.slotLength ?? AutoMovieArchetypeMeasure.product([0.5, bladeLength]);
    const nearY: Measure = AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.difference(bladeLength, slotL)]);
    const farY: Measure = AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([bladeLength, slotL])]);
    const bladeHoles =
      Number.isSafeInteger(slots) && slots > 0
        ? Array.from({ length: slots }, (_, index) => {
            const x: Measure = AutoMovieArchetypeMeasure.product([
              AutoMovieArchetypeMeasure.difference(AutoMovieArchetypeMeasure.ratio(index + 1, slots + 1), 0.5),
              bladeWidth,
            ]);
            const low: Measure = AutoMovieArchetypeMeasure.difference(x, AutoMovieArchetypeMeasure.product([0.5, slotW]));
            const high: Measure = AutoMovieArchetypeMeasure.sum([x, AutoMovieArchetypeMeasure.product([0.5, slotW])]);
            return [
              { x: low, y: nearY },
              { x: high, y: nearY },
              { x: high, y: farY },
              { x: low, y: farY },
            ];
          })
        : [];
    const blade: IAutoMoviePartLeaf = {
      ...AutoMovieArchetypePart.leaf({
        element: {
          ...steel,
          shape: {
            type: "extrusion",
            outer: [
              { x: AutoMovieArchetypeMeasure.product([-1, halfRoot]), y: 0 },
              { x: halfRoot, y: 0 },
              { x: halfBlade, y: shoulder },
              { x: halfBlade, y: bladeLength },
              { x: AutoMovieArchetypeMeasure.product([-1, halfBlade]), y: bladeLength },
              { x: AutoMovieArchetypeMeasure.product([-1, halfBlade]), y: shoulder },
            ],
            ...(bladeHoles.length > 0 ? { holes: bladeHoles } : {}),
            depth: bladeThickness,
          },
        },
        ports: { base: { accepts: "both", frame: { type: "facing", xyz: [0, 0, 0], out: [0, 0, 1], along: [1, 0, 0] } } },
      }),
      sites: {
        workingFace: site([0, AutoMovieArchetypeMeasure.product([0.5, bladeLength]), levelY], [0, 0, 1], [1, 0, 0], { type: "rectangle", width: bladeWidth, depth: bladeLength }, "steel"),
      },
    };
    const rig = AutoMovieArchetypePart.frame({
      floor: { accepts: "support", frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] } },
      handleMount: { accepts: "support", frame: { type: "facing", xyz: [0, 0, AutoMovieArchetypeMeasure.product([0.5, handleLength])], out: [0, 1, 0], along: [1, 0, 0] } },
      bladeMount: { accepts: "support", frame: { type: "facing", xyz: [0, levelY, startZ], out: [0, 0, 1], along: [1, 0, 0] } },
    });
    const spatulaDraw = AutoMovieArchetypeDraw.draw<"slots">({
      family: "kitchenUtensil",
      units: { slots: "" },
      fixed: { slots },
      limits: {
        slots: AutoMovieArchetypeDraw.limitCount(0, "Spatula slot count is a whole number."),
      },
    });
    return AutoMovieArchetypePart.assemble({
      base: "rig",
      draw: spatulaDraw,
      ...(totalKg === undefined ? {} : { totalKg }),
      uses: {
        rig: AutoMovieArchetypePart.use(rig),
        handle: AutoMovieArchetypePart.use(handle),
        neck: AutoMovieArchetypePart.use(neck),
        blade: AutoMovieArchetypePart.use(blade),
      },
      joins: {
        handle: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "handleMount"), AutoMovieArchetypePart.ref("handle", "base")),
        neck: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "floor"), AutoMovieArchetypePart.ref("neck", "base")),
        blade: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "bladeMount"), AutoMovieArchetypePart.ref("blade", "base")),
      },
      ports: { base: AutoMovieArchetypePart.ref("rig", "floor") },
      sites: {
        grip: AutoMovieArchetypePart.ref("handle", "grip"),
        workingFace: AutoMovieArchetypePart.ref("blade", "workingFace"),
      },
    });
  }

  if (params.kind === "whisk") {
    const ref = reference.whisk;
    const handleLength: Measure = params.handleLength ?? ref.handleLength;
    const handleDiameter: Measure = params.handleDiameter ?? ref.handleDiameter;
    const headLength: Measure = params.headLength ?? ref.headLength;
    const halfHead: Measure = AutoMovieArchetypeMeasure.product([0.5, params.headWidth ?? ref.headWidth]);
    const wireR: Measure = AutoMovieArchetypeMeasure.product([0.5, params.wireDiameter ?? ref.wireDiameter]);
    const buttR: Measure = AutoMovieArchetypeMeasure.product([0.5, handleDiameter]);
    const rootR: Measure = AutoMovieArchetypeMeasure.product([0.5, params.rootWidth ?? AutoMovieArchetypeMeasure.product([0.6, handleDiameter])]);
    const loops: number = params.loops ?? DEFAULT_LOOPS;
    const authored: boolean =
      params.handleLength !== undefined ||
      params.handleDiameter !== undefined ||
      params.headLength !== undefined ||
      params.headWidth !== undefined ||
      params.wireDiameter !== undefined ||
      params.loops !== undefined ||
      params.rootWidth !== undefined;
    const allocated: boolean = params.kg !== undefined || !authored;
    const totalKg: Measure | undefined = params.kg ?? (authored ? undefined : ref.mass);
    const axisY: Measure = AutoMovieArchetypeMeasure.sum([halfHead, wireR]);
    const startZ: Measure = AutoMovieArchetypeMeasure.difference(handleLength, buttR);
    const handle: IAutoMoviePartLeaf = {
      ...AutoMovieArchetypeBar.straight({
        matter: matterOf("plastic", allocated, colors.handle),
        length: AutoMovieArchetypeMeasure.difference(startZ, buttR),
        radius: buttR,
      }),
      sites: {
        grip: site([0, AutoMovieArchetypeMeasure.product([0.5, handleLength]), 0], [0, 0, 1], [0, 1, 0], { type: "span", length: handleLength, radius: buttR }, "plastic"),
      },
    };
    const loopLeaf: IAutoMoviePartLeaf = AutoMovieArchetypeBar.bent({
      matter: matterOf("steel", allocated, colors.steel),
      points: [
        [rootR, 0, 0],
        [halfHead, AutoMovieArchetypeMeasure.product([0.65, headLength]), 0],
        [0, headLength, 0],
        [AutoMovieArchetypeMeasure.product([-1, halfHead]), AutoMovieArchetypeMeasure.product([0.65, headLength]), 0],
        [AutoMovieArchetypeMeasure.product([-1, rootR]), 0, 0],
      ],
      radius: wireR,
      bendRadius: halfHead,
    });
    const rig = AutoMovieArchetypePart.frame({
      floor: { accepts: "support", frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] } },
      handleMount: { accepts: "support", frame: { type: "facing", xyz: [0, axisY, buttR], out: [0, 0, 1], along: [1, 0, 0] } },
    }, {
      workingFace: site([0, axisY, AutoMovieArchetypeMeasure.sum([handleLength, headLength, wireR])], [0, 0, 1], [1, 0, 0], { type: "point" }, "steel"),
    });
    const loopsAsm = AutoMovieArchetypePart.assemble({
      base: "lRig",
      uses: {
        lRig: AutoMovieArchetypePart.use(
          AutoMovieArchetypePart.frame({ base: { accepts: "both", frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] } } }),
        ),
        loop: AutoMovieArchetypePart.use(loopLeaf, { course: { shape: { type: "circle" }, count: loops, least: 1 } }),
      },
      joins: {},
      ports: { base: AutoMovieArchetypePart.ref("lRig", "base") },
    });
    return AutoMovieArchetypePart.assemble({
      base: "rig",
      ...(totalKg === undefined ? {} : { totalKg }),
      uses: {
        rig: AutoMovieArchetypePart.use(rig),
        handle: AutoMovieArchetypePart.use(handle),
        loops: AutoMovieArchetypePart.use(loopsAsm),
      },
      joins: {
        handle: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "handleMount"), AutoMovieArchetypePart.ref("handle", "base")),
        loops: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "handleMount"), AutoMovieArchetypePart.ref("loops", "base")),
      },
      ports: { base: AutoMovieArchetypePart.ref("rig", "floor") },
      sites: {
        grip: AutoMovieArchetypePart.ref("handle", "grip"),
        workingFace: AutoMovieArchetypePart.ref("rig", "workingFace"),
      },
    });
  }

  if (params.kind === "tongs") {
    const ref = reference.tongs;
    const length: Measure = params.armLength ?? ref.armLength;
    const armW: Measure = params.armWidth ?? ref.armWidth;
    const thin: Measure = params.armThickness ?? ref.armThickness;
    const openW: Measure = params.openWidth ?? ref.openWidth;
    const tipH: Measure = params.tipHeight ?? armW;
    const tipLong: Measure = AutoMovieArchetypeMeasure.product([0.5, params.tipLength ?? AutoMovieArchetypeMeasure.product([0.06, length])]);
    const tipThick: Measure = params.tipThickness ?? AutoMovieArchetypeMeasure.product([3, thin]);
    const bendR: Measure = AutoMovieArchetypeMeasure.product([0.5, params.bendWidth ?? armW]);
    const halfOpen: Measure = AutoMovieArchetypeMeasure.product([0.5, openW]);
    const y: Measure = AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.greatest([armW, tipH])]);
    const authored: boolean =
      params.armLength !== undefined ||
      params.armWidth !== undefined ||
      params.armThickness !== undefined ||
      params.openWidth !== undefined;
    const allocated: boolean = params.kg !== undefined || !authored;
    const totalKg: Measure | undefined = params.kg ?? (authored ? undefined : ref.mass);
    const steel = matterOf("steel", allocated, colors.steel);
    const spring = AutoMovieArchetypeTurned.solid({
      matter: steel,
      stations: [
        { y: 0, radius: bendR, bore: AutoMovieArchetypeMeasure.difference(bendR, thin) },
        { y: armW, radius: bendR, bore: AutoMovieArchetypeMeasure.difference(bendR, thin) },
      ],
      arc: { from: 180, to: 360 },
    });
    const makeArm = (side: 1 | -1): IAutoMoviePartLeaf => ({
      ...AutoMovieArchetypeBlock.part({ matter: steel, width: thin, height: armW, depth: length }),
      ports: {
        pivot: { accepts: "both", frame: { type: "facing", xyz: [0, 0, AutoMovieArchetypeMeasure.product([-0.5, length])], out: [0, side > 0 ? -1 : 1, 0], along: [1, 0, 0] } },
      },
      sites: {
        tip: site([0, 0, AutoMovieArchetypeMeasure.product([0.5, length])], [side > 0 ? -1 : 1, 0, 0], [0, 1, 0], { type: "rectangle", width: AutoMovieArchetypeMeasure.product([0.5, tipH]), depth: tipLong }, "steel"),
      },
    });
    void tipThick;
    const rig = AutoMovieArchetypePart.frame({
      floor: { accepts: "support", frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] } },
      springMount: { accepts: "support", frame: { type: "facing", xyz: [0, AutoMovieArchetypeMeasure.difference(y, AutoMovieArchetypeMeasure.product([0.5, armW])), 0], out: [0, 1, 0], along: [1, 0, 0] } },
      leftPivot: { accepts: "support", frame: { type: "facing", xyz: [bendR, y, 0], out: [0, -1, 0], along: [1, 0, 0] } },
      rightPivot: { accepts: "support", frame: { type: "facing", xyz: [AutoMovieArchetypeMeasure.product([-1, bendR]), y, 0], out: [0, 1, 0], along: [1, 0, 0] } },
    }, {
      grip: site([0, y, AutoMovieArchetypeMeasure.product([0.5, length])], [0, 1, 0], [0, 0, 1], { type: "span", length: AutoMovieArchetypeMeasure.difference(length, AutoMovieArchetypeMeasure.product([2, tipLong])), radius: AutoMovieArchetypeMeasure.product([0.5, AutoMovieArchetypeMeasure.sum([halfOpen, bendR])]) }, "steel"),
      tips: site([0, y, length], [0, 1, 0], [1, 0, 0], { type: "span", length: openW }, "steel"),
    });
    return AutoMovieArchetypePart.assemble({
      base: "rig",
      ...(totalKg === undefined ? {} : { totalKg }),
      uses: {
        rig: AutoMovieArchetypePart.use(rig),
        spring: AutoMovieArchetypePart.use(spring),
        leftArm: AutoMovieArchetypePart.use(makeArm(1)),
        rightArm: AutoMovieArchetypePart.use(makeArm(-1)),
      },
      joins: {
        spring: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "springMount"), AutoMovieArchetypePart.ref("spring", "base")),
        leftArm: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("rig", "leftPivot"), AutoMovieArchetypePart.ref("leftArm", "pivot"), [0, 90]),
        rightArm: AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("rig", "rightPivot"), AutoMovieArchetypePart.ref("rightArm", "pivot"), [0, 90], { drive: "follower" }),
      },
      ports: { base: AutoMovieArchetypePart.ref("rig", "floor") },
      controls: { leftArm: { joint: "leftArm" }, rightArm: { joint: "rightArm" } },
      rig: { couplings: [AutoMovieArchetypeCoupling.follow({ id: "bothArms", leader: "leftArm", follower: "rightArm" }, 1)] },
      sites: {
        grip: AutoMovieArchetypePart.ref("rig", "grip"),
        leftTip: AutoMovieArchetypePart.ref("leftArm", "tip"),
        rightTip: AutoMovieArchetypePart.ref("rightArm", "tip"),
        tips: AutoMovieArchetypePart.ref("rig", "tips"),
      },
    });
  }

  // Default: peeler.
  const ref = reference.peeler;
  const handleLength: Measure = params.handleLength ?? ref.handleLength;
  const handleDiameter: Measure = params.handleDiameter ?? ref.handleDiameter;
  const headLength: Measure = params.headLength ?? ref.headLength;
  const headWidth: Measure = params.headWidth ?? ref.headWidth;
  const bladeDepth: Measure = params.bladeDepth ?? ref.bladeDepth;
  const authored: boolean =
    params.handleLength !== undefined ||
    params.handleDiameter !== undefined ||
    params.headLength !== undefined ||
    params.headWidth !== undefined ||
    params.bladeDepth !== undefined;
  const allocated: boolean = params.kg !== undefined || !authored;
  const totalKg: Measure | undefined = params.kg ?? (authored ? undefined : ref.mass);
  const radius: Measure = AutoMovieArchetypeMeasure.product([0.5, handleDiameter]);
  const armR: Measure = AutoMovieArchetypeMeasure.product([0.5, params.armDiameter ?? AutoMovieArchetypeMeasure.product([0.36, handleDiameter])]);
  const thin: Measure = params.bladeThickness ?? AutoMovieArchetypeMeasure.product([0.08, bladeDepth]);
  const slotW: Measure = params.slotWidth ?? AutoMovieArchetypeMeasure.product([0.3, bladeDepth]);
  const slotL: Measure = params.slotLength ?? AutoMovieArchetypeMeasure.product([0.8, headWidth]);
  const straight: Measure = params.bendPlace ?? AutoMovieArchetypeMeasure.product([0.55, headLength]);
  const armEnd: Measure =
    params.endLength === undefined
      ? headLength
      : AutoMovieArchetypeMeasure.sum([headLength, params.endLength]);
  const halfW: Measure = AutoMovieArchetypeMeasure.product([0.5, headWidth]);
  const endZ: Measure = AutoMovieArchetypeMeasure.sum([handleLength, headLength]);
  const steel = matterOf("steel", allocated, colors.steel);
  const handle: IAutoMoviePartLeaf = {
    ...AutoMovieArchetypeBlock.part({
      matter: matterOf("plastic", allocated, colors.handle),
      width: handleDiameter,
      height: handleDiameter,
      depth: handleLength,
      drawing: AutoMovieArchetypeFinish.eased({ edge: 0.35 }),
    }),
    sites: {
      grip: site([0, 0, 0], [0, 1, 0], [0, 0, 1], { type: "span", length: handleLength, radius }, "plastic"),
    },
  };
  const arm = (sign: 1 | -1): IAutoMoviePartLeaf =>
    AutoMovieArchetypeBar.bent({
      matter: steel,
      points: [
        [0, 0, 0],
        [AutoMovieArchetypeMeasure.product([sign, halfW]), 0, straight],
        [AutoMovieArchetypeMeasure.product([sign, halfW]), 0, armEnd],
      ],
      radius: armR,
    });
  const blade: IAutoMoviePartLeaf = {
    ...AutoMovieArchetypePart.leaf({
      element: {
        ...matterOf("steel", allocated, colors.blade),
        shape: {
          type: "extrusion",
          outer: rectRing(headWidth, bladeDepth),
          holes: [rectRing(slotL, slotW)],
          depth: thin,
        },
      },
      ports: { base: { accepts: "both", frame: { type: "facing", xyz: [0, 0, 0], out: [1, 0, 0], along: [0, 1, 0] } } },
    }),
    sites: {
      bladeEdge: site([0, 0, AutoMovieArchetypeMeasure.product([0.5, thin])], [0, 0, 1], [1, 0, 0], { type: "span", length: slotL }, "steel"),
    },
  };
  const rig = AutoMovieArchetypePart.frame({
    floor: { accepts: "support", frame: { type: "facing", xyz: [0, 0, 0], out: [0, 1, 0], along: [1, 0, 0] } },
    handleMount: { accepts: "support", frame: { type: "facing", xyz: [0, 0, AutoMovieArchetypeMeasure.product([0.5, handleLength])], out: [0, 1, 0], along: [1, 0, 0] } },
    armMount: { accepts: "support", frame: { type: "facing", xyz: [0, radius, handleLength], out: [0, 1, 0], along: [1, 0, 0] } },
    bladeMount: { accepts: "support", frame: { type: "facing", xyz: [0, radius, endZ], out: [1, 0, 0], along: [0, 1, 0] } },
  });
  const uses: Record<string, IAutoMoviePartUse> = {
    rig: AutoMovieArchetypePart.use(rig),
    handle: AutoMovieArchetypePart.use(handle),
    armLeft: AutoMovieArchetypePart.use(arm(1)),
    armRight: AutoMovieArchetypePart.use(arm(-1)),
    blade: AutoMovieArchetypePart.use(blade),
  };
  const joins: Record<string, IAutoMoviePartAssembly["joins"][string]> = {
    handle: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "handleMount"), AutoMovieArchetypePart.ref("handle", "base")),
    armLeft: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "armMount"), AutoMovieArchetypePart.ref("armLeft", "base")),
    armRight: AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "armMount"), AutoMovieArchetypePart.ref("armRight", "base")),
    blade: params.swivel === undefined
      ? AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("rig", "bladeMount"), AutoMovieArchetypePart.ref("blade", "base"))
      : AutoMovieArchetypePart.hinge(AutoMovieArchetypePart.ref("rig", "bladeMount"), AutoMovieArchetypePart.ref("blade", "base"), [-params.swivel, params.swivel]),
  };
  return AutoMovieArchetypePart.assemble({
    base: "rig",
    ...(totalKg === undefined ? {} : { totalKg }),
    uses,
    joins,
    ports: { base: AutoMovieArchetypePart.ref("rig", "floor") },
    ...(params.swivel === undefined ? {} : { controls: { swivel: { joint: "blade" } } }),
    sites: {
      grip: AutoMovieArchetypePart.ref("handle", "grip"),
      bladeEdge: AutoMovieArchetypePart.ref("blade", "bladeEdge"),
    },
  });
}
