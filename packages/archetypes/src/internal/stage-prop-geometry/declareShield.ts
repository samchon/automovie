import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeShield } from "../../models/weapons/AutoMovieArchetypeShield";
import { SHIELD_BOARD } from "./SHIELD_BOARD";
import { SHIELD_BOSS } from "./SHIELD_BOSS";
import { SHIELD_GRIP } from "./SHIELD_GRIP";

type Dimension = AutoMovieArchetypeShield.Dimension;
type Quantity =
  | number
  | IAutoMovieModelDeclaration.IQuantity<Dimension>
  | IAutoMovieModelDeclaration.IArithmetic<Dimension>;

const scaled = (
  value: Quantity,
  factor: number,
): IAutoMovieModelDeclaration.IArithmetic<Dimension> => ({
  operator: "*",
  left: value,
  right: factor,
});

/**
 * A round board facing `+Z` with a boss on its front and a grip bar against its
 * back. A strapped shield holds the bar near its edge and adds a forearm loop
 * on the other side.
 */
export function declareShield(
  params: AutoMovieArchetypeShield.IParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<AutoMovieArchetypeShield.Affordance, Dimension> {
  const strapped: boolean = params.kind === "strapped";
  const diameter: Quantity = { dimension: "diameter" };
  const radius: Quantity = scaled(diameter, 0.5);
  const bar: number = SHIELD_GRIP / 2;
  const front = { part: "board", align: { y: "max" } } as const;
  const back = {
    part: "board",
    align: { y: "min" },
    axes: "model",
  } as const;
  const strapX: Quantity = scaled(diameter, -0.19);
  const strapHalf: Quantity = scaled(diameter, 0.095);
  const loops = [
    { id: "strap-low", end: "min", y: scaled(strapHalf, -1) },
    { id: "strap-high", end: "max", y: strapHalf },
  ] as const;
  const facing = { out: { x: 0, y: 0, z: 1 } } as const;
  const grip = strapped
    ? { x: scaled(diameter, 0.225), along: { x: 0, y: 1, z: 0 } }
    : { x: 0 as Quantity, along: { x: 1, y: 0, z: 0 } };
  const behind = { x: 0, y: 0, z: -1 } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? params.kind,
    name: {
      buckler: "buckler",
      round: "round shield",
      strapped: "strapped stage shield",
    }[params.kind],
    draw,
    parts: [
      {
        id: "board",
        color: params.kind === "buckler" ? "#8a8d91" : "#a9825a",
        shape: {
          type: "cylinder",
          radius,
          height: SHIELD_BOARD[params.kind],
        },
      },
      {
        id: "boss",
        color: "#6c7076",
        shape: { type: "sphere", radius: SHIELD_BOSS },
      },
      {
        id: "grip",
        color: "#4a3324",
        shape: { type: "cylinder", radius: bar, height: 2 * SHIELD_BOSS },
      },
      ...(strapped
        ? [
            {
              id: "forearm-strap",
              color: "#645579",
              shape: {
                type: "cylinder" as const,
                radius: bar,
                height: scaled(strapHalf, 2),
              },
            },
            ...loops.map(
              (
                loop,
              ): IAutoMovieModelDeclaration.INode<
                IAutoMovieModelElement,
                Dimension
              > => ({
                id: loop.id,
                color: "#645579",
                shape: {
                  type: "strut",
                  radius: bar,
                  from: { ...back, offset: { x: strapX, y: loop.y } },
                  to: { part: "forearm-strap", align: { y: loop.end } },
                },
              }),
            ),
          ]
        : []),
    ],
    connections: [
      {
        parent: { part: null, facing },
        child: { part: "board" },
      },
      { parent: front, child: { part: "boss" } },
      {
        parent: {
          ...back,
          offset: { x: grip.x, z: -bar },
          facing: { out: grip.along, along: behind },
        },
        child: { part: "grip" },
      },
      ...(strapped
        ? ([
            {
              parent: {
                ...back,
                offset: { x: strapX, z: -3 * bar },
                facing: { out: { x: 0, y: 1, z: 0 } },
              },
              child: { part: "forearm-strap" },
            },
          ] as const)
        : []),
    ],
    sites: [
      {
        id: "grip",
        kind: "handle",
        symmetry: "none",
        at: {
          part: "grip",
          axes: "model",
          facing: { out: behind, along: grip.along },
        },
        grip: "power",
        aperture: SHIELD_GRIP,
        length: 2 * SHIELD_BOSS,
      },
      {
        id: "face",
        kind: "surface",
        direction: "normal",
        at: { ...front, axes: "model", facing },
        width: diameter,
        depth: diameter,
      },
      {
        id: "boss",
        kind: "surface",
        direction: "normal",
        at: {
          part: "boss",
          axes: "model",
          offset: { z: SHIELD_BOSS },
          facing,
        },
      },
      {
        id: "rim",
        kind: "ledge",
        direction: "normal",
        at: {
          part: "board",
          axes: "model",
          offset: { y: radius },
          facing: { out: { x: 0, y: 1, z: 0 } },
        },
      },
      ...(strapped
        ? [
            {
              id: "forearm" as const,
              kind: "socket" as const,
              at: {
                part: "forearm-strap",
                axes: "model" as const,
                offset: { z: bar },
                facing: { out: behind },
              },
            },
            ...(
              [
                { id: "rim-negative-x", side: -1 },
                { id: "rim-positive-x", side: 1 },
              ] as const
            ).map(
              (
                mark,
              ): IAutoMovieModelDeclaration.INode<
                IAutoMovieModelSite<AutoMovieArchetypeShield.Affordance>,
                Dimension
              > => ({
                id: mark.id,
                kind: "ledge",
                at: {
                  part: "board",
                  axes: "model",
                  offset: { x: scaled(radius, mark.side) },
                  facing: {
                    out: { x: mark.side, y: 0, z: 0 },
                    along: { x: 0, y: 1, z: 0 },
                  },
                },
              }),
            ),
          ]
        : []),
      {
        // Behind its rearmost part, where it clears the wearer's back.
        id: "slung",
        kind: "socket",
        at: { part: null, align: { z: "min" }, facing: { out: behind } },
      },
    ],
    physics: {
      mass: { dimension: "mass" },
      material: strapped ? "foam" : "composite",
      acoustic: strapped ? "soft" : "wood",
    },
  };
}
