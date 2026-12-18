import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeStageFootwear } from "../../props/equipment/AutoMovieArchetypeStageFootwear";
import { sumArchetypeTerms } from "../model-assembly/sumArchetypeTerms";
import type { IStageFootwearProfile } from "./IStageFootwearProfile";
import { STAGE_FOOTWEAR_HEEL_SEAT } from "./STAGE_FOOTWEAR_HEEL_SEAT";
import { STAGE_FOOTWEAR_PROFILES } from "./STAGE_FOOTWEAR_PROFILES";

/**
 * A sole with four upright walls round a clear foot cavity, and a round pull
 * loop on two stays behind the heel.
 */
export function declareStageFootwear(
  dimensions: IAutoMovieModelDimensions<
    AutoMovieArchetypeStageFootwear.Dimension,
    { kind: AutoMovieArchetypeStageFootwear.Kind }
  >,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStageFootwear.Affordance,
  AutoMovieArchetypeStageFootwear.Dimension
> {
  const { kind } = dimensions.choices;
  const { length, width, height } = dimensions.values as Readonly<
    Record<AutoMovieArchetypeStageFootwear.Dimension, number>
  >;
  const {
    thickness: wall,
    tint: color,
    mass,
  }: IStageFootwearProfile = STAGE_FOOTWEAR_PROFILES[kind];
  const outer: number = sumArchetypeTerms([1, length], [2, wall]);
  const heelSeat = sumArchetypeTerms([1, wall], [1, STAGE_FOOTWEAR_HEEL_SEAT]);
  const uppers = [
    { id: "left-upper", side: "max", grip: "heelLeft", out: 1 },
    { id: "right-upper", side: "min", grip: "heelRight", out: -1 },
  ] as const;
  const ends = [
    { id: "toe", end: "max" },
    { id: "heel", end: "min" },
  ] as const;
  // The pull loop's two ends, 7 cm above the upper and 17 mm behind the heel.
  const [left, right] = ([0.03, -0.03] as const).map(
    (x) =>
      ({
        part: "heel",
        align: { y: "max", z: "min" },
        offset: { x, y: 0.07, z: -0.017 },
      }) as const,
  );
  return {
    id,
    name: kind === "shoe" ? "stage slip-on shoe" : "stage ankle sock",
    dimensions,
    parts: [
      {
        id: "sole",
        color,
        shape: {
          type: "box",
          width: sumArchetypeTerms([1, width], [2, wall]),
          height: wall,
          depth: outer,
        },
      },
      ...uppers.map(
        ({ id: upper }) =>
          ({
            id: upper,
            color,
            shape: { type: "box", width: wall, height, depth: outer },
          }) as const,
      ),
      ...ends.map(
        ({ id: end }) =>
          ({
            id: end,
            color,
            shape: { type: "box", width, height, depth: wall },
          }) as const,
      ),
      {
        id: "left-pull-stay",
        color,
        shape: {
          type: "strut",
          radius: 0.006,
          from: { part: "heel", offset: { x: 0.03 } },
          to: left!,
        },
      },
      {
        id: "right-pull-stay",
        color,
        shape: {
          type: "strut",
          radius: 0.006,
          from: { part: "heel", offset: { x: -0.03 } },
          to: right!,
        },
      },
      {
        id: "pull",
        color: "#eaaf54",
        shape: { type: "strut", radius: 0.013, from: right!, to: left! },
      },
    ],
    connections: [
      { parent: { part: null }, child: { part: "sole", align: { y: "min" } } },
      ...uppers.map(
        ({ id: upper, side }) =>
          ({
            parent: { part: "sole", align: { x: side, y: "max" } },
            child: { part: upper, align: { x: side, y: "min" } },
          }) as const,
      ),
      ...ends.map(
        ({ id: part, end }) =>
          ({
            parent: { part: "sole", align: { y: "max", z: end } },
            child: { part, align: { y: "min", z: end } },
          }) as const,
      ),
    ],
    sites: [
      {
        id: "hold",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "pull",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: -1 } },
        },
        grip: "power",
        aperture: 0.026,
        length: 0.06,
      },
      // A hand beside the heel pinches the wall at its rim: the palm on its outer face, the fingers toward the heel.
      ...uppers.map(
        ({ id: upper, grip, out }) =>
          ({
            id: grip,
            kind: "handle",
            at: {
              part: upper,
              align: { y: "max", z: "min" },
              offset: { z: heelSeat },
              facing: {
                out: { x: out, y: 0, z: 0 },
                along: { x: 0, y: -1, z: 0 },
              },
            },
            grip: "precision",
            aperture: wall,
          }) as const,
      ),
      {
        id: "opening",
        kind: "aperture",
        at: {
          part: "toe",
          align: { y: "max", z: "min" },
          facing: { out: { x: 0, y: 0, z: -1 } },
        },
        width,
        height: length,
      },
      {
        id: "wear",
        kind: "socket",
        at: {
          part: "sole",
          align: { y: "max", z: "min" },
          offset: { z: heelSeat },
        },
      },
    ],
    physics: { mass, material: "composite", acoustic: "soft" },
  };
}
