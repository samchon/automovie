import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeStageSling } from "../../models/props/equipment/AutoMovieArchetypeStageSling";
import { touching } from "../contact-surfaces/touching";
import { cordOf } from "../yielding-parts/cordOf";
import type { LongImplementDrawDimension } from "./LongImplementDrawDimension";
import { STAGE_SLING_COLORS } from "./STAGE_SLING_COLORS";

/**
 * A sling hung folded from the hand. Two taut cords of equal length run from the
 * ends of the pouch up to the hand, where the finger loop and the release knot
 * sit side by side.
 *
 * Cord whose matter was measured is limp and one piece from the loop through the
 * pouch to the knot, fast at the loop alone. Its two halves then hang side by side,
 * and the knot is let go by letting go of its hold.
 */
export function declareStageSling(
  params: AutoMovieArchetypeStageSling.IParams,
  draw: IAutoMovieModelDraw<LongImplementDrawDimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStageSling.Affordance,
  LongImplementDrawDimension
> {
  const mass = { dimension: "mass" } as const;
  const length = { dimension: "length" } as const;
  const shaftDiameter = { dimension: "shaftDiameter" } as const;
  const pouchLength = { dimension: "pouchLength" } as const;
  const pouchWidth = { dimension: "pouchWidth" } as const;
  const loop = { dimension: "loop" } as const;
  const knot = { dimension: "knot" } as const;
  const colors = { ...STAGE_SLING_COLORS, ...params.colors };
  const cordRadius = {
    operator: "*",
    left: 0.5,
    right: shaftDiameter,
  } as const;
  const cords = [
    { id: "cord-loop", from: { part: "pouch", align: { z: "max" } } },
    { id: "cord-release", from: { part: "pouch", align: { z: "min" } } },
  ] as const;
  const limp: boolean = params.matter !== undefined;
  // Half of the cord the pouch does not take, for each side.
  const reach = {
    operator: "*",
    left: 0.5,
    right: { operator: "-", left: length, right: pouchLength },
  } as const;
  const front = { operator: "*", left: 0.5, right: pouchLength } as const;
  const back = { operator: "*", left: -0.5, right: pouchLength } as const;
  const hand: IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, LongImplementDrawDimension> = {
    part: "pouch",
    // Both cords end the same distance from their pouch ends, so the hand is
    // where a line lowered over the pouch's middle first comes that near.
    cast: {
      from: { part: "pouch", offset: { y: length } },
      toward: { x: 0, y: -1, z: 0 },
      stop: {
        distance: reach,
        from: cords[0].from,
      },
    },
  };
  return {
    type: "model",
    id: params.id ?? "longTool",
    location: params.location,
    name: "sling",
    draw,
    parts: [
      {
        id: "pouch",
        color: colors.pouch,
        shape: {
          type: "box",
          width: pouchWidth,
          height: shaftDiameter,
          depth: pouchLength,
        },
      },
      ...(limp
        ? [
            {
              id: "cord",
              color: colors.cord,
              shape: {
                type: "path",
                points: [
                  { x: 0, y: reach, z: front },
                  { x: 0, y: 0, z: front },
                  { x: 0, y: 0, z: back },
                  { x: 0, y: reach, z: back },
                ],
                radius: cordRadius,
                round: true,
              },
              ...cordOf(params.matter, ["grip"], ["pouch", "knot"]),
            } as const,
          ]
        : cords.map(
            ({ id: cord, from }) =>
              ({
                id: cord,
                color: colors.cord,
                shape: { type: "strut", radius: cordRadius, from, to: hand },
              }) as const,
          )),
      {
        id: "loop",
        color: colors.cord,
        shape: { type: "torus", radius: { operator: "*", left: 0.5, right: { operator: "+", left: loop, right: shaftDiameter } }, tube: cordRadius, sides: 12, segments: 32 },
      },
      {
        id: "knot",
        color: colors.cord,
        shape: { type: "sphere", radius: { operator: "*", left: 0.5, right: knot } },
      },
    ],
    // The cords are sewn to the pouch, and one ends in the knot.
    fits: limp
      ? [
          { parts: ["pouch", "cord", "loop"], depth: cordRadius },
          { parts: ["cord", "knot"], depth: { operator: "*", left: 0.5, right: knot } },
        ]
      : [{ parts: ["pouch", ...cords.map(({ id: cord }) => cord), "loop", "knot"], depth: cordRadius }],
    connections: [
      { parent: { part: null }, child: { part: "pouch" } },
      ...(limp
        ? [
            { parent: { part: null }, child: { part: "cord" } },
            {
              parent: { part: null, offset: { y: reach, z: front }, turn: { x: 90 } },
              child: { part: "loop", align: { x: "center", z: "max" } },
            },
            {
              parent: { part: null, offset: { y: reach, z: back } },
              child: { part: "knot" },
            },
          ] as const
        : [
            { parent: { ...hand, turn: { x: 90 } }, child: { part: "loop", align: { x: "min" } } },
            { parent: hand, child: { part: "knot", align: { x: "max" } } },
          ] as const),
    ],
    sites: touching([
      {
        id: "grip",
        symmetry: "round",
        at: { part: "loop", facing: { out: { x: 0, y: 0, z: -1 } } },
        aperture: loop,
        length: loop,
      },
      {
        id: "release",
        symmetry: "round",
        at: { part: "knot", facing: { out: { x: 0, y: 0, z: 1 } } },
        aperture: knot,
        length: knot,
      },
      {
        id: "pouch",
        at: { part: "pouch", align: { y: "max" } },
      },
    ]),
    physics: { mass, material: "composite", acoustic: "wood" },
  };
}
