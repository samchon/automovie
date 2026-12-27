import type {
  IAutoMovieModelBend,
  IAutoMovieModelDeclaration,
  IAutoMovieRigChannel,
} from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

/**
 * A ski or a board whose two ends bend up before and behind its rider, as on the edge of
 * a carved turn or in a dip, and down where the channel `flex` is negative.
 *
 * The bindings and the boots in them stiffen the deck between them, so it keeps its form
 * there and what stands on it stays. The free ends carry no moment, so the deck bends the
 * most halfway from the bindings to each end.
 *
 * @param deck The part, which lies along Z from its first end at -Z, its length, how far
 *   the end that moves the most goes, and where the middle of the stiffened stretch
 *   lies along Z and how long it is.
 * @returns The bend and the channel, metres, that sets it.
 */
export function flexingDeck<D extends string>(deck: {
  readonly part: string;
  readonly length: IAutoMovieModelDeclaration.IBind<number, D>;
  readonly flex: IAutoMovieModelDeclaration.IBind<number, D>;
  readonly middle: IAutoMovieModelDeclaration.IBind<number, D>;
  readonly stiff: IAutoMovieModelDeclaration.IBind<number, D>;
}): {
  bend: IAutoMovieModelDeclaration.INode<IAutoMovieModelBend, D>;
  channel: IAutoMovieModelDeclaration.INode<IAutoMovieRigChannel, D>;
} {
  const { part, length, flex, middle, stiff } = deck;
  /** A place along Z as a share of the deck from its first end. */
  const share = (z: IAutoMovieModelDeclaration.IBind<number, D>) =>
    sum<D>(0.5, {
      operator: "/",
      left: sum<D>(z, scaled<D>(0, length)),
      right: length,
    });
  const front = share(difference<D>(middle, scaled<D>(0.5, stiff)));
  const rear = share(sum<D>(middle, scaled<D>(0.5, stiff)));
  return {
    bend: {
      id: "flexBend",
      part,
      about: { x: 1, y: 0, z: 0 },
      sag: flex,
      longest: scaled<D>(1 / (1 << HALVINGS), length),
      halvings: HALVINGS,
      held: share(middle),
      form: [
        { at: 0, bend: 0 },
        { at: scaled<D>(0.5, front), bend: 1 },
        { at: front, bend: 0 },
        { at: rear, bend: 0 },
        { at: scaled<D>(0.5, sum<D>(1, rear)), bend: 1 },
        { at: 1, bend: 0 },
      ],
      by: { coordinate: { of: "flex" }, full: flex },
    },
    channel: {
      id: "flex",
      unit: "m",
      range: { least: scaled<D>(-1, flex), most: flex },
      rest: 0,
    },
  };
}

/** Authored fineness: sixteen links, of which about four bend at each end. */
const HALVINGS: number = 4;
