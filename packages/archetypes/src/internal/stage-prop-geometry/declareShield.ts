import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeShield } from "../../weapons/AutoMovieArchetypeShield";
import { SHIELD_BOARD } from "./SHIELD_BOARD";
import { SHIELD_BOSS } from "./SHIELD_BOSS";
import { SHIELD_GRIP } from "./SHIELD_GRIP";

/**
 * A round board facing `+Z` with a boss on its front and a grip bar against its
 * back. A strapped shield holds the bar near its edge and adds a forearm loop
 * on the other side.
 */
export function declareShield(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeShield.Dimension>,
  params: AutoMovieArchetypeShield.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeShield.Affordance,
  AutoMovieArchetypeShield.Dimension
> {
  const { diameter, mass } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeShield.Dimension, number>
  >;
  const strapped: boolean = params.kind === "strapped";
  /** A share of the board's diameter. */
  const share = (factor: number): number =>
    AutoMovieCoreModelCompiler.derive(
      { terms: [{ factor, powers: { diameter: 1 } }] },
      { diameter },
    );
  const radius: number = share(0.5);
  const bar: number = SHIELD_GRIP / 2;
  const front = { part: "board", align: { y: "max" } } as const;
  const back = {
    part: "board",
    align: { y: "min" },
    axes: "model",
  } as const;
  const strap = { x: share(-0.19), half: share(0.095) } as const;
  const loops = [
    { id: "strap-low", end: "min", y: -strap.half },
    { id: "strap-high", end: "max", y: strap.half },
  ] as const;
  const facing = { out: { x: 0, y: 0, z: 1 } } as const;
  const grip = strapped
    ? { x: share(0.225), along: { x: 0, y: 1, z: 0 } }
    : { x: 0, along: { x: 1, y: 0, z: 0 } };
  const behind = { x: 0, y: 0, z: -1 } as const;
  return {
    id: params.id,
    name: {
      buckler: "buckler",
      round: "round shield",
      strapped: "strapped stage shield",
    }[params.kind],
    dimensions,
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
                type: "cylinder",
                radius: bar,
                height: 2 * strap.half,
              },
            } as const,
            ...loops.map(
              (loop): IAutoMovieModelElement => ({
                id: loop.id,
                color: "#645579",
                shape: {
                  type: "strut",
                  radius: bar,
                  from: { ...back, offset: { x: strap.x, y: loop.y } },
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
                offset: { x: strap.x, z: -3 * bar },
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
              id: "forearm",
              kind: "socket",
              at: {
                part: "forearm-strap",
                axes: "model",
                offset: { z: bar },
                facing: { out: behind },
              },
            } as const,
            ...(
              [
                { id: "rim-negative-x", side: -1 },
                { id: "rim-positive-x", side: 1 },
              ] as const
            ).map(
              (
                mark,
              ): IAutoMovieModelSite<AutoMovieArchetypeShield.Affordance> => ({
                id: mark.id,
                kind: "ledge",
                at: {
                  part: "board",
                  axes: "model",
                  offset: { x: mark.side * radius },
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
      mass,
      material: strapped ? "foam" : "composite",
      acoustic: strapped ? "soft" : "wood",
    },
  };
}
