import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelJoint,
} from "@automovie/interface";

import type { AutoMovieArchetypeSelfieStick } from "../../models/props/equipment/AutoMovieArchetypeSelfieStick";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { PRESSED } from "../contact-surfaces/PRESSED";
import { touching } from "../contact-surfaces/touching";
import { authoredDraw } from "../device-parts/authoredDraw";
import { placeAt } from "../device-parts/placeAt";
import { roundPart } from "../device-parts/roundPart";
import { sprungClamp } from "../device-parts/sprungClamp";
import { geared } from "../rig-ties/geared";
import { sheetOf } from "../yielding-parts/sheetOf";
import { SELFIE_COLORS } from "./SELFIE_COLORS";
import { SELFIE_LAWS } from "./SELFIE_LAWS";
import { SELFIE_UNITS } from "./SELFIE_UNITS";

type Dimension = AutoMovieArchetypeSelfieStick.Dimension;
type Affordance = AutoMovieArchetypeSelfieStick.Affordance;

const UPRIGHT = {
  out: { x: 0, y: 0, z: 1 },
  along: { x: 0, y: 1, z: 0 },
} as const;

/**
 * A telescoping selfie stick standing along `+Y` from its grip's end. The first
 * tube stands fast in the grip, and each other one slides in the one before it,
 * all by equal shares of the whole draw.
 *
 * The upper jaw stays where it is drawn to, as it stands on a phone.
 */
