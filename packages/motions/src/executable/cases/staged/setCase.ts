import type { IAutoMovieStagingStatement } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import type { IStagedCase } from "./IStagedCase";
import { armAt } from "./armAt";
import { beat } from "../../../internal/whole-body/beat";
import type { fingerBends } from "./fingerBends";
import { handCase } from "./handCase";
import { limbs } from "./limbs";
import { onSides } from "./onSides";
import type { sized } from "../../../internal/whole-body/sized";
import { standsOn } from "../../../internal/whole-body/standsOn";
import { HANGING } from "../../../internal/whole-body/HANGING";

/**
 * The person `a` stands and goes through positions while the feet leave the ground and come back:
 * the act `set`, whose moments are the names of the positions, with both arms alike.
 *
 * Every place is counted from where the same part was at the begin, in metres of the scene or in
 * lengths of the body.
 */
export function setCase(name: string, { positions, contacts, balanced, fingers = {}, beside, also }: setCase.ISet): IStagedCase {
  const [first, ...others] = positions.map(({ arrives, arms: [swing, elbow], hands, meets }): handCase.IStroke =>
    ({ arrives, hands: { ...onSides({ fingers, at: armAt(swing, elbow) }), ...hands }, meets }));
  return handCase(name, {
    back: null, strokes: [first!, ...others], also, beside,
    stands: () => [AutoMovieMotionPassage.course({
      id: "set", location: here(), from: STAGE_START, contacts, balanced,
      beats: [
        beat("still", setCase.BEGIN),
        ...positions.map(({ name: id, arrives, over, hips, chest = hips, feet = [], sets = null }, index) => beat(id, arrives, {
          root: hips === null ? null : setCase.hipsAt(hips, over), named: [...(chest === null ? [] : [setCase.chestAt(chest, over)]), ...feet], sets: index === 0 ? "still" : sets,
        })),
      ],
    })],
  });
}
export namespace setCase {
  /** A set of an exercise. */
  export interface ISet {
    /**
     * The positions in order.
     *
     * @minItems 1
     */
    readonly positions: readonly IPosition[];

    /** What touches between which positions. `begin` is the begin of the staging. */
    readonly contacts: AutoMovieMotionPassage.ICourse["contacts"];

    /** Between which positions the weight stays over what bears it. */
    readonly balanced: AutoMovieMotionPassage.ICourse["balanced"];

    /** The fingers of both hands. They stay as they hang when absent. */
    readonly fingers?: fingerBends.IFingers;

    /** Further bodies. */
    readonly beside?: (person: IStagedCase.PersonName) => readonly IPlacedModel[];

    /** Further acts and promises. */
    readonly also?: readonly IAutoMovieStagingStatement[];
  }

  /** How the body is at a moment. */
  export interface IPosition {
    /** Its name, which no other position has. */
    readonly name: string;

    /** Seconds since the position before. */
    readonly arrives: number;

    /** What is added to the places of the hips and the chest. Nothing when absent. */
    readonly over?: sized.IShift;

    /** Where the hips are. `null`, the weight and the feet say it, as in a flight. */
    readonly hips: sized.IShift | null;

    /** How far the chest is to the left and ahead, which says how the trunk leans. Upright over the hips when absent. `null`, joints say it. */
    readonly chest?: Omit<sized.IShift, "y"> | null;

    /** Position at which hips, chest and feet set out, such as the landing before. They pass on from where they were led last when absent. */
    readonly sets?: string;

    /** Feet that are led through the air. */
    readonly feet?: readonly IAutoMovieMotionPlacing[];

    /** Degrees at the shoulder and at the elbow, as `armAt` counts them. */
    readonly arms: readonly [swing: number, elbow: number];

    /** Hands that go elsewhere than `arms` says. */
    readonly hands?: handCase.IStroke["hands"];

    /** Sites of the person that come to a frame, such as a palm to a thigh. */
    readonly meets?: handCase.IStroke["meets"];
  }

  /** The body of a position, whatever its name and its time. */
  export type IPose = Omit<IPosition, "name" | "arrives">;

  /** What is seen beside the positions. */
  export type ISeen = NonNullable<ISet["also"]>;

  /** Numbers of both times that an exercise is done. */
  export const TWICE: readonly number[] = [1, 2];

  /** Arms long over the head, which is where a bar or a rim is reached. */
  export const REACHED = [175, 5] as const;

  /** Upright on both feet, with arms that hang. */
  export const STANDS = { hips: {}, arms: HANGING } as const satisfies IPose;

  /** Up on the toes, to reach what is over the head. */
  export const TIPTOE: IPose = { hips: limbs.metres({ y: 0.05, z: 0.03 }), arms: REACHED };

  /** Seconds of standing before the first position sets out. */
  export const BEGIN: number = 0.3;

  /** The hips at a place, facing ahead. */
  export function hipsAt(place: sized.IShift, over?: sized.IShift): IAutoMovieMotionPlacing {
    return standsOn({ body: "a", stood: STAGE_START }).hipsAt(place, over);
  }

  /** The chest over a place. Its height follows. */
  export function chestAt(place: Omit<sized.IShift, "y">, over?: sized.IShift): IAutoMovieMotionPlacing {
    return standsOn({ body: "a", stood: STAGE_START }).chestAt(place, over);
  }
}
