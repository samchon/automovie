import type {
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeStageFootwear } from "../../models/props/equipment/AutoMovieArchetypeStageFootwear";
import type { IStageFootwearProfile } from "./IStageFootwearProfile";
import { STAGE_FOOTWEAR_HEEL_SEAT } from "./STAGE_FOOTWEAR_HEEL_SEAT";
import { STAGE_FOOTWEAR_PROFILES } from "./STAGE_FOOTWEAR_PROFILES";

type Dimension = AutoMovieArchetypeStageFootwear.Dimension;

/**
 * A sole with four upright walls round a clear foot cavity, and a round pull
 * loop on two stays behind the heel.
 */
export function declareStageFootwear(
  kind: AutoMovieArchetypeStageFootwear.Kind,
  draw: IAutoMovieModelDraw<Dimension>,
  location: IAutoMovieCompilerLocation,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStageFootwear.Affordance,
  Dimension
> {
  const { thickness: wall, tint: color }: IStageFootwearProfile =
    STAGE_FOOTWEAR_PROFILES[kind];
  const length = { dimension: "length" } as const;
  const width = { dimension: "width" } as const;
  const height = { dimension: "height" } as const;
  const outer: IAutoMovieModelDeclaration.IArithmetic<Dimension> = {
    operator: "+",
    left: length,
    right: 2 * wall,
  };
  const outerWidth: IAutoMovieModelDeclaration.IArithmetic<Dimension> = {
    operator: "+",
    left: width,
    right: 2 * wall,
  };
  const heelSeat: number = wall + STAGE_FOOTWEAR_HEEL_SEAT;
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
    type: "model",
    location,
    id: id ?? `stage-${kind}`,
    name: kind === "shoe" ? "stage slip-on shoe" : "stage ankle sock",
    draw,
    parts: [
      {
        id: "sole",
        color,
        shape: {
          type: "box",
          width: outerWidth,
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
            symmetry: "none",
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
    physics: {
      mass: { dimension: "mass" },
      material: "composite",
      acoustic: "soft",
    },
  };
}
