import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeCameraStand } from "../../models/props/equipment/AutoMovieArchetypeCameraStand";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { PRESSED } from "../contact-surfaces/PRESSED";
import { touching } from "../contact-surfaces/touching";
import { authoredKindDraw } from "../device-parts/authoredKindDraw";
import { placeAt } from "../device-parts/placeAt";
import { rodPart } from "../device-parts/rodPart";
import { roundPart } from "../device-parts/roundPart";
import { sprungClamp } from "../device-parts/sprungClamp";
import { CAMERA_STAND_BUILD } from "./CAMERA_STAND_BUILD";
import { CAMERA_STAND_COLORS } from "./CAMERA_STAND_COLORS";
import { CAMERA_STAND_UNITS } from "./CAMERA_STAND_UNITS";

type Dimension = AutoMovieArchetypeCameraStand.Dimension;

const COMMON = [
  "spread",
  "hubHeight",
  "legDiameter",
  "columnDiameter",
  "columnHeight",
  "columnTravel",
  "overlap",
  "plateWidth",
  "plateDepth",
  "plateThickness",
  "clampHeight",
  "clampTravel",
  "switchDiameter",
  "switchTravel",
  "panTravel",
  "tiltDown",
  "tiltUp",
  "mass",
] as const;

/** The name of each kind and its sizes; a stand with a ring's sizes has the ring. */
const KINDS: Readonly<
  Record<
    AutoMovieArchetypeCameraStand.Kind,
    Readonly<{ name: string; sizes: readonly Dimension[] }>
  >
> = {
  tripod: { name: "camera tripod", sizes: COMMON },
  ringLightStand: {
    name: "ring light stand",
    sizes: [...COMMON, "ringDiameter", "ringThickness"],
  },
};

/**
 * A telescoping tripod with a sprung clamp for a phone or small camera on a pan
 * and tilt head, facing `+Z`. The ring light stands on the same head, the clamp
 * on a post in its middle.
 */
