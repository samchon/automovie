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
import { rodPart } from "../device-parts/rodPart";
import { roundPart } from "../device-parts/roundPart";
import { MICROPHONE_BUILDS } from "../microphone/MICROPHONE_BUILDS";
import { MICROPHONE_COLORS } from "../microphone/MICROPHONE_COLORS";

/**
 * A stand at its lowest: the lower tube on its foot, the upper tube sliding in it
 * and the clip that holds the microphone. The foot is three legs, one straight
 * ahead and two behind it, or a round weighted base. The clip stands on the upper
 * tube, or on the end of a boom along `+Z` that tilts in the clamp there.
 *
 * A clutch at the lower tube's top holds the height and a knob at the clamp the
 * tilt, until each is turned.
 */
export function declareMicrophoneStand(
  params: Extract<
    AutoMovieArchetypeMicrophone.IParams,
    { kind: AutoMovieArchetypeMicrophone.StandKind }
  >,
  draw: IAutoMovieModelDraw<Dimension>,
  { top, foot: standing }: Readonly<AutoMovieArchetypeMicrophone.IStandForm>,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeMicrophone.Affordance,
  Dimension
> {
  const boomed: boolean = top === "boom";
  const legged: boolean = standing === "legs";
  const build = { ...MICROPHONE_BUILDS.stand, ...params.build };
  const { clutch, knob } = build;
  const colors = { ...MICROPHONE_COLORS, ...params.colors };
  const minHeight: Bind = quantity("minHeight");
  const boom: Bind = boomed ? quantity("boom") : 0;
  const hub: Bind = quantity(legged ? "hub" : "baseHeight");
  const lower: Bind = quantity("lower");
  const upper: Bind = quantity("upper");
  const collar: Bind = scaled(clutch.long, lower);
  const knobEnd: Bind = scaled(knob.reach, upper);
  const overlap: Bind = quantity("overlap");
  const clipWidth: Bind = quantity("clipWidth");
  const foot: Bind = scaled(0.5, quantity("leg"));
  const slender: Bind = scaled(0.5, upper);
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
          terms: legged
            ? { minHeight: 1, overlap: -1, hub: -1 }
            : { minHeight: 1, overlap: -1, baseHeight: -1 },
          minimum: 0,
          reason: "The lower tube rises above the stand's foot.",
        },
      ],
    },
    parts: [
      ...(legged
        ? [
            {
              id: "leg",
              shape: {
                type: "strut" as const,
                radius: foot,
                from: { part: null, offset: { y: hub } },
                to: {
                  part: null,
                  offset: { y: foot },
                  reach: { z: scaled(0.5, quantity<Dimension>("spread")) },
                },
                round: true,
              },
              color: colors.stand,
            },
          ]
        : [
            roundPart<Dimension>(
              "base",
              scaled(0.5, quantity("baseDiameter")),
              hub,
              colors.stand,
            ),
          ]),
      {
        id: "lower-tube",
        shape: {
          type: "strut",
          radius: scaled(0.5, lower),
          from: { part: null, offset: { y: hub } },
          to: { part: null, offset: { y: sleeve } },
        },
        color: colors.stand,
      },
      roundPart<Dimension>(
        "heightClutch",
        scaled(0.5 * clutch.thick, lower),
        collar,
        colors.locks,
        scaled(0.5, lower),
      ),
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
        color: colors.tubes,
      },
      ...(boomed
        ? [
            {
              id: "boom",
              shape: {
                type: "strut" as const,
                radius: scaled(build.boom, slender),
                from: clamp,
                to: { ...clamp, offset: { z: boom } },
              },
              color: colors.tubes,
            },
            rodPart<Dimension>(
              "tiltKnob",
              scaled(0.5 * knob.thick, upper),
              { y: minHeight },
              { x: knobEnd, y: minHeight },
              colors.locks,
              false,
            ),
          ]
        : []),
      {
        id: "clip",
        shape: {
          type: "box",
          width: clipWidth,
          height: quantity("clip"),
          depth: scaled(build.clip, clipWidth),
        },
        color: colors.stand,
      },
    ],
    // The first leg stands under the boom, so what the boom carries stays over
    // the feet. A tripod with a leg straight behind tips over its front pair.
    repeats: legged
      ? [{ parts: ["leg"], course: { type: "circle" }, count: 3, first: 1 }]
      : [],
    connections: [
      placeAt("clip", { y: minHeight, z: boom }, { y: "min" }),
      placeAt<Dimension>("heightClutch", { y: difference(sleeve, collar) }),
      ...(legged ? [] : [placeAt<Dimension>("base", {})]),
    ],
    fits: [
      ...(legged
        ? [
            {
              parts: ["leg", "lower-tube"],
              depth: { operator: "max" as const, left: foot, right: scaled(0.5, lower) },
            },
          ]
        : []),
      { parts: ["lower-tube", "upper-tube"], depth: slender },
      ...(boomed
        ? [
            {
              parts: ["upper-tube", "boom", "tiltKnob"],
              depth: {
                operator: "max" as const,
                left: slender,
                right: scaled(0.5 * knob.thick, upper),
              },
            },
            { parts: ["boom", "clip"], depth: scaled(build.boom, slender) },
          ]
        : []),
    ],
    joints: [
      {
        id: "height",
        kind: "slider",
        at: {
          ...clamp,
          facing: { out: { x: 0, y: 0, z: 1 }, along: "y" },
        },
        travel,
        carries: boomed ? ["upper-tube"] : ["upper-tube", "clip"],
        rides: null,
      },
      {
        id: "heightClutch",
        kind: "hinge",
        at: {
          part: "heightClutch",
          align: { y: "max" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: clutch.turn,
        carries: ["heightClutch"],
        rides: null,
      },
      ...(boomed
        ? [
            {
              // The boom rises about the clamp, and sinks as far the other way.
              id: "tilt" as const,
              kind: "hinge" as const,
              at: {
                ...clamp,
                axes: "model" as const,
                facing: {
                  out: { x: -1, y: 0, z: 0 },
                  along: { x: 0, y: 1, z: 0 },
                },
              },
              travel: quantity<Dimension>("tilt"),
              reverse: quantity<Dimension>("tilt"),
              carries: ["boom", "clip"],
              rides: "height" as const,
            },
            {
              id: "tiltKnob" as const,
              kind: "hinge" as const,
              label: "knob",
              at: {
                part: "tiltKnob",
                align: { y: "max" as const },
                axes: "model" as const,
                facing: {
                  out: { x: 1, y: 0, z: 0 },
                  along: { x: 0, y: 1, z: 0 },
                },
              },
              travel: knob.turn,
              carries: ["tiltKnob"],
              rides: "height" as const,
            },
          ]
        : []),
    ],
    rig: {
      couplings: [
        {
          type: "latch",
          id: "heightLock",
          locked: { of: "height" },
          by: { of: "heightClutch" },
          free: { least: clutch.turn, most: clutch.turn },
        },
        ...(boomed
          ? [
              {
                type: "latch" as const,
                id: "tiltLock",
                locked: { of: "tilt" },
                by: { of: "tiltKnob" },
                free: { least: knob.turn, most: knob.turn },
              },
            ]
          : []),
      ],
    },
    sites: touching([
      {
        id: "mount",
        at: { part: "clip", align: { y: "min" } },
      },
      {
        id: "shaftGrip",
        symmetry: "round",
        at: {
          part: "lower-tube",
          align: { y: "center" },
          facing: { out: { x: 0, y: 0, z: -1 }, along: "y" },
        },
        aperture: lower,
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
