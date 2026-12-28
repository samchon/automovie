import { AutoMovieArchetypeBarbell, AutoMovieArchetypeDumbbell, AutoMovieArchetypeSleeve } from "@automovie/archetypes";
import type { AutoMovieBodySide, IAutoMovieInstantReference, IAutoMovieStagingGroup } from "@automovie/interface";

import { OPEN_TURNS } from "../../../internal/statement/OPEN_TURNS";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { UNSTATED } from "../../../internal/statement/UNSTATED";
import { bounded } from "../../../internal/statement/bounded";
import { shifted } from "../../../internal/statement/shifted";
import { here } from "../../../internal/test/here";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_START } from "../../../internal/test/staging/STAGE_START";
import { onPart } from "../../../internal/statement/onPart";
import { placeModel } from "../../../internal/test/staging/placeModel";
import type { IAutoMovieMotionPlacing } from "../../../primitives/act/IAutoMovieMotionPlacing";
import { AutoMovieMotionContact } from "../../../primitives/contact/AutoMovieMotionContact";
import type { AutoMovieMotionPassage } from "../../../primitives/passage/AutoMovieMotionPassage";
import { FINGERS } from "../../../internal/whole-body/FINGERS";
import type { sized } from "../../../internal/whole-body/sized";
import { barGrip } from "./barGrip";
import { barShape } from "./barShape";
import { partModel } from "./partModel";

/** A loaded barbell `bar` for both hands, and dumbbells `left` and `right` for one hand each. */
export namespace weightHeld {
  /** Metres from the ground to the middle of a bar whose discs stand on it. */
  export const DISC: number = 0.225;

  /** Metres across the shaft of the men's bar and across the handle of a dumbbell. */
  export const SHAFT: number = 0.028;
  const HANDLE: number = 0.034;

  /** The fingers of a hand that holds a dumbbell. */
  export const FINGERS_ROUND = FINGERS[barShape(HANDLE / 2)];

  /**
   * A barbell that lies across the way of the person `a`, some metres ahead.
   *
   * @param grip Metres between both hands.
   * @param y Metres from the ground to its middle, where it lies on something.
   * @param shaft Metres across it. One that is not as thick as the men's bar is a bar of its own, as long and as heavy.
   */
  export function barbell(grip: number, z: number, y: number = DISC, load: number = 20, shaft: number = SHAFT): IPlacedModel {
    const plates = load > 0
      ? [{ key: "plate", part: AutoMovieArchetypeSleeve.plate({ outerDiameter: 2 * DISC, boreDiameter: 0.05, thickness: 0.065, kg: load / 2 }) }]
      : [];
    return placeModel({
      declaration: partModel("bar", AutoMovieArchetypeBarbell.part({ ...(shaft === SHAFT ? { kind: "mens" } : { length: 2.2, massKg: 20 }), diameter: shaft, grip, hand: 0.1, leftPlates: plates, rightPlates: plates })), at: { x: 0, y, z },
    });
  }

  /** Where a hand holds the bar. */
  export function gripAt(side: AutoMovieBodySide): ReturnType<typeof onPart> {
    return onPart("bar", side === "left" ? "leftGrip" : "rightGrip");
  }

  /** One hand round the bar, as a contact of a course, turned on it by some degrees. */
  export function onBarbell(side: AutoMovieBodySide, span: Pick<AutoMovieMotionPassage.ICourse.IContact, "from" | "to" | "sets">, turn?: number, shaft: number = SHAFT): AutoMovieMotionPassage.ICourse.IContact {
    return barGrip.touch(side, { on: gripAt(side), radius: shaft / 2, turn }, span);
  }

  /** The middle of the bar at a height and so far ahead, in metres of the scene or in lengths of a body. */
  export function barAt(grip: number, y: sized.ILength, z: sized.ILength): IAutoMovieMotionPlacing {
    return { frame: shifted(onPart("bar", "leftGrip"), { x: -grip / 2 }), in: { type: "world" }, place: { x: 0, y, z }, spread: { distance: 0.03, angle: 10 } };
  }

  /**
   * The bar lies across a part of the person `a`: its middle line is half its own thickness off the skin there.
   *
   * @param from When it sets out for the part.
   * @param arrives When it lies there.
   * @param lasts Until when. `null`, to the end.
   * @param shaft Metres across the bar.
   */
  export function onSkin(part: string, grip: number, from: IAutoMovieInstantReference, arrives: IAutoMovieInstantReference, lasts: IAutoMovieInstantReference | null, shaft: number = SHAFT): IAutoMovieStagingGroup {
    return AutoMovieMotionContact.hold({
      id: `bar on ${part}`, location: here(), from, arrives, a: onPart("a", part), b: shifted(onPart("bar", "leftGrip"), { x: -grip / 2 }), lasts, stance: UNSTATED,
      hold: { x: bounded(0.05), y: { type: "held", value: shaft / 2 }, z: bounded(0.1), ...OPEN_TURNS },
    });
  }

  /** A dumbbell without a place of its own. The hand that holds it places it. */
  export function dumbbell(hand: AutoMovieBodySide, mass: number): IPlacedModel {
    const { body: { id, location, rig }, ...placed } = placeModel({
      declaration: partModel(hand, AutoMovieArchetypeDumbbell.part({ handle: 0.13, diameter: HANDLE, massKg: mass })), at: ORIGIN,
    });
    return { ...placed, body: { id, location, rig } };
  }

  /** A hand holds its dumbbell from the first second to the last one. */
  export function inHand(hand: AutoMovieBodySide): IAutoMovieStagingGroup {
    return AutoMovieMotionContact.hold({
      ...barGrip.join(hand, { on: onPart(hand, "grip"), radius: HANDLE / 2, hold: "firm" }), id: `${hand} weight held`, location: here(), from: STAGE_START, lasts: null, lead: 0, stance: UNSTATED,
    });
  }
}
