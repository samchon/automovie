import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeMicrophone } from "../../models/music/AutoMovieArchetypeMicrophone";

/**
 * A boom stand at its lowest: three legs, one straight back from the boom, the
 * lower tube on their hub, and the upper tube sliding in it with the boom along
 * `+Z` and the clip on the boom's end.
 */
export function declareMicrophoneStand(
  params: AutoMovieArchetypeMicrophone.IParams & AutoMovieArchetypeMicrophone.IStand,
  draw: IAutoMovieModelDraw<AutoMovieArchetypeMicrophone.Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeMicrophone.Affordance,
  AutoMovieArchetypeMicrophone.Dimension
> {
  const mass = { dimension: "mass" } as const;
  const minHeight = { dimension: "minHeight" } as const;
  const boom = { dimension: "boom" } as const;
  const { lower, upper, leg, hub, overlap, clip, clipWidth } = params;
  const travel = { operator: "-", left: { dimension: "maxHeight" }, right: minHeight } as const;
  const sleeve = { operator: "-", left: minHeight, right: overlap } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "microphone",
    name: "microphone stand",
    draw: {
      ...draw,
      constraints: [{
        terms: { minHeight: 2, maxHeight: -1 },
        minimum: 2 * overlap,
        reason: "The retracted tube must clear the floor and retain overlap at full extension.",
      }],
    },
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
            reach: { z: { operator: "/", left: { dimension: "spread" }, right: 2 } },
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
          // Retain the specified overlap at full extension.
          from: {
            part: "lower-tube",
            align: { y: "max" },
            offset: { y: { operator: "-", left: -overlap, right: travel } },
          },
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
        shape: { type: "box", width: clipWidth, height: clip, depth: clipWidth },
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
        travel,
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
