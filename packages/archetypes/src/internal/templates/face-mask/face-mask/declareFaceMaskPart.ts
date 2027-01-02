import { FACE_MASK_REFERENCE } from "./FACE_MASK_REFERENCE";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelPoint,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
} from "@automovie/interface";

import type { AutoMovieArchetypeFaceMask } from "../../../../templates/props/AutoMovieArchetypeFaceMask";
import { MEASURE } from "../authored-measures/MEASURE";
import { quantity } from "../authored-measures/quantity";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { MATTER_DENSITIES } from "../object-parts/MATTER_DENSITIES";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { declareObjectPart } from "../object-parts/declareObjectPart";
import { ownSizes } from "../object-parts/ownSizes";
import { placedPort } from "../object-parts/placedPort";
import { tilted } from "../object-parts/tilted";
import { withDraw } from "../part-templates/withDraw";
import { FACE_MASK_BUILD } from "./FACE_MASK_BUILD";
import { FACE_MASK_COLORS } from "./FACE_MASK_COLORS";
import { FACE_MASK_FORMS } from "./FACE_MASK_FORMS";
import { FACE_MASK_DRAW } from "./FACE_MASK_DRAW";
import { FACE_MASK_WIRE_PLACES } from "./FACE_MASK_WIRE_PLACES";
import { maskLoopSpread } from "./maskLoopSpread";

type Measure = IObjectPart.Measure;

const { plus, less, times } = MEASURE;

