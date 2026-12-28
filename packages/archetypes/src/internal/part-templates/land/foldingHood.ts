import type { IAutoMovieModelCoupling } from "@automovie/interface";

import type { IPartMember } from "../mechanism/IPartMember";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { facing } from "../mechanism/facing";
import { following } from "../mechanism/following";
import { heft } from "../mechanism/heft";
import { minus } from "../mechanism/minus";
import { plus } from "../mechanism/plus";
import { times } from "../mechanism/times";

/** How many gores a hood has from its foot to its lip. */
const GORES = 3;

/** Estimated thickness of its cloth where its author states none, metres. */
const CLOTH = 0.004;

/**
 * A folding hood of three gores that turn about one line across the thing. Each lies inside the
 * one before it, and `hood` draws the lip back over them to the foot. `hoodFold` is the gore
 * between, which follows it at half the turn.
 *
 * The port `hoodEdge` lies in the middle of the lip's free edge.
 *
 * @param hood Its reach from the line and the thickness of its cloth, metres, and how far it comes
 *   round from level, degrees.
 * @param line The middle of the line, which lies along the model's `x`.
 * @param across The width of the hood along the line, metres.
 * @param foot The way from the line to the foot of the hood, over which it folds.
 * @param share The weight of each gore against those of the thing's other solids.
 * @param color The color of its cloth, `#rrggbb`. Absent, undyed.
 */
export function foldingHood(
  hood: Readonly<{ radius: number; cover: number; cloth?: number }>,
  line: PartPoint,
  across: PartMeasure,
  foot: "+z" | "-z",
  share: number,
  color?: string,
): Readonly<{
  foot: IPartSolid;
  members: Readonly<Record<"hood" | "hoodFold", IPartMember>>;
  couplings: readonly IAutoMovieModelCoupling[];
}> {
  const { radius, cover, cloth = CLOTH } = hood;
  const gore: number = cover / GORES;
  // A positive turn goes from upright toward the foot.
  const turn = facing(foot === "+z" ? "+x" : "-x", "+y");
  const piece = (order: number): IPartSolid => {
    const inside: number = 2 * order * cloth;
    return {
      material: "polyester",
      ...(color === undefined ? {} : { color }),
      at: line,
      turn,
      shape: {
        type: "dome",
        radii: {
          x: radius - inside,
          y: minus(times(0.5, across), inside),
          z: radius - inside,
        },
        wall: cloth,
        latitude: { from: -90, to: 90 },
        // From level at its foot, up and over.
        arc: { from: order * gore - 90, to: (order + 1) * gore - 90 },
      },
      ...heft(share),
    };
  };
  const lip: number = radius - 2 * (GORES - 1) * cloth;
  const edge: PartPoint = [
    line[0],
    plus(line[1], times(lip, { function: "sin", of: cover })),
    plus(line[2], times(foot === "+z" ? lip : -lip, { function: "cos", of: cover })),
  ];
  return {
    foot: piece(0),
    members: {
      hood: {
        joint: { type: "hinge", at: line, turn, range: [0, (GORES - 1) * gore], home: 0 },
        solids: { lip: piece(2) },
        ports: { hoodEdge: { at: edge, turn: facing("+y") } },
      },
      hoodFold: {
        joint: { type: "hinge", at: line, turn, range: [0, gore], home: 0, drive: "follower" },
        solids: { middle: piece(1) },
      },
    },
    couplings: [following("hoodFold", "hood", 0.5)],
  };
}
