import type { IAutoMovieModelCoupling } from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";
import type { IObjectPart } from "./IObjectPart";
import { turnedPiece } from "./turnedPiece";

/** An upright blank that bends in equal turns at the lower ends of its links. */
interface IBendingRod {
  /** The heights of its foot, of the ends between two links and of its tip, metres, and its radius there. */
  readonly stations: readonly {
    readonly y: IObjectPart.Measure;
    readonly radius: IObjectPart.Measure;
  }[];

  /** The greatest turn of each link and whether it also goes the other way. Absent, the rod is stiff. */
  readonly bend?: { readonly most: IObjectPart.Measure; readonly bothWays?: true };

  /** Whether the lowest link stays with the foot. */
  readonly held?: true;

  /** The direction about which it bends, as the turn of the joints' `+Y`. */
  readonly about: IObjectPart.Turn;
  readonly more: Pick<IObjectPart.IPiece, "matter" | "kgPerM3">;
}

/**
 * The links of a bending rod. The move `name` turns the lowest one, and every other link
 * follows it by the same turn on the link below.
 *
 * @returns The pieces `<name>Link<k>`, the moves with their couplings, and by link the move
 *   that carries it.
 */
export function bendingRod(
  name: string,
  { stations, bend, held, about, more }: IBendingRod,
): Required<Pick<IObjectPart, "pieces" | "moves">> & {
  readonly couplings: readonly IAutoMovieModelCoupling[];
  readonly carriers: readonly Pick<IObjectPart.IPlaced, "on">[];
} {
  const pieces: Record<string, IObjectPart.IPiece> = {};
  const moves: Record<string, IObjectPart.IMove> = {};
  const couplings: IAutoMovieModelCoupling[] = [];
  const carriers: Pick<IObjectPart.IPlaced, "on">[] = [];
  let on: string | undefined;
  for (const [index, lower] of stations.slice(0, -1).entries()) {
    const joint: number = held ? index - 1 : index;
    if (bend !== undefined && joint >= 0) {
      const move: string = joint === 0 ? name : `${name}${joint}`;
      moves[move] = {
        type: "hinge",
        at: [0, lower.y, 0],
        turn: about,
        range: [bend.bothWays ? scaled<string>(-1, bend.most) : 0, bend.most],
        ...(on !== undefined ? { on } : {}),
        ...(joint > 0 ? { drive: "follower" as const } : {}),
      };
      if (joint > 0)
        couplings.push({
          type: "sum",
          id: `${move}Follows`,
          terms: [
            { coordinate: { of: move }, factor: 1 },
            { coordinate: { of: name }, factor: -1 },
          ],
          range: { least: 0, most: 0 },
        });
      on = move;
    }
    const carrier: Pick<IObjectPart.IPlaced, "on"> = on !== undefined ? { on } : {};
    carriers.push(carrier);
    pieces[`${name}Link${index}`] = turnedPiece([lower, stations[index + 1]!], {
      ...more,
      ...carrier,
    });
  }
  return { pieces, moves, couplings, carriers };
}
