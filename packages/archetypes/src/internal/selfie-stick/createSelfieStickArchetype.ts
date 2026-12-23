import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelJoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeSelfieStick } from "../../models/props/equipment/AutoMovieArchetypeSelfieStick";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { authoredDraw } from "../device-parts/authoredDraw";
import { placeAt } from "../device-parts/placeAt";
import { roundPart } from "../device-parts/roundPart";
import { sprungClamp } from "../device-parts/sprungClamp";
import { SELFIE_UNITS } from "./SELFIE_UNITS";

type Dimension = AutoMovieArchetypeSelfieStick.Dimension;
type Affordance = AutoMovieArchetypeSelfieStick.Affordance;

/** Tubes that slide out of the first one, which stands fast in the grip. */
const MOVING = 6;

const UPRIGHT = {
  out: { x: 0, y: 0, z: 1 },
  along: { x: 0, y: 1, z: 0 },
} as const;

/**
 * A telescoping selfie stick standing along `+Y` from its grip's end. Each tube
 * slides in the one before it, all by equal shares of the whole draw.
 *
 * Every size written here as a number or a share is authored.
 */
export function createSelfieStickArchetype(
  params: AutoMovieArchetypeSelfieStick.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const gripLength = quantity<Dimension>("gripLength");
  const gripDiameter = quantity<Dimension>("gripDiameter");
  const shaftDiameter = quantity<Dimension>("shaftDiameter");
  const sectionLength = quantity<Dimension>("sectionLength");
  const jawThickness = quantity<Dimension>("jawThickness");
  const buttonDiameter = quantity<Dimension>("buttonDiameter");
  const strapRadius = quantity<Dimension>("strapRadius");
  const pitchTravel = quantity<Dimension>("pitchTravel");

  const floor = scaled(0.05, gripLength);
  const headRadius = scaled(0.45, shaftDiameter);
  const headY = sum(
    sum(sum(floor, sectionLength), quantity<Dimension>("neckLength")),
    headRadius,
  );
  const clamp = sprungClamp<Dimension>(
    {
      width: quantity<Dimension>("clampWidth"),
      depth: quantity<Dimension>("clampDepth"),
      thickness: jawThickness,
      opening: quantity<Dimension>("clampHeight"),
      travel: quantity<Dimension>("clampTravel"),
    },
    sum(sum(headY, headRadius), jawThickness),
    "#2b2b2e",
  );
  /** Outer radius of each tube, the wall and play of a tenth inside it. */
  const radius = (index: number) =>
    scaled<Dimension>(0.5 * (1 - 0.1 * index), shaftDiameter);
  const middle = Array.from({ length: MOVING - 1 }, (_, i) => i + 1);
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "selfieStick",
    name: "selfie stick",
    draw: authoredDraw<Dimension>("selfieStick", SELFIE_UNITS, params, seed, [
      {
        terms: { sectionLength: 1, overlap: -1, extension: -1 / MOVING },
        minimum: 0,
        reason: "Each drawn tube keeps its overlap in the one before it.",
      },
      {
        terms: { gripDiameter: 1, shaftDiameter: -1.1 },
        minimum: 0,
        reason: "The tubes slide inside the grip.",
      },
      {
        terms: { sectionLength: 1, gripLength: -1 },
        minimum: 0,
        reason: "The tubes stand out of the grip.",
      },
      {
        terms: { neckLength: 1, shaftDiameter: 0.45, clampDepth: -0.5 },
        minimum: 0,
        reason: "The turned clamp clears the nested tubes.",
      },
      {
        terms: { buttonDiameter: 0.3, buttonTravel: -1 },
        minimum: 0,
        reason: "The pressed button stays proud of the grip.",
      },
    ]),
    parts: [
      roundPart(
        "gripBody",
        scaled(0.5, gripDiameter),
        gripLength,
        "#1c1c1f",
        scaled(0.52, shaftDiameter),
      ),
      roundPart("gripEnd", scaled(0.52, shaftDiameter), floor, "#1c1c1f"),
      ...[0, ...middle].map((index) =>
        roundPart<Dimension>(
          `section${index}`,
          radius(index),
          sectionLength,
          "#b9bcc2",
          radius(index + 0.8),
        ),
      ),
      roundPart(
        "shaft",
        radius(MOVING),
        sum(sectionLength, quantity<Dimension>("neckLength")),
        "#b9bcc2",
      ),
      { id: "head", shape: { type: "sphere", radius: headRadius }, color: "#2b2b2e" },
      ...clamp.parts,
      roundPart(
        "shutterCap",
        scaled(0.5, buttonDiameter),
        scaled(0.3, buttonDiameter),
        "#c9ccd0",
      ),
      {
        id: "wristStrap",
        shape: {
          type: "torus",
          radius: strapRadius,
          tube: scaled(0.1, strapRadius),
          segments: 24,
        },
        color: "#2b2b2e",
      },
    ],
    connections: [
      placeAt("gripBody", {}),
      placeAt("gripEnd", {}),
      ...[0, ...middle].map((index) =>
        placeAt<Dimension>(`section${index}`, { y: floor }),
      ),
      placeAt("shaft", { y: floor }),
      placeAt("head", { y: headY }),
      ...clamp.connections,
      placeAt(
        "shutterCap",
        { y: scaled(0.8, gripLength), z: scaled(0.5, gripDiameter) },
        undefined,
        { x: 90 },
      ),
      placeAt("wristStrap", { y: scaled(-1, strapRadius) }, undefined, {
        x: 90,
      }),
    ],
    joints: [
      {
        id: "extension",
        kind: "slider",
        at: { part: "shaft", axes: "model", facing: UPRIGHT },
        travel: quantity<Dimension>("extension"),
        carries: ["shaft"],
        rides: null,
      },
      ...middle.map(
        (
          index,
        ): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelJoint<Affordance>,
          Dimension
        > => ({
          id: `tube${index}`,
          kind: "slider",
          at: { part: `section${index}`, axes: "model", facing: UPRIGHT },
          follows: { type: "ratio", id: "extension", ratio: index / MOVING },
          carries: [`section${index}`],
          rides: null,
        }),
      ),
      {
        id: "clampPitch",
        kind: "hinge",
        at: {
          part: "head",
          axes: "model",
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: pitchTravel,
        reverse: pitchTravel,
        carries: ["head", "lowerJaw", "clampBack"],
        rides: "extension",
      },
      {
        id: "clampOpening",
        kind: "slider",
        at: {
          part: "upperJaw",
          align: { y: "max" },
          axes: "model",
          facing: UPRIGHT,
        },
        travel: quantity<Dimension>("clampTravel"),
        carries: ["upperJaw"],
        rides: "clampPitch",
      },
      {
        id: "shutterButton",
        kind: "button",
        at: {
          part: "shutterCap",
          align: { y: "max" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        travel: quantity<Dimension>("buttonTravel"),
        carries: ["shutterCap"],
        rides: null,
      },
    ],
    sites: [
      {
        id: "shutterButtonPad",
        kind: "surface",
        at: { part: "shutterCap", align: { y: "max" }, axes: "model", facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } } },
        width: buttonDiameter,
        depth: buttonDiameter,
      },
      {
        id: "grip",
        kind: "handle",
        symmetry: "round",
        at: { part: "gripBody", align: { y: "center" }, facing: UPRIGHT },
        grip: "power",
        aperture: gripDiameter,
        length: gripLength,
      },
      {
        id: "phoneMount",
        kind: "socket",
        at: {
          part: "lowerJaw",
          align: { y: "max" },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        rides: "clampPitch",
      },
      {
        // The hanging stick bears on the wrist at the far end of its loop.
        id: "wristStrap",
        kind: "hook",
        at: {
          part: null,
          offset: { y: difference(scaled(0.1, strapRadius), scaled(2, strapRadius)) },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
    ],
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "metal",
    },
  };
}
