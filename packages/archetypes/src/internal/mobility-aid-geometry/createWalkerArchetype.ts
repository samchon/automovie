import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeWalker } from "../../models/props/equipment/AutoMovieArchetypeWalker";
import { FREE_AXLE } from "../authored-measures/FREE_AXLE";
import { difference } from "../authored-measures/difference";
import { larger } from "../authored-measures/larger";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { touching } from "../contact-surfaces/touching";
import { rodPart } from "../device-parts/rodPart";
import { releaseChannel } from "../rig-ties/releaseChannel";
import { shutUntilAny } from "../rig-ties/shutUntilAny";
import { WALKER_FRAME_BUILD } from "./WALKER_FRAME_BUILD";
import { WALKER_FRAME_COLORS } from "./WALKER_FRAME_COLORS";
import { drawMobilityAid } from "./drawMobilityAid";

type Dimension = AutoMovieArchetypeWalker.Dimension;

/** Each side of the frame, `sign` toward its `X`. */
const SIDES = [
  {
    side: "left",
    grip: "leftGrip",
    back: "legBackLeft",
    front: "legFrontLeft",
    sign: 1,
  },
  {
    side: "right",
    grip: "rightGrip",
    back: "legBackRight",
    front: "legFrontRight",
    sign: -1,
  },
] as const;

/**
 * A four-legged walking frame with a hand grip along each side and a bar across
 * its front, open toward the user at `-Z`. It rolls on two front wheels, and
 * each side folds in about its front leg. A side that stands open is locked until
 * its button is pressed.
 */
export function createWalkerArchetype(
  params: AutoMovieArchetypeWalker.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeWalker.Affordance, Dimension> {
  const { fold, grip: thick } = { ...WALKER_FRAME_BUILD, ...params.build };
  const colors = { ...WALKER_FRAME_COLORS, ...params.colors };
  const diameter = quantity<Dimension>("diameter");
  const depth = quantity<Dimension>("depth");
  const wheelWidth = quantity<Dimension>("wheelWidth");
  const radius = scaled<Dimension>(0.5, diameter);
  const wheel = scaled<Dimension>(0.5, quantity("wheelDiameter"));
  const x = scaled<Dimension>(0.5, difference(quantity("width"), diameter));
  const frontZ = difference<Dimension>(scaled(0.5, depth), wheel);
  const backZ = scaled<Dimension>(-0.5, difference(depth, diameter));
  // A grip's top stands at the handle height.
  const top = difference<Dimension>(
    quantity("height"),
    scaled(thick / 2, diameter),
  );
  const upright = (
    id: string,
    sign: number,
    foot: typeof wheel | 0,
    z: typeof frontZ | typeof backZ,
  ) =>
    rodPart<Dimension>(
      id,
      radius,
      { x: scaled(sign, x), y: foot, z },
      { x: scaled(sign, x), y: top, z },
      colors.frame,
      false,
    );
  return {
    type: "model",
    id: params.id ?? "mobilityAid",
    location: params.location,
    name: "walking frame",
    draw: drawMobilityAid("walker", params, seed, [
      {
        terms: { width: 1, diameter: -2, wheelWidth: -2 },
        minimum: 0,
        reason: "The wheels fit inside the front legs.",
      },
      {
        terms: { depth: 1, diameter: -1, wheelDiameter: -1 },
        minimum: 0,
        reason: "The rear feet stand clear of the front wheels.",
      },
    ]),
    // The rear legs fold in behind the front bar.
    relations: [
      { type: "apart", things: SIDES.map(({ back }) => back), from: ["front"] },
    ],
    parts: [
      ...SIDES.flatMap(({ grip, back, front, sign }) => [
        upright(front, sign, wheel, frontZ),
        upright(back, sign, 0, backZ),
        {
          id: grip,
          shape: {
            type: "strut" as const,
            radius: scaled<Dimension>(thick / 2, diameter),
            from: { part: back, align: { y: "max" as const } },
            to: { part: front, align: { y: "max" as const } },
          },
          color: colors.grips,
        },
        {
          id: `${front}Wheel`,
          color: colors.wheels,
          shape: {
            type: "strut" as const,
            radius: wheel,
            from: {
              part: front,
              align: { y: "min" as const },
              axes: "model" as const,
              offset: { x: scaled(-sign, radius) },
            },
            to: {
              part: front,
              align: { y: "min" as const },
              axes: "model" as const,
              offset: { x: scaled(-sign, sum(radius, wheelWidth)) },
            },
          },
        },
      ]),
      {
        id: "front",
        shape: {
          type: "strut",
          radius,
          from: { part: "legFrontRight", align: { y: "max" } },
          to: { part: "legFrontLeft", align: { y: "max" } },
        },
        color: colors.frame,
      },
    ],
    // The bars meet in the axes of the legs that they join.
    fits: [
      {
        parts: [...SIDES.flatMap(({ grip, back, front }) => [grip, back, front]), "front"],
        depth: larger(scaled<Dimension>(thick / 2, diameter), radius),
      },
    ],
    joints: SIDES.flatMap(({ side, grip, back, front, sign }) => [
      {
        id: `${side}Fold` as const,
        kind: "hinge" as const,
        at: {
          part: null,
          offset: { x: scaled(sign, x), z: frontZ },
          facing: { out: { x: 0, y: sign, z: 0 }, along: { x: 0, y: 0, z: -1 } },
        },
        travel: fold[side],
        carries: [grip, back],
        rides: null,
      },
      {
        id: `${side}WheelSpin` as const,
        kind: "hinge" as const,
        endless: true as const,
        at: {
          part: `${front}Wheel`,
          align: { y: "center" as const },
          axes: "model" as const,
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        rollingRadius: wheel,
        strength: FREE_AXLE,
        carries: [`${front}Wheel`],
        rides: null,
      },
    ]),
    sites: touching([
      ...SIDES.map(({ side, grip }) => ({
        id: grip,
        symmetry: "round" as const,
        at: {
          part: grip,
          axes: "model" as const,
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        rides: `${side}Fold` as const,
        aperture: scaled<Dimension>(thick, diameter),
        length: difference<Dimension>(frontZ, backZ),
      })),
      {
        id: "tip",
        at: { part: null, facing: { out: { x: 0, y: -1, z: 0 } } },
      },
    ]),
    rig: {
      channels: SIDES.map(({ side }) => releaseChannel(`${side}Release`)),
      couplings: SIDES.map(({ side }) =>
        shutUntilAny<Dimension>(`${side}Fold`, [{ by: `${side}Release` }]),
      ),
      symmetries: sidesAlike([
        ["leftGrip", "rightGrip"],
        ["leftFold", "rightFold"],
        ["leftWheelSpin", "rightWheelSpin"],
      ]),
    },
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "metal",
    },
  };
}
