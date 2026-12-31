import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMoviePartAssembly,
  IAutoMoviePartLeaf,
  IAutoMoviePartPort,
  IAutoMoviePartRef,
} from "@automovie/interface";

import { AutoMovieArchetypeLocalFrame } from "../../../primitives/assembly/AutoMovieArchetypeLocalFrame";
import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import { AutoMovieArchetypePart } from "../../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeContact } from "../../../primitives/physics/AutoMovieArchetypeContact";
import { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";
import type { AutoMovieArchetypeWall } from "../../../templates/architecture/AutoMovieArchetypeWall";
import { WALL_CONSTANTS } from "./WALL_CONSTANTS";

const { WALL_COLOR, WALL_FORMS, WALL_MASONRY_MODULE, WALL_UNITS } = WALL_CONSTANTS;

type Dimension = AutoMovieArchetypeWall.Dimension | "blockLength" | "blockHeight";
type M = IAutoMovieModelDeclaration.IExpression<string>;
type P = readonly [M, M, M];
type Shape = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.IElement, string>["shape"];
type Site = IAutoMovieModelDeclaration.IBind<IAutoMoviePartLeaf.ISurface, string>;

const mul = AutoMovieArchetypeMeasure.product;
const sum = AutoMovieArchetypeMeasure.sum;
const diff = AutoMovieArchetypeMeasure.difference;
const CHIP = 0.06;

const COPING_REVEAL: IAutoMoviePartLeaf["drawing"] = AutoMovieArchetypeFinish.plate({
  axis: "y",
  outline: [
    [-1, -0.96], [-0.994, -1], [0.994, -1], [1, -0.96],
    [1, 0.96], [0.994, 1], [-0.994, 1], [-1, 0.96],
  ],
  stations: [
    [0, 1, 1], [0.89, 1, 1], [0.898, 0.96, 0.996],
    [0.917, 0.96, 0.996], [0.925, 1, 1], [1, 1, 1],
  ],
});

function place(at: P, out?: P, along?: P): IAutoMoviePartPort["frame"] {
  return out === undefined
    ? AutoMovieArchetypeLocalFrame.turns(at, [])
    : AutoMovieArchetypeLocalFrame.facing(at, out, along);
}

function rect(left: M, bottom: M, right: M, top: M) {
  return [
    { x: left, y: bottom },
    { x: right, y: bottom },
    { x: right, y: top },
    { x: left, y: top },
  ];
}

/** Pure two-layer declaration of a full-height or low wall (intact or coursed masonry with breach). */
export function declareWallPart(
  params: AutoMovieArchetypeWall.IPartParams = {},
): IAutoMoviePartAssembly {
  const kind: AutoMovieArchetypeWall.Kind = params.kind ?? "full";
  const form: AutoMovieArchetypeWall.IForm = params.form ?? WALL_FORMS[kind];
  const color: string = params.colors?.wall ?? WALL_COLOR;
  const ref = kind === "low"
    ? { height: 0.8, length: 2, thickness: 0.3, mass: 600 }
    : { height: 2.5, length: 2.4384, thickness: 0.2, mass: 1250 };
  const breach = params.breach;
  const block = breach?.block ?? WALL_MASONRY_MODULE;
  const specimen = params.source === "specimen";

  const lengthLimit = {
    minimum: 0,
    maximum: null,
    open: "minimum" as const,
    unit: "m" as const,
    source: "Measure the finished wall in metres.",
  };

  const units: Partial<Record<Dimension, typeof WALL_UNITS[AutoMovieArchetypeWall.Dimension]>> = {
    height: WALL_UNITS.height,
    length: WALL_UNITS.length,
    thickness: WALL_UNITS.thickness,
    mass: WALL_UNITS.mass,
    ...(breach ? { blockLength: "m", blockHeight: "m" } as const : {}),
    ...(breach !== undefined || params.fractureEnergy !== undefined
      ? { fractureEnergy: WALL_UNITS.fractureEnergy }
      : {}),
  };

  const draw: IAutoMovieModelDraw<Dimension> = {
    family: "wall",
    units: units as Readonly<Record<Dimension, typeof WALL_UNITS[AutoMovieArchetypeWall.Dimension]>>,
    limits: {
      height: lengthLimit,
      length: lengthLimit,
      thickness: lengthLimit,
      ...(breach ? { blockLength: lengthLimit, blockHeight: lengthLimit } : {}),
      mass: { ...lengthLimit, unit: "kg", source: "Weigh the intact wall." },
      ...(breach !== undefined || params.fractureEnergy !== undefined
        ? {
            fractureEnergy: {
              ...lengthLimit,
              unit: "J",
              required: true as const,
              source: "Calibrated impact threshold for the selected breach.",
            },
          }
        : {}),
    },
    unseeded: "midpoint",
  };

  const stated: Readonly<Partial<Record<Dimension, M>>> = {
    height: params.height ?? (specimen ? undefined : ref.height),
    length: params.length ?? (specimen ? undefined : ref.length),
    thickness: params.thickness ?? (specimen ? undefined : ref.thickness),
    mass: params.mass ?? (specimen ? undefined : ref.mass),
    ...(breach ? { blockLength: block.length, blockHeight: block.height } : {}),
    ...(params.fractureEnergy !== undefined ? { fractureEnergy: params.fractureEnergy } : {}),
  };

  const bindings: Record<string, M> = {};
  for (const name of Object.keys(units) as Dimension[]) {
    const v = stated[name];
    if (v !== undefined) bindings[name] = v;
  }

  const height: M = { dimension: "height" };
  const length: M = { dimension: "length" };
  const thickness: M = { dimension: "thickness" };
  const mass: M = { dimension: "mass" };
  const blockLength: M = { dimension: "blockLength" };
  const blockHeight: M = { dimension: "blockHeight" };

  const halfH: M = mul([0.5, height]);
  const front: M = mul([0.5, thickness]);

  let solidName: string;
  let solidShape: Shape;
  let solidAt: P;
  let solidDrawing: IAutoMoviePartLeaf["drawing"];
  if (breach === undefined) {
    solidName = "wall";
    solidShape = { type: "box", width: length, height, depth: thickness };
    solidAt = [0, halfH, 0];
    solidDrawing = COPING_REVEAL;
  } else {
    const left: M = mul([-0.5, length]);
    const right: M = mul([0.5, length]);
    const halfWidth: M = mul([0.5, breach.width]);
    solidName = "masonry";
    solidShape = {
      type: "pattern",
      element: {
        type: "extrusion",
        outer: rect(left, 0, sum([left, blockLength]), blockHeight),
        depth: thickness,
      },
      rule: {
        type: "lattice",
        step: { x: blockLength, y: 0, z: 0 },
        row: { x: 0, y: blockHeight, z: 0 },
        shifts: [0, -0.5],
        fill: { outline: rect(left, 0, right, height) },
        loose: [
          rect(
            diff(breach.centre, halfWidth),
            breach.bottom,
            sum([breach.centre, halfWidth]),
            sum([breach.bottom, breach.height]),
          ),
        ],
      },
    };
    solidAt = [0, 0, 0];
    solidDrawing = { type: "truncate", share: CHIP };
  }

  const sites: Record<string, Site> = {
    face: AutoMovieArchetypeContact.pad({ width: length, depth: height, frame: place([0, halfH, front], [0, 0, 1], [1, 0, 0]) }),
    top: AutoMovieArchetypeContact.edge({ length, frame: place([0, height, front], [0, 1, 0], [1, 0, 0]) }),
    ...(form.seat
      ? {
          seat: AutoMovieArchetypeContact.of({
            frame: place([0, height, front], [0, 1, 0], [1, 0, 0]),
            shape: { type: "seat", width: length, depth: thickness },
          }),
        }
      : {}),
  };

  const wallPorts: Record<string, IAutoMoviePartPort> = {
    base: { frame: place([0, 0, 0]), accepts: "both" },
    mount: { frame: place([0, 0, 0]), accepts: "base" },
    [`solid/${solidName}`]: { frame: place(solidAt), accepts: "support" },
  };
  const exportedPorts: Record<string, IAutoMoviePartRef> = {
    base: AutoMovieArchetypePart.ref("wall", "base"),
    mount: AutoMovieArchetypePart.ref("wall", "mount"),
  };
  const exportedSites: Record<string, IAutoMoviePartRef> = {};
  for (const [k, s] of Object.entries(sites)) {
    wallPorts[k] = { frame: s.frame, accepts: "support" };
    exportedPorts[k] = AutoMovieArchetypePart.ref("wall", k);
    exportedSites[k] = AutoMovieArchetypePart.ref("wall", k);
  }

  const solidUse = `wall/${solidName}`;
  const inner = AutoMovieArchetypePart.assemble({
    base: "wall",
    totalKg: mass,
    uses: {
      wall: AutoMovieArchetypePart.use(AutoMovieArchetypePart.frame(wallPorts, sites)),
      [solidUse]: AutoMovieArchetypePart.use(
        AutoMovieArchetypePart.leaf({
          element: {
            shape: solidShape,
            material: "concrete",
            color,
            roughness: 0.8,
            weight: { type: "allocated", share: 1 },
          },
          ports: { origin: { frame: place([0, 0, 0]), accepts: "base" } },
          drawing: solidDrawing,
        }),
      ),
    },
    joins: {
      [solidUse]: AutoMovieArchetypePart.fixed(
        AutoMovieArchetypePart.ref("wall", `solid/${solidName}`),
        AutoMovieArchetypePart.ref(solidUse, "origin"),
      ),
    },
    ports: exportedPorts,
    sites: exportedSites,
  });

  const forward = (keys: readonly string[]) =>
    Object.fromEntries(keys.map((k) => [k, AutoMovieArchetypePart.ref("drawn", k)]));

  return AutoMovieArchetypePart.assemble({
    base: "drawn",
    uses: { drawn: AutoMovieArchetypePart.use(inner, { draw, bindings }) },
    joins: {},
    ports: forward(Object.keys(exportedPorts)),
    sites: forward(Object.keys(exportedSites)),
    ...(breach ? { fragments: [{ id: "block", uses: ["drawn"], each: "loose" as const }] } : {}),
    ...(params.fractureEnergy !== undefined
      ? { flight: { outcome: { fracture: params.fractureEnergy } } }
      : {}),
  });
}