export function createCameraStandArchetype(
  params: AutoMovieArchetypeCameraStand.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeCameraStand.Affordance,
  Dimension
> {
  const hubHeight = quantity<Dimension>("hubHeight");
  const legDiameter = quantity<Dimension>("legDiameter");
  const columnDiameter = quantity<Dimension>("columnDiameter");
  const columnHeight = quantity<Dimension>("columnHeight");
  const overlap = quantity<Dimension>("overlap");
  const plateThickness = quantity<Dimension>("plateThickness");
  const clampHeight = quantity<Dimension>("clampHeight");
  const clampTravel = quantity<Dimension>("clampTravel");
  const switchDiameter = quantity<Dimension>("switchDiameter");
  const ringDiameter = quantity<Dimension>("ringDiameter");
  const ringThickness = quantity<Dimension>("ringThickness");
  const { name, sizes } = KINDS[params.kind];
  const ringed: boolean = sizes.includes("ringDiameter");

  const build = { ...CAMERA_STAND_BUILD, ...params.build };
  const colors = { ...CAMERA_STAND_COLORS, ...params.colors };
  const { leg } = build;
  const sleeveRadius = scaled(build.sleeve / 2, columnDiameter);
  const bore = scaled(build.bore / 2, columnDiameter);
  const pivot = scaled(leg.pivot, columnDiameter);
  const rodRadius = scaled(leg.rod / 2, legDiameter);
  /** A share of the way down a leg, from its pivot to the middle of its foot. */
  const down = (share: number) => ({
    part: null,
    offset: {
      y: sum(scaled(1 - share, hubHeight), scaled(share, rodRadius)),
      z: sum(
        scaled(1 - share, pivot),
        scaled(share / 2, quantity<Dimension>("spread")),
      ),
    },
  });
  const collarY = difference(columnHeight, overlap);
  const headTop = { part: "head", align: { y: "max" } } as const;
  const clamp = sprungClamp<Dimension>(
    {
      width: quantity<Dimension>("plateWidth"),
      depth: quantity<Dimension>("plateDepth"),
      thickness: plateThickness,
      opening: clampHeight,
      travel: clampTravel,
      backWidth: scaled(build.clamp.back, quantity<Dimension>("plateWidth")),
      bevel: scaled(build.clamp.bevel, plateThickness),
    },
    // Half the phone stands under the ring's middle.
    ringed
      ? { part: "ring", offset: { z: scaled(0.5, clampHeight) }, turn: { x: -90 } }
      : headTop,
    colors.clamp,
    ringed ? "max" : "min",
  );
  const upright = {
    out: { x: 0, y: 0, z: 1 },
    along: { x: 0, y: 1, z: 0 },
  } as const;
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "cameraStand",
    name,
    draw: authoredKindDraw<Dimension, AutoMovieArchetypeCameraStand.Kind>(
      "cameraStand",
      CAMERA_STAND_UNITS,
      {
        tripod: KINDS.tripod.sizes,
        ringLightStand: KINDS.ringLightStand.sizes,
      },
      params.kind,
      params,
      seed,
      [
        {
          terms: {
            columnHeight: 1,
            overlap: -2,
            switchDiameter: -(build.knobBelow + 0.5),
            hubHeight: -1,
            legDiameter: -0.5,
          },
          minimum: 0,
          reason: "The sleeve has room above the hub for its grip and switch.",
        },
        {
          terms: { overlap: 1, columnTravel: -1 },
          minimum: 0,
          reason: "The raised column stays in its sleeve.",
        },
        {
          terms: { switchDiameter: build.knob, switchTravel: -1 },
          minimum: 0,
          reason: "The pressed switch stays proud of the sleeve.",
        },
        {
          terms: { spread: 0.5, columnDiameter: -leg.pivot },
          minimum: 0,
          reason: "The feet stand further out than the legs' pivots.",
        },
      ],
    ),
    // The clamp stands inside the ring, shut and drawn open.
    relations: ringed
      ? [
          {
            type: "apart",
            things: ["lowerJaw", "upperJaw", "clampBack"],
            from: ["ring"],
          },
        ]
      : [],
    fits: [
      { parts: ["hub", "leg", "sleeve"], depth: scaled(0.5, legDiameter) },
      { parts: ["leg", "legRod"], depth: rodRadius },
      { parts: ["column", "head"], depth: scaled(0.5, columnDiameter) },
      ...(ringed
        ? [
            {
              parts: ["ring", "clampPost"],
              depth: {
                operator: "min" as const,
                left: scaled(build.post / 2, columnDiameter),
                right: scaled(0.5, ringThickness),
              },
            },
          ]
        : []),
    ],
    stands: true,
    parts: [
      {
        id: "leg",
        shape: {
          type: "strut",
          radius: scaled(0.5, legDiameter),
          from: down(0),
          to: down(leg.upper),
          round: true,
        },
        color: colors.leg,
      },
      {
        id: "legRod",
        shape: {
          type: "strut",
          radius: rodRadius,
          from: down(leg.lower),
          to: down(1),
          round: true,
        },
        color: colors.tube,
      },
      roundPart(
        "hub",
        sum(pivot, scaled(0.5, legDiameter)),
        legDiameter,
        colors.hub,
      ),
      roundPart(
        "sleeve",
        sleeveRadius,
        difference(collarY, hubHeight),
        colors.hub,
        bore,
      ),
      rodPart(
        "column",
        scaled(0.5, columnDiameter),
        { y: difference(collarY, overlap) },
        { y: columnHeight },
        colors.tube,
        false,
      ),
      {
        id: "head",
        shape: { type: "sphere", radius: scaled(0.5, columnDiameter) },
        color: colors.leg,
      },
      ...clamp.parts,
      roundPart(
        "powerKnob",
        scaled(0.5, switchDiameter),
        scaled(build.knob, switchDiameter),
        colors.knob,
      ),
      ...(ringed
        ? [
            {
              id: "ring",
              shape: {
                type: "torus" as const,
                radius: scaled(0.5, ringDiameter),
                tube: scaled(0.5, ringThickness),
              },
              color: colors.ring,
            },
            {
              id: "clampPost",
              shape: {
                type: "strut" as const,
                radius: scaled(build.post / 2, columnDiameter),
                from: headTop,
                to: { part: "lowerJaw", align: { y: "min" as const } },
                round: false,
              },
              color: colors.leg,
            },
          ]
        : []),
    ],
    repeats: [
      {
        parts: ["leg", "legRod"],
        at: { part: null, turn: { y: 180 } },
        course: { type: "circle" },
        count: 3,
        joints: [
          {
            id: "legFold",
            kind: "hinge",
            at: {
              part: null,
              offset: { y: hubHeight, z: pivot },
              facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
            },
            travel: leg.fold,
            carries: ["leg"],
            rides: null,
          },
          {
            id: "legSection",
            kind: "slider",
            at: {
              part: "legRod",
              facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: -1, z: 0 } },
            },
            travel: scaled(leg.draw, hubHeight),
            carries: ["legRod"],
            rides: "legFold",
          },
        ],
      },
    ],
    connections: [
      placeAt("sleeve", { y: hubHeight }),
      placeAt("hub", { y: difference(hubHeight, scaled(0.5, legDiameter)) }),
      placeAt("head", { y: columnHeight }),
      // The ring lies about its own Y and stands on its edge.
      ...(ringed
        ? [
            {
              parent: { ...headTop, turn: { x: 90 } },
              child: { part: "ring", align: { z: "max" as const } },
            },
          ]
        : []),
      ...clamp.connections,
      placeAt(
        "powerKnob",
        {
          y: difference(
            difference(collarY, overlap),
            scaled(build.knobBelow, switchDiameter),
          ),
          z: sleeveRadius,
        },
        undefined,
        { x: 90 },
      ),
    ],
    joints: [
      {
        id: "height",
        kind: "slider",
        at: { part: "column", axes: "model", facing: upright },
        travel: quantity<Dimension>("columnTravel"),
        carries: ["column"],
        rides: null,
      },
      {
        id: "pan",
        kind: "hinge",
        at: {
          part: "head",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        travel: quantity<Dimension>("panTravel"),
        reverse: quantity<Dimension>("panTravel"),
        carries: ["head"],
        rides: "height",
      },
      {
        id: "tilt",
        kind: "hinge",
        at: {
          part: "head",
          axes: "model",
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: quantity<Dimension>("tiltDown"),
        reverse: quantity<Dimension>("tiltUp"),
        carries: [
          "lowerJaw",
          "clampBack",
          ...(ringed ? ["ring", "clampPost"] : []),
        ],
        rides: "pan",
      },
      {
        id: "clampOpening",
        kind: "slider",
        at: {
          part: "upperJaw",
          align: { y: "max" },
          axes: "model",
          facing: upright,
        },
        travel: clampTravel,
        carries: ["upperJaw"],
        rides: "tilt",
      },
      {
        id: "powerSwitch",
        kind: "slider",
        axis: PRESSED,
        label: "button",
        at: {
          part: "powerKnob",
          align: { y: "max" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        travel: quantity<Dimension>("switchTravel"),
        carries: ["powerKnob"],
        rides: null,
      },
    ],
    sites: touching([
      {
        id: "mount",
        at: {
          part: "lowerJaw",
          align: { y: "max" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        rides: "tilt",
      },
      {
        id: "lensTarget",
        at: {
          part: "lowerJaw",
          align: { y: "max" },
          offset: { y: scaled(0.5, clampHeight) },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        rides: "tilt",
      },
      {
        id: "heightCollar",
        symmetry: "round",
        at: {
          part: "sleeve",
          align: { y: "max" },
          offset: { y: scaled(-0.5, overlap) },
          facing: upright,
        },
        aperture: scaled(2, sleeveRadius),
        length: overlap,
      },
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "metal",
    },
  };
}
