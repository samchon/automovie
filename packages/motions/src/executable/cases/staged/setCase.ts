import type { IAutoMovieStagingStatement } from "@automovie/interface";

import { held } from "../../../internal/statement/held";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/test/staging/onPart";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import type { IStagedCase } from "./IStagedCase";
import { armAt } from "./armAt";
import { beat } from "./beat";
import type { fingerBends } from "./fingerBends";
import { handCase } from "./handCase";
import { onSides } from "./onSides";
import type { sized } from "./sized";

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
        ...positions.map(({ name: id, arrives, hips, chest = hips, feet = [], sets = null }, index) => beat(id, arrives, {
          root: hips === null ? null : setCase.hipsAt(hips), named: [...(chest === null ? [] : [setCase.chestAt(chest)]), ...feet], sets: index === 0 ? "still" : sets,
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

  /** Seconds of standing before the first position sets out. */
  export const BEGIN: number = 0.3;

  /** The hips at a place, facing ahead. */
  export function hipsAt({ x = 0, y = 0, z = 0 }: sized.IShift): IAutoMovieMotionPlacing {
    return { frame: onPart("a"), in: held(onPart("a"), STAGE_START), place: { x, y, z }, facing: 0, spread: { distance: 0.04, angle: 8 } };
  }

  /** The chest over a place. Its height follows. */
  export function chestAt({ x = 0, z = 0 }: Omit<sized.IShift, "y">): IAutoMovieMotionPlacing {
    return { frame: onPart("a", "chest"), in: held(onPart("a", "chest"), STAGE_START), place: { x, z }, spread: { distance: 0.04, angle: 15 } };
  }
}
