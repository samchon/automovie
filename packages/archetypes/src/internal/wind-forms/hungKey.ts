import { MEASURE } from "../authored-measures/MEASURE";
import type { IObjectPart } from "../object-parts/IObjectPart";
import { OBJECT_TURNS } from "../object-parts/OBJECT_TURNS";
import { rodPiece } from "../object-parts/rodPiece";
import { composedTurn } from "../part-templates/composedTurn";
import type { IWindBuild } from "../wind-instrument/IWindBuild";
import type { IRodFrame } from "./IRodFrame";
import { axisTurn } from "./axisTurn";

type Measure = IObjectPart.Measure;

const { plus, less, times, over, root, arcsine } = MEASURE;

/** Lays the finger's contact in the frame of a rod, its `+Y` out, by where its `+X` goes. */
const CONTACTS = {
  againstRod: axisTurn([0, -1, 0], [1, 0, 0]),
  toRod: axisTurn([0, 0, -1], [1, 0, 0]),
} as const;

/**
 * One key of a flute or a saxophone: a round pad on a sleeve that turns on its rod, open at rest,
 * and the tone hole that it closes when a finger presses it.
 *
 * J.L. Smith's sheets of the flute gauge 227049 and the alto saxophone gauge 257020 read a key's
 * height between the pad and the tone hole at the most open part of the key, which is the edge
 * across from its rod. `travel` is that height. The hinge counts from that open rest to the pad
 * that lies on its hole.
 */
export function hungKey(key: IHungKey): {
  readonly pieces: Record<string, IObjectPart.IPiece>;
  readonly moves: Record<string, IObjectPart.IMove>;
  readonly sites: Record<string, IObjectPart.ISite>;

  /** The middle of the open pad's outer face. */
  readonly open: IObjectPart.Point;
} {
  const { id, build, rod, at, diameter, thickness, travel, drop, hole, matter } = key;
  const hinge = `${id}Hinge`;
  const share = (value: number): Measure => times(value, diameter);
  /** A place this far out of the rod's axis and across from it, in the middle of the sleeve. */
  const place = (out: Measure, across: Measure): IObjectPart.Point => {
    const on = (axis: 0 | 1 | 2): Measure =>
      plus(at[axis], times(out, rod.out[axis]), times(across, rod.across[axis]));
    return [on(0), on(1), on(2)];
  };
  const middle: Measure = share(build.reach);
  const edge: Measure = share(build.reach + 0.5);

  // The far edge of the pad turns on a circle about the rod from `travel` over the hole to it.
  const circle: Measure = root(plus(times(drop, drop), times(edge, edge)));
  const closed = { sine: over(drop, circle), cosine: over(edge, circle) };
  const lifted: Measure = over(less(travel, drop), circle);
  const level: Measure = root(less(1, times(lifted, lifted)));
  const swing = {
    sine: plus(times(lifted, closed.cosine), times(level, closed.sine)),
    cosine: less(times(level, closed.cosine), times(lifted, closed.sine)),
  };
  /** Where a place of the closed key stands at rest, which is open. */
  const opened = (out: Measure, across: Measure): IObjectPart.Point =>
    place(
      plus(times(out, swing.cosine), times(across, swing.sine)),
      less(times(across, swing.cosine), times(out, swing.sine)),
    );
  // The quaternion of that swing about the rod, by its half angle.
  const half: Measure = root(times(0.5, plus(1, swing.cosine)));
  const lifting: IObjectPart.Turn = [0, over(swing.sine, times(2, half)), 0, half];
  /** The open key's own frame, laid as the rod's is where the pad lies on its hole. */
  const raised: IObjectPart.Turn = composedTurn(rod.turn, lifting);
  const face: IObjectPart.Point = opened(less(thickness, drop), middle);
  const contact: Measure = share(build.contact);
  return {
    pieces: {
      [id]: rodPiece(share(0.5), thickness, {
        ...matter,
        at: opened(less(times(0.5, thickness), drop), middle),
        turn: composedTurn(raised, OBJECT_TURNS.Y_TO_POS_X),
        on: hinge,
      }),
      [`${id}Sleeve`]: rodPiece(share(build.sleeve.width / 2), share(build.sleeve.length), {
        ...matter,
        bore: share(build.rod / 2),
        at,
        turn: rod.turn,
        on: hinge,
      }),
      ...(hole === undefined
        ? {}
        : {
            [`${id}Hole`]: rodPiece(share(build.hole.width / 2), hole, {
              ...matter,
              bore: share(build.hole.bore / 2),
              at: place(times(-1, plus(drop, times(0.5, hole))), middle),
              turn: composedTurn(rod.turn, OBJECT_TURNS.Y_TO_POS_X),
            }),
          }),
    },
    moves: {
      [hinge]: {
        type: "hinge",
        range: [0, plus(arcsine(lifted), arcsine(closed.sine))],
        at,
        turn: composedTurn(rod.turn, OBJECT_TURNS.Y_TO_NEG_Y),
      },
    },
    sites: {
      [id]: {
        at: face,
        turn: composedTurn(raised, CONTACTS[key.contact]),
        surface: { type: "rectangle", width: contact, depth: contact },
        matter: matter.matter,
        on: hinge,
      },
    },
    open: face,
  };
}

interface IHungKey {
  readonly id: string;
  readonly build: IWindBuild.IKey;

  /** The way of the rod and its sides. */
  readonly rod: IRodFrame;

  /** The middle of the sleeve on the rod's axis. */
  readonly at: IObjectPart.Point;

  /** Of the pad, metres. */
  readonly diameter: Measure;
  readonly thickness: Measure;

  /** How far the pad's far edge stands open, metres. */
  readonly travel: Measure;

  /** How far the closed pad's face lies inward of the rod's axis, metres. */
  readonly drop: Measure;

  /** How deep the tone hole stands. Absent for a key whose pad lies elsewhere. */
  readonly hole?: Measure;
  readonly matter: Pick<IObjectPart.IPiece, "matter" | "kgPerM3">;

  /** Where the `+X` of the finger's contact goes: against the rod's way, or from the pad to it. */
  readonly contact: keyof typeof CONTACTS;
}
