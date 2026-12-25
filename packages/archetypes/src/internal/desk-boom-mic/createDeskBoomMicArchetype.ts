import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDeskBoomMic } from "../../models/music/AutoMovieArchetypeDeskBoomMic";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { authoredDraw } from "../device-parts/authoredDraw";
import { bevelledBlock } from "../device-parts/bevelledBlock";
import { placeAt } from "../device-parts/placeAt";
import { rodPart } from "../device-parts/rodPart";
import { roundPart } from "../device-parts/roundPart";
import { BOOM_MIC_BUILD } from "./BOOM_MIC_BUILD";
import { BOOM_MIC_COLORS } from "./BOOM_MIC_COLORS";
import { BOOM_MIC_UNITS } from "./BOOM_MIC_UNITS";

type Dimension = AutoMovieArchetypeDeskBoomMic.Dimension;

/** The elastic cords from the shock ring to the microphone, by direction. */
const CORDS = [
  { id: "cordLeft", x: 1, y: 0 },
  { id: "cordRight", x: -1, y: 0 },
  { id: "cordTop", x: 0, y: 1 },
  { id: "cordBottom", x: 0, y: -1 },
] as const;

const SIDES = [
  { side: "Left", x: 1 },
  { side: "Right", x: -1 },
] as const;

/**
 * A spring arm clamped to the back edge of a desk, reaching toward `+Z` with a
 * microphone hung in a shock ring under the arm's end and a pop filter before
 * it. The origin is on the desk's edge under the upper jaw.
 */