export function createSelfieStickArchetype(
  { location, id, tubes = 7, sheet, colors, ...stated }: AutoMovieArchetypeSelfieStick.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const painted = { ...SELFIE_COLORS, ...colors };
  const gripLength = quantity<Dimension>("gripLength");
  const gripDiameter = quantity<Dimension>("gripDiameter");
  const sectionLength = quantity<Dimension>("sectionLength");
  const neckLength = quantity<Dimension>("neckLength");
  const jawThickness = quantity<Dimension>("jawThickness");
  const buttonDiameter = quantity<Dimension>("buttonDiameter");
  const buttonSeat = quantity<Dimension>("buttonSeat");
  const strapRadius = quantity<Dimension>("strapRadius");
  const strapWidth = quantity<Dimension>("strapWidth");
  const pitchTravel = quantity<Dimension>("pitchTravel");
  const wall = quantity<Dimension>("tubeWall");
  const play = quantity<Dimension>("tubePlay");
  const floor = quantity<Dimension>("gripFloor");

  /** Tubes that slide; the last of them carries the head. */
  const moving = tubes - 1;
  const middle = Array.from({ length: moving - 1 }, (_, i) => i + 1);
  const shaftRadius = scaled<Dimension>(
    0.5,
    quantity<Dimension>("shaftDiameter"),
  );
  const bore = sum<Dimension>(shaftRadius, play);
  /** Outer radius of a tube: a wall and a play less than the one round it. */
  const radius = (index: number) =>
    difference<Dimension>(
      shaftRadius,
      scaled<Dimension>(index, sum<Dimension>(wall, play)),
    );
  const headRadius = scaled<Dimension>(
    0.5,
    quantity<Dimension>("headDiameter"),
  );
  const headY = sum<Dimension>(
    sum<Dimension>(sum<Dimension>(floor, sectionLength), neckLength),
    headRadius,
  );
  const clamp = sprungClamp<Dimension>(
    {
      width: quantity<Dimension>("clampWidth"),
      depth: quantity<Dimension>("clampDepth"),
      thickness: jawThickness,
      opening: quantity<Dimension>("clampHeight"),
      travel: quantity<Dimension>("clampTravel"),
      backWidth: quantity<Dimension>("backWidth"),
      bevel: quantity<Dimension>("bevel"),
    },
    {
      part: null,
      offset: {
        y: sum<Dimension>(
          difference<Dimension>(
            sum<Dimension>(headY, headRadius),
            quantity<Dimension>("headSeat"),
          ),
          jawThickness,
        ),
      },
    },
    painted.clamp,
  );
  const halfStrap = scaled<Dimension>(
    0.5,
    quantity<Dimension>("strapThickness"),
  );
  const outer = sum<Dimension>(strapRadius, halfStrap);
  const inner = difference<Dimension>(strapRadius, halfStrap);
  return {
    type: "model",
    location,
    id: id ?? "selfieStick",
    name: "selfie stick",
    draw: authoredDraw<Dimension>(
      "selfieStick",
      SELFIE_UNITS,
      stated,
      seed,
      [
        {
          terms: { sectionLength: 1, overlap: -1, extension: -1 / moving },
          minimum: 0,
          reason: "Each drawn tube keeps its overlap in the one before it.",
        },
        {
          terms: { gripDiameter: 1, shaftDiameter: -1, tubePlay: -2, tubeWall: -2 },
          minimum: 0,
          reason: "The tubes slide inside the grip.",
        },
        {
          terms: { shaftDiameter: 0.5, tubeWall: -moving, tubePlay: -moving },
          minimum: 0,
          open: "minimum",
          reason: "The innermost tube has a thickness.",
        },
        {
          terms: { sectionLength: 1, gripFloor: 1, gripLength: -1 },
          minimum: 0,
          reason: "The tubes stand out of the grip.",
        },
        {
          terms: { buttonHeight: 1, buttonTravel: -1 },
          minimum: 0,
          reason: "The pressed button stays proud of the grip.",
        },
        {
          terms: {
            gripDiameter: 0.5,
            shaftDiameter: -0.5,
            tubePlay: -1,
            buttonSeat: -1,
            buttonTravel: -1,
          },
          minimum: 0,
          reason: "The pressed button stays clear of the tubes.",
        },
        {
          terms: { jawThickness: 1, headSeat: -1 },
          minimum: 0,
          reason: "The head ends inside the lower jaw.",
        },
        {
          terms: { strapRadius: 1, strapThickness: -0.5 },
          minimum: 0,
          reason: "The strap leaves room for a wrist.",
        },
      ],
      undefined,
      SELFIE_LAWS,
    ),
    parts: [
      roundPart("gripBody", scaled<Dimension>(0.5, gripDiameter), gripLength, painted.grip, bore),
      roundPart("gripEnd", bore, floor, painted.grip),
      ...[0, ...middle].map((index) =>
        roundPart<Dimension>(
          `section${index}`,
          radius(index),
          sectionLength,
          painted.tube,
          difference<Dimension>(radius(index), wall),
        ),
      ),
      roundPart("shaft", radius(moving), sum<Dimension>(sectionLength, neckLength), painted.tube),
      { id: "head", shape: { type: "sphere", radius: headRadius }, color: painted.clamp },
      ...clamp.parts,
      roundPart(
        "shutterCap",
        scaled<Dimension>(0.5, buttonDiameter),
        sum<Dimension>(quantity<Dimension>("buttonHeight"), buttonSeat),
        painted.button,
      ),
      {
        id: "wristStrap",
        shape: {
          type: "loft",
          closed: true,
          outer: [
            { y: 0, radius: { x: outer, z: outer } },
            { y: strapWidth, radius: { x: outer, z: outer } },
          ],
          inner: [
            { y: 0, radius: { x: inner, z: inner } },
            { y: strapWidth, radius: { x: inner, z: inner } },
          ],
        },
        color: painted.strap,
        // The loop is fast at the grip's end alone.
        ...sheetOf(sheet, "x", ["strapSeam"]),
      },
    ],
    connections: [
      placeAt("gripBody", {}),
      placeAt("gripEnd", {}),
      ...[0, ...middle].map((index) => placeAt<Dimension>(`section${index}`, { y: floor })),
      placeAt("shaft", { y: floor }),
      placeAt("head", { y: headY }),
      ...clamp.connections,
      placeAt(
        "shutterCap",
        {
          y: quantity<Dimension>("buttonPlace"),
          z: difference<Dimension>(scaled<Dimension>(0.5, gripDiameter), buttonSeat),
        },
        undefined,
        { x: 90 },
      ),
      placeAt(
        "wristStrap",
        { y: scaled<Dimension>(-1, strapRadius), z: scaled<Dimension>(-0.5, strapWidth) },
        undefined,
        { x: 90 },
      ),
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
        ): IAutoMovieModelDeclaration.INode<IAutoMovieModelJoint<Affordance>, Dimension> => ({
          id: `tube${index}`,
          kind: "slider",
          at: { part: `section${index}`, axes: "model", facing: UPRIGHT },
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
        kind: "slider",
        axis: PRESSED,
        label: "button",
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
    rig: {
      couplings: middle.map((index) => geared<Dimension>(`tube${index}`, "extension", index / moving)),
    },
    sites: touching([
      {
        id: "shutterButtonPush",
        at: {
          part: "shutterCap",
          align: { y: "max" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: buttonDiameter,
        depth: buttonDiameter,
      },
      {
        id: "grip",
        symmetry: "round",
        at: { part: "gripBody", align: { y: "center" }, facing: UPRIGHT },
        aperture: gripDiameter,
        length: gripLength,
      },
      {
        id: "phoneMount",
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
        at: {
          part: null,
          offset: { y: scaled<Dimension>(-1, sum<Dimension>(strapRadius, inner)) },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
      {
        id: "strapSeam",
        at: {
          part: null,
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
      },
    ]),
    // The clamp tips over beside the tubes, not into them.
    relations: [
      {
        type: "apart",
        things: ["lowerJaw", "upperJaw", "clampBack"],
        from: ["section0", "gripBody"],
      },
    ],
    fits: [
      { parts: ["head", "lowerJaw"], depth: quantity<Dimension>("headSeat") },
      { parts: ["gripBody", "shutterCap"], depth: buttonSeat },
      { parts: ["wristStrap", "gripEnd", "gripBody"], depth: halfStrap },
    ],
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "metal",
    },
  };
}
