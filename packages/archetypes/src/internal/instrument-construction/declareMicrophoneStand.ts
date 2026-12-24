import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeMicrophone } from "../../models/music/AutoMovieArchetypeMicrophone";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { placeAt } from "../device-parts/placeAt";

/**
 * A boom stand at its lowest: three legs, one straight under the boom and the
 * other two behind it, the lower tube on their hub, and the upper tube sliding
 * in it with the boom along `+Z` and the clip on the boom's end. The boom tilts
 * in the clamp on the upper tube.
 */
export function declareMicrophoneStand(
  params: AutoMovieArchetypeMicrophone.IParams,
  draw: IAutoMovieModelDraw<Dimension>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeMicrophone.Affordance,
  Dimension
> {
  const minHeight: Bind = quantity("minHeight");
  const boom: Bind = quantity("boom");
  const hub: Bind = quantity("hub");
  const overlap: Bind = quantity("overlap");
  const clipWidth: Bind = quantity("clipWidth");
  const foot: Bind = scaled(0.5, quantity("leg"));
  const slender: Bind = scaled(0.5, quantity("upper"));
  const travel: Bind = difference(quantity("maxHeight"), minHeight);
  const sleeve: Bind = difference(minHeight, overlap);
  const clamp = { part: "upper-tube", align: { y: "max" } } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "microphone",
    name: "microphone stand",
    draw: {
      ...draw,
      constraints: [
        {
          terms: { maxHeight: 1, minHeight: -1 },
          minimum: 0,
          reason: "The stand is no lower at its highest than at its lowest.",
        },
        {
          terms: { minHeight: 2, maxHeight: -1, overlap: -2 },
          minimum: 0,
          reason:
            "The retracted tube must clear the floor and retain overlap at full extension.",
        },
        {
          terms: { minHeight: 1, overlap: -1, hub: -1 },
          minimum: 0,
          reason: "The lower tube rises above the legs' hub.",
        },
      ],
    },
    parts: [
      {
        id: "leg",
        shape: {
          type: "strut",
          radius: foot,
          from: { part: null, offset: { y: hub } },
          to: {
            part: null,
            offset: { y: foot },
            reach: { z: scaled(0.5, quantity("spread")) },
          },
          round: true,
        },
        color: BLACK,
      },
      {
        id: "lower-tube",
        shape: {
          type: "strut",
          radius: scaled(0.5, quantity("lower")),
          from: { part: null, offset: { y: hub } },
          to: { part: null, offset: { y: sleeve } },
        },
        color: BLACK,
      },
      {
        id: "upper-tube",
        shape: {
          type: "strut",
          radius: slender,
          // Retain the specified overlap at full extension.
          from: {
            part: null,
            offset: { y: difference(sleeve, sum(overlap, travel)) },
          },
          to: { part: null, offset: { y: minHeight } },
        },
        color: STEEL,
      },
      {
        id: "boom",
        shape: {
          type: "strut",
          radius: slender,
          from: clamp,
          to: { ...clamp, offset: { z: boom } },
        },
        color: STEEL,
      },
      {
        id: "clip",
        shape: {
          type: "box",
          width: clipWidth,
          height: quantity("clip"),
          depth: clipWidth,
        },
        color: BLACK,
      },
    ],
    // The first leg stands under the boom, so what the boom carries stays over
    // the feet. A tripod with a leg straight behind tips over its front pair.
    repeats: [
      { parts: ["leg"], course: { type: "circle" }, count: 3, first: 1 },
    ],
    connections: [placeAt("clip", { y: minHeight, z: boom }, { y: "min" })],
    joints: [
      {
        id: "height",
        kind: "slider",
        at: {
          ...clamp,
          facing: { out: { x: 0, y: 0, z: 1 }, along: "y" },
        },
        travel,
        carries: ["upper-tube"],
        rides: null,
      },
      {
        // The boom rises about the clamp, and sinks as far the other way.
        id: "tilt",
        kind: "hinge",
        at: {
          ...clamp,
          axes: "model",
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: quantity("tilt"),
        reverse: quantity("tilt"),
        carries: ["boom", "clip"],
        rides: "height",
      },
    ],
    sites: touching([
      {
        id: "mount",
        kind: "socket",
        at: { part: "clip", align: { y: "min" } },
      },
      {
        id: "shaftGrip",
        kind: "handle",
        symmetry: "round",
        at: {
          part: "lower-tube",
          align: { y: "center" },
          facing: { out: { x: 0, y: 0, z: -1 }, along: "y" },
        },
        grip: "power",
        aperture: quantity("lower"),
        length: difference(sleeve, hub),
      },
    ]),
    physics: {
      mass: quantity("mass"),
      material: "composite",
      acoustic: "metal",
    },
  };
}
type Dimension = AutoMovieArchetypeMicrophone.Dimension;

type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;

const BLACK: string = "#2b2b2e";

const STEEL: string = "#55595f";
