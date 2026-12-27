import type {
  IAutoMovieModelCouplingFormula,
  IAutoMovieModelDeclaration,
  IAutoMovieModelRepeat,
} from "@automovie/interface";

import type { AutoMovieArchetypeTabletopSocialProps } from "../../models/props/household/AutoMovieArchetypeTabletopSocialProps";
import { scaled } from "../authored-measures/scaled";

type Dimension = AutoMovieArchetypeTabletopSocialProps.Dimension;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;

/**
 * Cards lying one on another, each turning about the same upright line by its share of
 * another card's turn.
 *
 * @param props.card The id of the card that is repeated.
 * @param props.back The id of its back.
 * @param props.first The number of the lowest of them in the whole stack, from 0.
 * @param props.count How many there are.
 * @param props.pivot Where the line stands.
 * @param props.rides The joint they all ride.
 * @param props.leader The joint of the card that leads.
 * @param props.share The share of a card, whose `"copy"` counts from the lowest of these.
 */
export function fannedCards(props: {
  readonly card: string;
  readonly back: string;
  readonly first: number;
  readonly count: number;
  readonly pivot: { readonly x?: Value; readonly z: Value };
  readonly rides: string | null;
  readonly leader: string;
  readonly share: IAutoMovieModelCouplingFormula.ITerm;
}): IAutoMovieModelDeclaration.INode<IAutoMovieModelRepeat, Dimension> {
  const thickness = { dimension: "cardThickness" } as const;
  return {
    parts: [props.card, props.back],
    at: { part: null, offset: { y: scaled(props.first, thickness) } },
    course: { type: "line", along: "y", align: "min" },
    count: props.count,
    spacing: thickness,
    first: props.first,
    separator: "",
    joints: [
      {
        id: "card",
        kind: "hinge",
        at: { part: null, offset: props.pivot },
        carries: [props.card, props.back],
        rides: props.rides,
      },
    ],
    couplings: [
      {
        type: "formula",
        id: "fanning",
        leader: { of: props.leader },
        follower: { of: "card" },
        value: { type: "*", left: "leader", right: props.share },
      },
    ],
  };
}
