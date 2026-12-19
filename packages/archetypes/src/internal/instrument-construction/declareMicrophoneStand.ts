import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelLaw,
} from "@automovie/interface";

import type { AutoMovieArchetypeMicrophone } from "../../models/music/AutoMovieArchetypeMicrophone";
import { MICROPHONE_ESTIMATES } from "./MICROPHONE_ESTIMATES";

/**
 * A boom stand at its lowest: three legs, one straight back from the boom, the
 * lower tube on their hub, and the upper tube sliding in it with the boom along
 * `+Z` and the clip on the boom's end.
 */
export function declareMicrophoneStand(
  dimensions: IAutoMovieModelDimensions<AutoMovieArchetypeMicrophone.Dimension>,
  id: string | undefined,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeMicrophone.Affordance,
  AutoMovieArchetypeMicrophone.Dimension
> {
  const values = dimensions.values as Readonly<
    Record<AutoMovieArchetypeMicrophone.Dimension, number>
  >;
  const { minHeight, boom, mass } = values;
  const { lower, upper, leg, hub, overlap, clip } = MICROPHONE_ESTIMATES;
  const sum = (
    ...terms: IAutoMovieModelLaw.ITerm<AutoMovieArchetypeMicrophone.Dimension>[]
  ): number =>
    AutoMovieCoreModelCompiler.derive({ terms }, values);
  // The upper tube's lower end lies an overlap below the lower tube's top.
  const lowest = { factor: 1, powers: { minHeight: 1 } };
  const sleeve: number = sum(lowest, { factor: -overlap });
  const sunk: number = sum(lowest, { factor: -2 * overlap });
  return {
    id,
    name: "microphone stand",
    dimensions,
    parts: [
      {
        id: "leg",
        shape: {
          type: "strut",
          radius: leg / 2,
          from: { part: null, offset: { y: hub } },
          to: {
            part: null,
            offset: { y: leg / 2 },
            reach: { z: sum({ factor: 1 / 2, powers: { spread: 1 } }) },
          },
          round: true,
        },
        color: "#2b2b2e",
      },
      {
        id: "lower-tube",
        shape: {
          type: "strut",
          radius: lower / 2,
          from: { part: null, offset: { y: hub } },
          to: { part: null, offset: { y: sleeve } },
        },
        color: "#2b2b2e",
      },
      {
        id: "upper-tube",
        shape: {
          type: "strut",
          radius: upper / 2,
          from: { part: null, offset: { y: sunk } },
          to: { part: null, offset: { y: minHeight } },
        },
        color: "#55595f",
      },
      {
        id: "boom",
        shape: {
          type: "strut",
          radius: upper / 2,
          from: { part: "upper-tube", align: { y: "max" } },
          to: {
            part: "upper-tube",
            align: { y: "max" },
            offset: { z: boom },
          },
        },
        color: "#55595f",
      },
      {
        id: "clip",
        shape: { type: "box", width: 0.03, height: clip, depth: 0.03 },
        color: "#2b2b2e",
      },
    ],
    // The first leg runs straight back from the boom, which points along +Z.
    repeats: [
      {
        parts: ["leg"],
        at: { part: null, turn: { y: 180 } },
        course: { type: "circle" },
        count: 3,
        first: 1,
      },
    ],
    connections: [
      {
        parent: {
          part: "upper-tube",
          align: { y: "max" },
          offset: { z: boom },
        },
        child: { part: "clip", align: { y: "min" } },
      },
    ],
    joints: [
      {
        id: "height",
        kind: "slider",
        at: {
          part: "upper-tube",
          align: { y: "max" },
          facing: { out: { x: 0, y: 0, z: 1 }, along: "y" },
        },
        travel: sum(
          { factor: 1, powers: { maxHeight: 1 } },
          { factor: -1, powers: { minHeight: 1 } },
        ),
        carries: ["upper-tube", "boom", "clip"],
        rides: null,
      },
    ],
    sites: [
      {
        id: "clip",
        kind: "socket",
        at: { part: "clip", align: { y: "min" } },
      },
    ],
    physics: { mass, material: "composite", acoustic: "metal" },
  };
}