/** A surgical, cloth or respirator face mask with inner face at `z = 0`, chin at `y = 0`, front `+Z`. */
export function declareFaceMaskPart(
  params: AutoMovieArchetypeFaceMask.IPartParams = {},
): IAutoMoviePartAssembly {
  const reference: typeof AutoMovieArchetypeFaceMask.REFERENCE = FACE_MASK_REFERENCE;
  const kind: AutoMovieArchetypeFaceMask.Kind = params.kind ?? "pleatedSurgical";
  const form: AutoMovieArchetypeFaceMask.IForm = params.form ?? FACE_MASK_FORMS[kind];
  const pleated = form.shell !== "cup" && form.pleated;
  const { size, kg } = ownSizes(reference[kind], params, [
    params.form,
    params.build?.cord,
    params.build?.cordDensity,
    params.build?.loops,
    params.build?.wire,
    form.shell === "seamed" ? params.build?.ends : undefined,
    form.shell === "flat" || pleated ? params.build?.front : undefined,
    form.shell !== "cup" ? params.build?.bridge : undefined,
    pleated ? params.build?.pleats : undefined,
    pleated ? params.build?.pleatSpan : undefined,
    pleated ? params.build?.pleatWidth : undefined,
  ]);
  const build = { ...FACE_MASK_BUILD, ...params.build };
  const colors = { ...FACE_MASK_COLORS[kind], ...params.colors };
  const bindings = size;
  const width = quantity("width");
  const height = quantity("height");
  const depth = quantity("depth");
  const thickness = quantity("thickness");
  const loopReach = quantity("loopReach");

  const halfW: Measure = times(0.5, width);
  const west: Measure = times(-1, halfW);
  const halfH: Measure = times(0.5, height);
  const lowerY: Measure = times(build.loops.lower, height);
  const upperY: Measure = times(build.loops.upper, height);
  const middleZ: Measure = times(build.ends, plus(depth, thickness));
  const wireR: Measure = times(times(0.5, build.wire.width), thickness);
  const cup: boolean = form.shell === "cup";
  const seamed: boolean = form.shell === "seamed";

  const front = (
    y: Measure,
    z: Measure,
    cheek: Measure,
  ): readonly IAutoMovieModelDeclaration.INode<IAutoMovieModelPoint, string>[] => [
    { x: west, y, z: cheek },
    ...(seamed
      ? [{ x: 0, y, z }]
      : [
          { x: times(times(-0.5, build.front), width), y, z },
          { x: times(times(0.5, build.front), width), y, z },
        ]),
    { x: halfW, y, z: cheek },
  ];

  const levels: readonly (readonly [Measure, Measure])[] = [
    [0, seamed ? middleZ : thickness],
    [halfH, depth],
    [height, seamed ? middleZ : thickness],
  ];

  const pieces: Record<string, IObjectPart.IPiece> = {
    shell: cup
      ? {
          shape: {
            type: "dome",
            radii: { x: halfW, y: depth, z: halfH },
            wall: thickness,
            latitude: { from: 0, to: 90 },
          },
          matter: "fabric",
          color: colors.shell,
          at: [0, halfH, 0],
          turn: tilted("x", 90),
          ...(params.sheet !== undefined
            ? { yields: { type: "sheet", along: "x", ...params.sheet } }
            : {}),
        }
      : {
          shape: {
            type: "loft",
            outer: levels.map(([y, z]) => front(y, z, thickness)),
            inner: levels.map(([y, z]) => front(y, less(z, thickness), 0)),
          },
          matter: "fabric",
          color: colors.shell,
          ...(params.sheet !== undefined
            ? { yields: { type: "sheet", along: "x", ...params.sheet } }
            : {}),
        },
  };

  const noseZ: Measure = cup
    ? { dimension: "wireDepth" }
    : seamed
      ? middleZ
      : thickness;
  const noseY: Measure = cup
    ? plus(halfH, { dimension: "wireRise" })
    : less(height, wireR);

  // Project each wire and pleat station onto the selected shell. The lines
  // follow its ports if the cloth moves between the held points.
  const ports: Record<string, IAutoMoviePartLeaf.IPort> = {};
  const lines: Record<string, NonNullable<IObjectPart["lines"]>[string]> = {};
  const fromFront = (x: Measure, y: Measure): IObjectPart.Point => [x, y, times(2, depth)];
  const frontRay = { type: "enter", toward: [0, 0, -1] } as const;
  const onFront = (x: Measure, y: Measure): IAutoMoviePartLeaf.IPort => ({
    ...placedPort({ at: fromFront(x, y) }),
    project: { ...frontRay, normal: true },
  });
  const cupRay = (share: number) => {
    // Local +Y points forward and -Z upward on the rotated dome.
    const sweep = times(share, build.wire.spread);
    const forward = MEASURE.cosine(sweep);
    return {
      type: "exit",
      toward: [
        times(-1, MEASURE.sine(sweep)),
        times(forward, MEASURE.sine(build.wire.lean)),
        times(forward, times(-1, MEASURE.cosine(build.wire.lean))),
      ],
    } as const;
  };
  const onCup = (share: number): IAutoMoviePartLeaf.IPort => ({
    ...placedPort({}),
    project: { ...cupRay(share), normal: true },
  });
  const seam = (
    name: string,
    stations: readonly IAutoMoviePartLeaf.IPort[],
    radius: Measure,
    material: "steel" | "fabric",
    color: string,
  ): void => {
    const places = stations.map((port, index) => {
      const key = `${name}-${index}`;
      ports[key] = port;
      return {
        at: { use: "shell", name: key },
        ...(material === "steel" ? { offset: [0, radius, 0] as const } : {}),
      };
    });
    lines[name] = {
      from: places[0]!,
      through: places.slice(1, -1).map((at) => ({ at })),
      to: places[places.length - 1]!,
      material,
      ...(kg !== undefined ? { density: MATTER_DENSITIES[material] } : {}),
      radius,
      color,
    };
  };
  seam(
    "noseWire",
    cup
      ? FACE_MASK_WIRE_PLACES.map(onCup)
      : [-0.5, 0, 0.5].map((share) => onFront(times(times(share, build.bridge), width), noseY)),
    wireR,
    "steel",
    colors.wire,
  );
  if (pleated) {
    const pleatR: Measure = times(times(0.5, build.pleatWidth), thickness);
    const across = [
      times(-1, build.pleatSpan), times(-1, build.front), build.front, build.pleatSpan,
    ];
    for (const [name, share] of [
      ["pleatLower", build.pleats.lower],
      ["pleatMiddle", build.pleats.middle],
      ["pleatUpper", build.pleats.upper],
    ] as const) {
      seam(
        name,
        across.map((x) => onFront(times(x, halfW), times(share, height))),
        pleatR,
        "fabric",
        colors.pleats,
      );
    }
  }
  // The wire centre stands one radius off the shell along its normal. The
  // contact is one more radius forward in the mask's axes, as on the model.
  pieces["shell"] = {
    ...pieces["shell"]!,
    ports,
    sites: {
      noseBridge: {
        at: cup ? [0, 0, 0] : fromFront(0, noseY),
        turn: cup ? undefined : OBJECT_TURNS.Y_TO_POS_Z,
        project: {
          ...(cup ? cupRay(0) : frontRay),
          normalOffset: wireR,
          offset: cup ? [0, wireR, 0] : [0, 0, wireR],
        },
        surface: {
          type: "span",
          length: times(times(0.5, build.bridge), width),
          radius: times(times(0.5, plus(1, build.wire.width)), thickness),
        },
        matter: "steel",
      },
    },
  };

  const cordDensity = times(MATTER_DENSITIES.fabric, build.cordDensity);
  const backZ = times(-1, loopReach);
  const leftHigh: Measure = cup ? { dimension: "upperSpread" } : halfW;
  const leftLow: Measure = cup ? { dimension: "lowerSpread" } : halfW;
  const rightHigh = times(-1, leftHigh);
  const rightLow = times(-1, leftLow);
  const loopMidY: Measure = times(0.5, plus(lowerY, upperY));
  const loopLength = less(upperY, lowerY);
  const leftUpper: IObjectPart.Point = [leftHigh, upperY, 0];
  const leftLower: IObjectPart.Point = [leftLow, lowerY, 0];
  const rightUpper: IObjectPart.Point = [rightHigh, upperY, 0];
  const rightLower: IObjectPart.Point = [rightLow, lowerY, 0];

  if (params.sheet !== undefined) {
    // The dome's equator lies in local XZ. The sewn panels already stand upright.
    const local = ([x, y, z]: IObjectPart.Point): IObjectPart.Point =>
      cup ? [x, z, less(halfH, y)] : [x, y, z];
    const pin = (at: IObjectPart.Point) => ({ own: local(at), at });
    pieces["shell"] = {
      ...pieces["shell"]!,
      at: leftUpper,
      mount: local(leftUpper),
      pins: {
        leftLoopLower: pin(leftLower),
        rightLoopUpper: pin(rightUpper),
        rightLoopLower: pin(rightLower),
        noseBridge: pin([0, noseY, noseZ]),
      },
    };
  }

  for (const [id, grip, sign, backX, upper, lower] of [
    ["loopLeft", "leftEarLoop", 1, halfW, leftUpper, leftLower],
    ["loopRight", "rightEarLoop", -1, west, rightUpper, rightLower],
  ] as const) {
    pieces[id] = {
      shape: {
        type: "path",
        radius: build.cord,
        round: true,
        points: [
          { x: upper[0], y: upperY, z: 0 },
          { x: backX, y: upperY, z: backZ },
          { x: backX, y: lowerY, z: backZ },
          { x: lower[0], y: lowerY, z: 0 },
        ],
      },
      matter: "fabric",
      kgPerM3: cordDensity,
      color: colors.loops,
      at: upper,
      mount: upper,
      sites: {
        [grip]: {
          at: [backX, loopMidY, backZ],
          facing: { out: [sign, 0, 0], along: [0, 1, 0] },
          surface: { type: "span", length: loopLength, radius: build.cord },
          matter: "fabric",
        },
      },
      ...(params.elastic !== undefined ? {
        yields: { type: "cord", matter: params.elastic },
        pins: { lower: { own: lower, at: lower } },
      } : {}),
    };
  }

  const mask = declareObjectPart({
    kg,
    pieces,
    lines,
    rig: {
      symmetries: sidesAlike([
        ["leftEarLoop", "rightEarLoop"],
        ["leftLoopUpper", "rightLoopUpper"],
        ["leftLoopLower", "rightLoopLower"],
      ]),
    },
    sites: {
      wear: {
        at: [0, halfH, 0],
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
        surface: { type: "point" },
        matter: "fabric",
      },
      topEdge: {
        at: [0, height, 0],
        surface: { type: "point" },
        matter: "fabric",
      },
      leftLoopUpper: {
        at: leftUpper,
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
        surface: { type: "point" },
        matter: "fabric",
      },
      leftLoopLower: {
        at: leftLower,
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
        surface: { type: "point" },
        matter: "fabric",
      },
      rightLoopUpper: {
        at: rightUpper,
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
        surface: { type: "point" },
        matter: "fabric",
      },
      rightLoopLower: {
        at: rightLower,
        turn: OBJECT_TURNS.Y_TO_NEG_Z,
        surface: { type: "point" },
        matter: "fabric",
      },
      chinEdge: {
        at: [0, 0, seamed ? less(middleZ, times(0.5, thickness)) : times(0.5, thickness)],
        turn: OBJECT_TURNS.Y_TO_NEG_Y,
        surface: { type: "span", length: times(build.chin, width), radius: times(0.5, thickness) },
        matter: "fabric",
      },
    },
  });
  if (!cup) return withDraw(mask, { draw: FACE_MASK_DRAW, bindings });
  if (params.sheet === undefined)
    return withDraw(mask, {
      bindings,
      draw: { ...FACE_MASK_DRAW, laws: maskLoopSpread(build.loops) },
    });
  return withDraw(mask, {
    bindings: { ...bindings, wireLean: build.wire.lean },
    draw: {
      ...FACE_MASK_DRAW,
      units: {
        ...FACE_MASK_DRAW.units,
        halfHeight: "m",
        wireLean: "degrees",
        wireRise: "m",
        wireDepth: "m",
      },
      laws: {
        ...maskLoopSpread(build.loops),
        halfHeight: { operator: "*", left: 0.5, right: { dimension: "height" } },
        wireRise: { type: "projection", length: "halfHeight", angle: "wireLean", axis: "along" },
        wireDepth: { type: "projection", length: "depth", angle: "wireLean", axis: "across" },
      },
    },
  });
}
