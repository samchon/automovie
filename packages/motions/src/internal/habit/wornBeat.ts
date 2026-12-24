import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanGrip,
} from "@automovie/interface";

import { AutoMovieMotionHumanGrip } from "../../primitives/human/authoring/custody/AutoMovieMotionHumanGrip";
import type { IWorkBeat } from "../work/IWorkBeat";
import { handledBeat } from "../work/handledBeat";

/**
 * Take hold of something worn, move it and leave it in a new seat on the body.
 *
 * It is held at `<name>Taken` and let go at `<name>Placed`. A second hand goes along with
 * its own site of the item.
 *
 * @param props The item, the hands and its new seat.
 * @param from The instant the hand sets out.
 * @param after The instant the hand is back.
 */
export function wornBeat(
  props: wornBeat.IWorn,
  from: string,
  after: string,
): IWorkBeat {
  const { name, prop, hand, grip, digits, second, on, seat, reach, seconds, withdraw, stops = [] } = props;
  const { phases, operations } = handledBeat(
    {
      name,
      prop,
      hand,
      stops,
      start: {
        type: "taken",
        grip,
        ...(digits === undefined ? {} : { digits }),
        ...(reach === undefined ? {} : { reach }),
      },
      place: {
        target: { type: "wear", on: { type: "site", site: on }, seat },
        via: "wear",
        seconds,
        withdraw,
      },
    },
    from,
    after,
  );
  if (second === undefined) return { phases, operations };
  return {
    phases,
    operations: [
      ...operations,
      AutoMovieMotionHumanGrip.on<string>({
        target: { type: "site", entity: prop, site: second },
        side: hand === "left" ? "right" : "left",
        start: from,
        time: `${name}Taken`,
        release: `${name}Placed`,
        back: after,
        take: false,
      }),
    ],
  };
}

/** Companion types of {@link wornBeat}. */
export namespace wornBeat {
  export interface IWorn {
    /** The stem of the published instants. */
    readonly name: string;

    /** The item, whose site `wear` lies on the body. */
    readonly prop: string;

    readonly hand: AutoMovieHumanSide;

    /** The site it is taken by. */
    readonly grip: string;

    /** The digits that close; all that the grip closes when absent. */
    readonly digits?: readonly IAutoMovieMotionHumanGrip.Digit[];

    /** The site the other hand takes; that hand is free when absent. */
    readonly second?: string;

    /** The place on the body that wears it. */
    readonly on: AutoMovieHumanoidRegion;

    /** Where its `wear` site ends. */
    readonly seat: IAutoMovieMotionFrameTarget;

    /** Where it goes before that; straight there when absent. */
    readonly stops?: readonly handledBeat.IStop[];

    /**
     * Seconds to it; the performer's `style.transport` when absent.
     *
     * @exclusiveMinimum 0
     */
    readonly reach?: number;

    /**
     * Seconds of the last way.
     *
     * @exclusiveMinimum 0
     */
    readonly seconds: number;

    /**
     * Seconds until the hand is back.
     *
     * @exclusiveMinimum 0
     */
    readonly withdraw: number;
  }
}
