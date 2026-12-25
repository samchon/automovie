import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeTurnstile } from "../../models/architecture/interior/AutoMovieArchetypeTurnstile";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { releaseChannel } from "../rig-ties/releaseChannel";
import { shutUntilAny } from "../rig-ties/shutUntilAny";
import type { ITurnstileAssembly } from "./ITurnstileAssembly";
import type { ITurnstileBarrier } from "./ITurnstileBarrier";
import { TURNSTILE_BUILD } from "./TURNSTILE_BUILD";

type Dimension = AutoMovieArchetypeTurnstile.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;

const SIDES = [
  { name: "left", joint: "leftPaddleLeaf", sign: 1, outer: "max" },
  { name: "right", joint: "rightPaddleLeaf", sign: -1, outer: "min" },
] as const;

/**
 * Two glass leaves meeting across the passage, each on a post that turns in two
 * bearings on its cabinet's inner face, so the open leaf stands beside that
 * face and not in it.
 */
export function declarePaddleLeaves(
  colors: Readonly<Record<AutoMovieArchetypeTurnstile.Colored, string>>,
  build: Readonly<Partial<AutoMovieArchetypeTurnstile.IBuild>> | undefined,
): ITurnstileBarrier {
  const { swing } = { ...TURNSTILE_BUILD, ...build };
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
    height: quantity<Dimension>("bearingHeight"),
    depth: postDiameter,
  } as const;
  return {
    name: "flap gate",
    cabinets: SIDES.map(({ name }) => name),
    rig: {
      channels: [releaseChannel("release")],
      couplings: SIDES.map(({ joint }) =>
        shutUntilAny<Dimension>(joint, [{ by: "release" }]),
      ),
    },
    parts: SIDES.flatMap(({ name }): ITurnstileAssembly["parts"] => [
      {
        id: `post-${name}`,
        color: colors.posts,
        roughness: 0.3,
        shape: { type: "cylinder", radius: postRadius, height: leafHeight },
      },
      { id: `bearing-low-${name}`, color: colors.fittings, shape: bearing },
      { id: `bearing-high-${name}`, color: colors.fittings, shape: bearing },
      {
        id: `leaf-${name}`,
        color: colors.leaves,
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
    // Each leaf is mounted on its post's axis.
    fits: SIDES.map(({ name }) => ({
      parts: [`post-${name}`, `leaf-${name}`],
      depth: postRadius,
    })),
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
        travel: swing,
        carries: [`post-${name}`, `leaf-${name}`],
        rides: null,
      }),
    ),
    sites: [
      {
        id: "passageCorridor",
        at: { part: null },
        width: difference(passageWidth, scaled(2, postDiameter)),
        height: cabinetHeight,
      },
    ],
    constraints: [
      {
        terms: { passageWidth: 1, leafGap: -1, postDiameter: -2 },
        minimum: 0,
        reason: "Two leaves reach from their posts to the gap between them.",
      },
    ],
    relations: SIDES.flatMap(
      ({ name }): ITurnstileAssembly["relations"] => [
        // Each bearing is fixed to the cabinet's inner face.
        {
          type: "on",
          things: [`bearing-low-${name}`, `bearing-high-${name}`],
          of: `cabinet-${name}`,
        },
        // Shut or open, a leaf stands beside its cabinet and not in it.
        { type: "apart", things: [`leaf-${name}`], from: [`cabinet-${name}`] },
      ],
    ),
  };
}