export function createDeskBoomMicArchetype(
  params: AutoMovieArchetypeDeskBoomMic.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeDeskBoomMic.Affordance,
  Dimension
> {
  const { location, id, build, colors: chosen, ...fixed } = params;
  const { post, springs, ring, popArm, jawBevel } = {
    ...BOOM_MIC_BUILD,
    ...build,
  };
  const colors = { ...BOOM_MIC_COLORS, ...chosen };
  const clampWidth = quantity<Dimension>("clampWidth");
  const clampDepth = quantity<Dimension>("clampDepth");
  const jawThickness = quantity<Dimension>("jawThickness");
  const tableThickness = quantity<Dimension>("tableThickness");
  const postHeight = quantity<Dimension>("postHeight");
  const armDiameter = quantity<Dimension>("armDiameter");
  const lowerRise = quantity<Dimension>("lowerRise");
  const lowerReach = quantity<Dimension>("lowerReach");
  const upperDrop = quantity<Dimension>("upperDrop");
  const upperReach = quantity<Dimension>("upperReach");
  const micDiameter = quantity<Dimension>("micDiameter");
  const micLength = quantity<Dimension>("micLength");
  const popDiameter = quantity<Dimension>("popDiameter");
  const popGap = quantity<Dimension>("popGap");
  const lowerTravel = quantity<Dimension>("lowerTravel");
  const upperTravel = quantity<Dimension>("upperTravel");
  const yawTravel = quantity<Dimension>("yawTravel");

  const armRadius = scaled(0.5, armDiameter);
  const springRadius = scaled(0.5, quantity<Dimension>("springDiameter"));
  const bevel = scaled(jawBevel, jawThickness);
  const shoulder = {
    y: sum(jawThickness, postHeight),
    z: scaled(0.5, clampDepth),
  };
  const elbow = {
    y: sum(shoulder.y, lowerRise),
    z: sum(shoulder.z, lowerReach),
  };
  const head = {
    y: difference(elbow.y, upperDrop),
    z: sum(elbow.z, upperReach),
  };
  /** The lower arm's whole length. */
  const lowerArm: IAutoMovieModelDeclaration.IBind<number, Dimension> = {
    function: "sqrt",
    of: {
      operator: "+",
      left: { operator: "*", left: lowerRise, right: lowerRise },
      right: { operator: "*", left: lowerReach, right: lowerReach },
    },
  };
  const micY = difference(head.y, scaled(ring.radius, micDiameter));
  const micBack = difference(head.z, scaled(0.5, micLength));
  const popZ = sum(sum(head.z, scaled(0.5, micLength)), popGap);
  /**
   * A spring beside an arm, between two shares of the arm's own length.
   *
   * It is drawn alone: the joints stand where a staging poses them, as a balanced
   * arm does.
   */
  const spring = (
    id: string,
    arm: "lowerArm" | "upperArm",
    x: 1 | -1,
    { from, to }: AutoMovieArchetypeDeskBoomMic.ISpring,
  ) => {
    const beside = (share: number) => ({
      part: arm,
      align: { y: { share } },
      axes: "model" as const,
      offset: { x: scaled(x, armRadius) },
    });
    return {
      id,
      shape: {
        type: "strut" as const,
        radius: springRadius,
        from: beside(from),
        to: beside(to),
      },
      color: colors.spring,
      drawn: true as const,
    };
  };
  const nod = {
    out: { x: 1, y: 0, z: 0 },
    along: { x: 0, y: 0, z: 1 },
  } as const;
  const forward = {
    out: { x: 0, y: 0, z: 1 },
    along: { x: 1, y: 0, z: 0 },
  } as const;
  return {
    type: "model",
    location,
    id: id ?? "deskBoomMic",
    name: "desk boom microphone",
    draw: authoredDraw<Dimension>("deskBoomMic", BOOM_MIC_UNITS, fixed, seed, [
      {
        terms: { lowerRise: 1, upperDrop: -1 },
        minimum: 0,
        reason: "The arm's end stays above the shoulder.",
      },
      {
        terms: { clampDepth: 1, armDiameter: -post },
        minimum: 0,
        reason: "The post stands on the upper jaw.",
      },
    ]),
    parts: [
      bevelledBlock(
        "topJaw",
        { x: clampWidth, y: jawThickness, z: clampDepth },
        bevel,
        colors.body,
      ),
      bevelledBlock(
        "bottomJaw",
        { x: clampWidth, y: jawThickness, z: clampDepth },
        bevel,
        colors.body,
      ),
      bevelledBlock(
        "spine",
        {
          x: clampWidth,
          y: sum(tableThickness, scaled(2, jawThickness)),
          z: jawThickness,
        },
        bevel,
        colors.body,
      ),
      roundPart("post", scaled(post / 2, armDiameter), postHeight, colors.post),
      rodPart("lowerArm", armRadius, shoulder, elbow, colors.body, true),
      rodPart("upperArm", armRadius, elbow, head, colors.body, true),
      ...SIDES.flatMap(({ side, x }) => [
        spring(`lowerSpring${side}`, "lowerArm", x, springs.lower),
        spring(`upperSpring${side}`, "upperArm", x, springs.upper),
      ]),
      {
        id: "shockRing",
        shape: {
          type: "torus",
          radius: scaled(ring.radius, micDiameter),
          tube: scaled(ring.tube, micDiameter),
        },
        color: colors.ring,
      },
      ...CORDS.map(({ id, x, y }) =>
        rodPart<Dimension>(
          id,
          scaled(ring.cord, micDiameter),
          {
            x: scaled(0.5 * x, micDiameter),
            y: sum(micY, scaled(0.5 * y, micDiameter)),
            z: head.z,
          },
          {
            x: scaled(ring.radius * x, micDiameter),
            y: sum(micY, scaled(ring.radius * y, micDiameter)),
            z: head.z,
          },
          colors.cord,
          false,
        ),
      ),
      roundPart(
        "microphone",
        scaled(0.5, micDiameter),
        micLength,
        colors.microphone,
      ),
      roundPart(
        "popFilter",
        scaled(0.5, popDiameter),
        quantity<Dimension>("popThickness"),
        colors.popFilter,
      ),
      rodPart(
        "popArm",
        scaled(popArm / 2, armDiameter),
        { y: head.y, z: head.z },
        { y: sum(micY, scaled(0.5, popDiameter)), z: popZ },
        colors.popArm,
        false,
      ),
    ],
    connections: [
      placeAt("topJaw", {}, { y: "min", z: "min" }),
      placeAt(
        "bottomJaw",
        { y: scaled(-1, tableThickness) },
        { y: "max", z: "min" },
      ),
      placeAt("spine", { y: scaled(-0.5, tableThickness) }, { z: "max" }),
      placeAt("post", { y: jawThickness, z: shoulder.z }),
      placeAt("shockRing", { y: micY, z: head.z }, undefined, { x: 90 }),
      placeAt("microphone", { y: micY, z: micBack }, undefined, { x: 90 }),
      placeAt("popFilter", { y: micY, z: popZ }, undefined, { x: 90 }),
    ],
    fits: [
      { parts: ["post", "lowerArm"], depth: armRadius },
      { parts: ["lowerArm", "upperArm"], depth: armRadius },
      { parts: ["lowerArm", "lowerSpringLeft", "lowerSpringRight"], depth: springRadius },
      { parts: ["upperArm", "upperSpringLeft", "upperSpringRight"], depth: springRadius },
      {
        parts: ["upperArm", "shockRing"],
        depth: sum(armRadius, scaled(ring.tube, micDiameter)),
      },
      { parts: ["upperArm", "popArm"], depth: armRadius },
      {
        parts: ["shockRing", "popArm"],
        depth: sum(scaled(popArm / 2, armDiameter), scaled(ring.tube, micDiameter)),
      },
      { parts: ["popFilter", "popArm"], depth: scaled(popArm / 2, armDiameter) },
      {
        parts: ["shockRing", ...CORDS.map(({ id }) => id)],
        depth: scaled(ring.tube, micDiameter),
      },
    ],
    joints: [
      {
        id: "baseYaw",
        kind: "hinge",
        at: {
          part: "post",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        travel: yawTravel,
        reverse: yawTravel,
        carries: ["post"],
        rides: null,
      },
      {
        id: "lowerPitch",
        kind: "hinge",
        at: { part: null, offset: shoulder, facing: nod },
        travel: lowerTravel,
        reverse: lowerTravel,
        carries: ["lowerArm", "lowerSpringLeft", "lowerSpringRight"],
        rides: "baseYaw",
      },
      {
        id: "upperPitch",
        kind: "hinge",
        at: { part: null, offset: elbow, facing: nod },
        travel: upperTravel,
        reverse: upperTravel,
        carries: ["upperArm", "upperSpringLeft", "upperSpringRight"],
        rides: "lowerPitch",
      },
      {
        id: "headTilt",
        kind: "hinge",
        at: { part: null, offset: head, facing: nod },
        travel: quantity<Dimension>("headDown"),
        reverse: quantity<Dimension>("headUp"),
        carries: ["shockRing", "microphone", ...CORDS.map(({ id }) => id)],
        rides: "upperPitch",
      },
      {
        id: "popRemoval",
        kind: "slider",
        at: {
          part: "popFilter",
          axes: "model",
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: quantity<Dimension>("popTravel"),
        carries: ["popFilter", "popArm"],
        rides: "headTilt",
      },
    ],
    sites: touching([
      {
        id: "deskClamp",
        at: {
          part: "topJaw",
          align: { y: "min" },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
        width: clampWidth,
        depth: clampDepth,
      },
      {
        id: "armGrip",
        symmetry: "round",
        at: {
          part: "lowerArm",
          align: { y: { share: springs.lower.from / 2 } },
          facing: { out: { x: 1, y: 0, z: 0 }, along: "y" },
        },
        rides: "lowerPitch",
        aperture: armDiameter,
        // The arm is free up to its springs.
        length: scaled(springs.lower.from, lowerArm),
      },
      {
        id: "micMount",
        at: { part: "shockRing", axes: "model", facing: forward },
        rides: "headTilt",
      },
      {
        id: "popFilterFace",
        at: {
          part: "popFilter",
          align: { y: "max" },
          axes: "model",
          facing: forward,
        },
        rides: "popRemoval",
        width: popDiameter,
        depth: popDiameter,
      },
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      material: "composite",
      acoustic: "metal",
    },
  };
}
