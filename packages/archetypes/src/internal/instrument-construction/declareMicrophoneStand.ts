import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
} from "@automovie/interface";

import type { AutoMovieArchetypeMicrophone } from "../../music/AutoMovieArchetypeMicrophone";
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
  const { minHeight, maxHeight, boom, spread, mass } =
    dimensions.values as Readonly<
      Record<AutoMovieArchetypeMicrophone.Dimension, number>
    >;
  const { lower, upper, leg, hub, overlap, clip } = MICROPHONE_ESTIMATES;
  const sleeve: number = minHeight - overlap;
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
          to: { part: null, offset: { y: leg / 2 }, reach: { z: spread / 2 } },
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
          from: { part: null, offset: { y: sleeve - overlap } },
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
        travel: maxHeight - minHeight,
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
