import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeTurnstile } from "../../models/architecture/interior/AutoMovieArchetypeTurnstile";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import type { ITurnstileAssembly } from "./ITurnstileAssembly";

type Dimension = AutoMovieArchetypeTurnstile.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;

/** Height of the bearing above and below each hinge post, metres: authored. */
const BEARING: number = 0.02;

const SIDES = [
  { name: "left", joint: "leftPaddleLeaf", sign: 1, outer: "max" },
  { name: "right", joint: "rightPaddleLeaf", sign: -1, outer: "min" },
] as const;

/**
 * Two glass leaves meeting across the passage, each on a post that turns in two
 * bearings on its cabinet's inner face, so the open leaf stands beside that
 * face and not in it.
 */
export function declarePaddleLeaves(): ITurnstileAssembly {
  const passageWidth = quantity<Dimension>("passageWidth");
  const cabinetHeight = quantity<Dimension>("cabinetHeight");
  const leafHeight = quantity<Dimension>("leafHeight");
  const leafClearance = quantity<Dimension>("leafClearance");
  const postDiameter = quantity<Dimension>("postDiameter");
  const postRadius: Value = scaled(0.5, postDiameter);
  const axis: Value = difference(scaled(0.5, passageWidth), postRadius);
  const leafWidth: Value = difference(
    axis,
    scaled(0.5, quantity<Dimension>("leafGap")),
  );
  const bearing = {
    type: "box",
    width: postDiameter,
    height: BEARING,
    depth: postDiameter,
  } as const;
  return {
    parts: SIDES.flatMap(({ name }): ITurnstileAssembly["parts"] => [
      {
        id: `post-${name}`,
        color: "#8f959b",
        roughness: 0.3,
        shape: { type: "cylinder", radius: postRadius, height: leafHeight },
      },
      { id: `bearing-low-${name}`, color: "#55595f", shape: bearing },
      { id: `bearing-high-${name}`, color: "#55595f", shape: bearing },
      {
        id: `leaf-${name}`,
        color: "#d6e6ef",
        opacity: 0.5,
        roughness: 0.05,
        surface: "glass",
        shape: {
          type: "box",
          width: leafWidth,
          height: leafHeight,
          depth: quantity<Dimension>("leafThickness"),
        },
      },
    ]),
    connections: SIDES.flatMap(
      ({ name, sign, outer }): ITurnstileAssembly["connections"] => [
        {
          parent: {
            part: null,
            offset: { x: scaled(sign, axis), y: leafClearance },
          },
          child: { part: `post-${name}`, align: { y: "min" } },
        },
        {
          parent: { part: `post-${name}`, align: { y: "min" } },
          child: { part: `bearing-low-${name}`, align: { y: "max" } },
        },
        {
          parent: { part: `post-${name}`, align: { y: "max" } },
          child: { part: `bearing-high-${name}`, align: { y: "min" } },
        },
        {
          parent: { part: `post-${name}`, align: { y: "min" } },
          child: { part: `leaf-${name}`, align: { x: outer, y: "min" } },
        },
      ],
    ),
    joints: SIDES.map(
      ({ name, joint, sign }): ITurnstileAssembly["joints"][number] => ({
        id: joint,
        kind: "hinge",
        at: {
          part: `post-${name}`,
          facing: {
            out: { x: 0, y: sign, z: 0 },
            along: { x: -sign, y: 0, z: 0 },
          },
        },
        travel: 90,
        carries: [`post-${name}`, `leaf-${name}`],
        rides: null,
      }),
    ),
    sites: [
      {
        id: "passageCorridor",
        kind: "aperture",
        at: { part: null },
        width: difference(passageWidth, scaled(2, postDiameter)),
        height: cabinetHeight,
      },
    ],
    constraints: [
      {
        terms: { cabinetHeight: 1, leafClearance: -1, leafHeight: -1 },
        minimum: BEARING,
        reason: "The upper bearing sits on the cabinet's inner face.",
      },
      {
        terms: { leafClearance: 1 },
        minimum: BEARING,
        reason: "The lower bearing clears the floor.",
      },
      {
        terms: { passageWidth: 1, leafGap: -1, postDiameter: -2 },
        minimum: 0,
        reason: "Two leaves reach from their posts to the gap between them.",
      },
      {
        terms: { postDiameter: 1, leafThickness: -1 },
        minimum: 0,
        reason: "An open leaf stands beside its cabinet and not in it.",
      },
      {
        terms: { cabinetLength: 1, postDiameter: -1 },
        minimum: 0,
        reason: "The bearings sit on the cabinet's inner face.",
      },
    ],
  };
}
