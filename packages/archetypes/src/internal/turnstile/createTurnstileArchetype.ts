import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelJoint,
  IAutoMovieModelLimit,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeTurnstile } from "../../models/architecture/interior/AutoMovieArchetypeTurnstile";
import { TURNSTILE_UNITS } from "./TURNSTILE_UNITS";

type Dimension = AutoMovieArchetypeTurnstile.Dimension;
type Affordance = AutoMovieArchetypeTurnstile.Affordance;
type Node<T> = IAutoMovieModelDeclaration.INode<T, Dimension>;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;

/** Chamfer of a cabinet's top edges, metres: an authored rounding. */
const CHAMFER: number = 0.03;

const LENGTH: IAutoMovieModelLimit<Dimension> = {
  required: true,
  unit: "m",
  minimum: 0,
  maximum: null,
  open: "minimum",
  source: "Positive authored length of the gate.",
};

/** A tripod turnstile beside one cabinet, or a flap gate between two. */
export function createTurnstileArchetype(
  params: AutoMovieArchetypeTurnstile.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind, location, id, ...fixed } = params;
  const shared: Partial<Record<Dimension, IAutoMovieModelLimit<Dimension>>> = {
    passageWidth: LENGTH,
    cabinetWidth: LENGTH,
    cabinetHeight: LENGTH,
    cabinetLength: LENGTH,
    readerWidth: LENGTH,
    readerLength: LENGTH,
    readerHeight: LENGTH,
    mass: { ...LENGTH, unit: "kg", source: "Weigh the assembled gate." },
  };
  const tripod: typeof shared = {
    ...shared,
    hubHeight: LENGTH,
    hubDiameter: LENGTH,
    hubDepth: LENGTH,
    armReach: LENGTH,
    armDiameter: LENGTH,
  };
  const flap: typeof shared = {
    ...shared,
    leafHeight: LENGTH,
    leafThickness: LENGTH,
    leafClearance: LENGTH,
    leafGap: LENGTH,
  };
  const passageWidth = { dimension: "passageWidth" } as const;
  const cabinetHeight = { dimension: "cabinetHeight" } as const;
  const cabinetWidth = { dimension: "cabinetWidth" } as const;
  const cabinetLength = { dimension: "cabinetLength" } as const;
  const readerWidth = { dimension: "readerWidth" } as const;
  const readerLength = { dimension: "readerLength" } as const;
  const half: Value = { operator: "*", left: 0.5, right: passageWidth };
  const halfWidth: Value = { operator: "*", left: 0.5, right: cabinetWidth };
  const sides =
    kind === "flap"
      ? ([
          { name: "left", sign: 1, inner: "min", outer: "max" },
          { name: "right", sign: -1, inner: "max", outer: "min" },
        ] as const)
      : ([{ name: "right", sign: -1, inner: "max", outer: "min" }] as const);
  const lower: Value = { operator: "-", left: cabinetHeight, right: CHAMFER };
  const inside: Value = { operator: "-", left: halfWidth, right: CHAMFER };
  const negate = (value: Value): Value => ({
    operator: "*",
    left: -1,
    right: value,
  });
  const parts: Node<IAutoMovieModelElement>[] = [
    ...sides.map(
      ({ name }): Node<IAutoMovieModelElement> => ({
        id: `cabinet-${name}`,
        color: "#b9bec4",
        shape: {
          type: "extrusion",
          outer: [
            { x: negate(halfWidth), y: 0 },
            { x: halfWidth, y: 0 },
            { x: halfWidth, y: lower },
            { x: inside, y: cabinetHeight },
            { x: negate(inside), y: cabinetHeight },
            { x: negate(halfWidth), y: lower },
          ],
          depth: cabinetLength,
        },
      }),
    ),
    {
      id: "reader",
      color: "#22252a",
      shape: {
        type: "box",
        width: readerWidth,
        height: { dimension: "readerHeight" },
        depth: readerLength,
      },
    },
  ];
  const connections: Node<IAutoMovieModelConnection>[] = [
    ...sides.map(
      ({ name, sign, inner }): Node<IAutoMovieModelConnection> => ({
        parent: {
          part: null,
          offset: { x: { operator: "*", left: sign, right: half } },
        },
        child: { part: `cabinet-${name}`, align: { x: inner, y: "min" } },
      }),
    ),
    {
      parent: {
        part: "cabinet-right",
        align: { y: "max", z: "min" },
        offset: { z: CHAMFER },
      },
      child: { part: "reader", align: { y: "min", z: "min" } },
    },
  ];
  const sites: Node<IAutoMovieModelSite<Affordance>>[] = [
    {
      id: "cardReader",
      kind: "surface",
      at: { part: "reader", align: { y: "max" } },
      width: readerWidth,
      depth: readerLength,
    },
    {
      id: "passageCorridor",
      kind: "aperture",
      at: { part: null },
      width: passageWidth,
      height: cabinetHeight,
    },
  ];
  const joints: Node<IAutoMovieModelJoint<Affordance>>[] = [];
  if (kind === "tripod") {
    const armReach = { dimension: "armReach" } as const;
    const armDiameter = { dimension: "armDiameter" } as const;
    const armRadius: Value = { operator: "*", left: 0.5, right: armDiameter };
    const hubTop = { part: "hub", align: { y: "max" } } as const;
    parts.push(
      {
        id: "hub",
        color: "#55595f",
        shape: {
          type: "cylinder",
          radius: {
            operator: "*",
            left: 0.5,
            right: { dimension: "hubDiameter" },
          },
          height: { dimension: "hubDepth" },
        },
      },
      ...([0, 1, 2] as const).map(
        (k): Node<IAutoMovieModelElement> => ({
          id: `arm-${k}`,
          color: "#c9ced3",
          shape: {
            type: "strut",
            radius: armRadius,
            from: hubTop,
            to: {
              ...hubTop,
              turn: { y: 120 * k },
              reach: { x: armReach, y: armReach },
            },
          },
        }),
      ),
    );
    connections.push({
      parent: {
        part: "cabinet-right",
        align: { x: "max", y: "min" },
        offset: { y: { dimension: "hubHeight" } },
        facing: { out: { x: 1, y: 1, z: 0 }, along: { x: 1, y: -1, z: 0 } },
      },
      child: { part: "hub", align: { y: "min" } },
    });
    joints.push({
      id: "barrierArm",
      kind: "hinge",
      at: hubTop,
      travel: 360,
      carries: ["hub", "arm-0", "arm-1", "arm-2"],
      rides: null,
    });
    sites.push({
      id: "armBar",
      kind: "bar",
      symmetry: "round",
      at: {
        ...hubTop,
        axes: "model",
        facing: { out: { x: 0, y: 1, z: 0 } },
      },
      to: { ...hubTop, reach: { x: armReach, y: armReach } },
      grip: "power",
      aperture: armDiameter,
    });
  } else {
    const leafWidth: Value = {
      operator: "*",
      left: 0.5,
      right: {
        operator: "-",
        left: passageWidth,
        right: { dimension: "leafGap" },
      },
    };
    for (const { name, inner, outer } of sides) {
      const leaf = `leaf-${name}`;
      parts.push({
        id: leaf,
        color: "#d6e6ef",
        surface: "glass",
        shape: {
          type: "box",
          width: leafWidth,
          height: { dimension: "leafHeight" },
          depth: { dimension: "leafThickness" },
        },
      });
      connections.push({
        parent: {
          part: `cabinet-${name}`,
          align: { x: inner, y: "min" },
          offset: { y: { dimension: "leafClearance" } },
        },
        child: { part: leaf, align: { x: outer, y: "min" } },
      });
      joints.push({
        id: name === "left" ? "leftPaddleLeaf" : "rightPaddleLeaf",
        kind: "hinge",
        at: {
          part: leaf,
          align: { x: outer },
          facing: {
            out: { x: 0, y: name === "left" ? 1 : -1, z: 0 },
            along: { x: name === "left" ? -1 : 1, y: 0, z: 0 },
          },
        },
        travel: 90,
        carries: [leaf],
        rides: null,
      });
    }
  }
  return {
    type: "model",
    location,
    id: id ?? "turnstile",
    name: kind === "tripod" ? "tripod turnstile" : "flap gate",
    draw: {
      family: "turnstile",
      units: TURNSTILE_UNITS,
      seed,
      fixed,
      choices: {
        kind: {
          value: kind,
          options: { tripod: { limits: tripod }, flap: { limits: flap } },
        },
      },
      constraints:
        kind === "tripod"
          ? [
              {
                terms: { passageWidth: 1, armReach: -1.5 },
                minimum: 0,
                reason: "The level arm stops short of the passage's far side.",
              },
              {
                terms: { cabinetHeight: 1, hubHeight: -1 },
                minimum: 0,
                reason: "The hub sits on the cabinet's inner face.",
              },
              {
                terms: { cabinetWidth: 1, readerWidth: -1 },
                minimum: 2 * CHAMFER,
                reason: "The reader fits on the flat top of the cabinet.",
              },
              {
                terms: { cabinetLength: 1, readerLength: -1 },
                minimum: CHAMFER,
                reason: "The reader fits along the cabinet.",
              },
            ]
          : [
              {
                terms: {
                  cabinetHeight: 1,
                  leafClearance: -1,
                  leafHeight: -1,
                },
                minimum: 0,
                reason: "Each leaf hangs from its cabinet's inner face.",
              },
              {
                terms: { passageWidth: 1, leafGap: -1 },
                minimum: 0,
                reason: "Two leaves meet across the passage.",
              },
              {
                terms: { cabinetWidth: 1, readerWidth: -1 },
                minimum: 2 * CHAMFER,
                reason: "The reader fits on the flat top of the cabinet.",
              },
              {
                terms: { cabinetLength: 1, readerLength: -1 },
                minimum: CHAMFER,
                reason: "The reader fits along the cabinet.",
              },
            ],
    },
    parts,
    connections,
    joints,
    sites,
    physics: { mass: { dimension: "mass" }, material: "steel", rests: "steel" },
  };
}
