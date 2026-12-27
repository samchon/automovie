import type {
  AutoMovieBodySide,
  IAutoMovieDirections,
  IAutoMovieInstantReference,
  IAutoMovieStagingGroup,
} from "@automovie/interface";
import {
  AutoMovieMotionContact,
  AutoMovieMotionWalk,
} from "@automovie/motions";

import { frame } from "./frame";
import { FLOOR, START, UNSTATED } from "./stage";

/**
 * A person walks through stated places and stands again.
 *
 * Every place is one landing, and the feet take turns. Behind the last place the
 * other foot closes up. Foot number `n`, counted from 1, leaves the floor at the
 * moment `<id>/off<n>` and lands at `<id>/land<n>`. The person then stands to the
 * end of the staging, or until `until`.
 */
export function walks(props: IWalk): IAutoMovieStagingGroup {
  const { person, places, first, arms, ...walk } = props;
  return AutoMovieMotionWalk.walk({
    ...walk,
    body: person,
    by: "scene",
    steps: [...places, places.at(-1)!].map((place, index) => ({
      ...place,
      side: (index % 2 === 0) === (first === "left") ? "left" : "right",
    })),
    // The weight leaves the first foot at once, and at the end the person rises.
    still: 0,
    loads: 0.35,
    settles: 0.3,
    shared: 0.22,
    lifts: 0.055,
    on: AutoMovieMotionWalk.ROLLS,
    // Chosen: the hands swing about a place a little ahead of the hips, and less far back than ahead.
    arms:
      arms === null
        ? null
        : { swings: arms.swings, out: arms.out ?? 0.41, ahead: 0.07, back: 0.8 },
  });
}

/** Who walks where. */
export interface IWalk {
  readonly id: string;
  readonly person: string;

  /** When the weight begins to leave the first foot. */
  readonly from: IAutoMovieInstantReference;

  /** When the person stood upright on the first place. Absent, at `from`. */
  readonly stood?: IAutoMovieInstantReference;

  /** When a further act takes over both feet. Absent, none does. */
  readonly until?: IAutoMovieInstantReference;

  /**
   * A place for each landing, as the person sees it from where they stood: metres
   * to the left and ahead, and degrees to the left.
   */
  readonly places: readonly [
    AutoMovieMotionWalk.IPlace,
    ...AutoMovieMotionWalk.IPlace[],
  ];

  /** Seconds from one landing to the next. */
  readonly seconds: number;

  /** The foot that goes first. */
  readonly first: AutoMovieBodySide;

  /** Arms by which the hands swing ahead and back, and to the side of the hips. `null`, another act says what they do. */
  readonly arms: { readonly swings: number; readonly out?: number } | null;
}

/** Landings that share a straight way ahead evenly. */
export function ahead(metres: number, count: number): IWalk["places"] {
  const [first, ...others] = Array.from(
    { length: count },
    (_, index): AutoMovieMotionWalk.IPlace => ({
      z: (metres * (index + 1)) / count,
    }),
  );
  return [first!, ...others];
}

/** A person stands in balance on the places that both feet have. */
export function stands(
  person: string,
  until: IAutoMovieInstantReference | null,
): IAutoMovieStagingGroup {
  const bears = (site: string) => ({
    a: FLOOR,
    b: frame(person, site),
    hold: keptFrom(START),
  });
  return AutoMovieMotionContact.bear({
    id: `${person}Stands`,
    from: START,
    ends: [bears("leftSole"), bears("rightSole")],
    lasts: until,
    balanced: [person],
    pose: UNSTATED,
  });
}

/** Everything stays as it was at a moment. */
function keptFrom(at: IAutoMovieInstantReference): IAutoMovieDirections {
  const kept = { type: "kept", at } as const;
  return { x: kept, y: kept, z: kept, turnX: kept, turnY: kept, turnZ: kept };
}