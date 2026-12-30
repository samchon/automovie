import type { IAutoMovieModelCoupling, IAutoMovieModelDeclaration } from "@automovie/interface";

import { product } from "../mechanism/product";
import { plus } from "../mechanism/plus";
import type { IPartMember } from "../mechanism/IPartMember";
import type { IPartSolid } from "../mechanism/IPartSolid";
import type { PartMeasure } from "../mechanism/PartMeasure";
import type { PartPoint } from "../mechanism/PartPoint";
import { facing } from "../mechanism/facing";
import { following } from "../mechanism/following";
import { heft } from "../mechanism/heft";
import { minus } from "../mechanism/minus";
import { tilted } from "../mechanism/tilted";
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
  members: Readonly<Record<"hood" | "hoodFold" | "hoodLip", IPartMember>>;
  couplings: readonly IAutoMovieModelDeclaration.IBind<IAutoMovieModelCoupling, string>[];
}> {
  const { radius, cover, cloth = CLOTH } = hood;
  const gore: PartMeasure = { operator: "/", left: cover, right: GORES };
  // A positive turn goes from upright toward the foot.
  const turn = facing(foot === "+z" ? "+x" : "-x", "+y");
  const piece = (order: number): IPartSolid => {
    const inside: PartMeasure = product(times(2, order), cloth);
    return {
      material: "polyester",
      ...(color === undefined ? {} : { color }),
      at: line,
      turn,
      shape: {
        type: "dome",
        radii: {
          x: minus(radius, inside),
          y: minus(times(0.5, across), inside),
          z: minus(radius, inside),
        },
        wall: cloth,
        latitude: { from: -90, to: 90 },
        // From level at its foot, up and over.
        arc: { from: minus(product(order, gore), 90), to: minus(product(plus(order, 1), gore), 90) },
      },
      ...heft(share),
    };
  };
  const lip: PartMeasure = minus(radius, product(times(2, minus(GORES, 1)), cloth));
  const direction = foot === "+z" ? 1 : -1;
  return {
    foot: piece(0),
    members: {
      hood: {
        joint: { type: "hinge", at: line, turn, range: [0, product(minus(GORES, 1), gore)], home: 0 },
        solids: { lip: piece(2) },
      },
      hoodLip: {
        on: "hood",
        mount: { at: line, turn: tilted("x", product(times(-1, direction), cover)) },
        // The edge follows the last radius but faces up when the hood is open.
        ports: { hoodEdge: { at: [0, 0, product(direction, lip)], turn: tilted("x", product(direction, cover)) } },
      },
      hoodFold: {
        joint: { type: "hinge", at: line, turn, range: [0, gore], home: 0, drive: "follower" },
        solids: { middle: piece(1) },
      },
    },
    couplings: [following("hoodFold", "hood", 0.5)],
  };
}
