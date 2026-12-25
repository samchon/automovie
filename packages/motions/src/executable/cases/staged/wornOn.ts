import type { IAutoMovieFrameOffset, IAutoMovieFrameReference, IAutoMovieInstantReference, IAutoMovieStagingGroup } from "@automovie/interface";

import { facing } from "../../../internal/statement/facing";
import { shifted } from "../../../internal/statement/shifted";
import { onPart } from "../../../internal/statement/onPart";
import { turnedBy } from "../../../internal/statement/turnedBy";
import { inHand } from "./inHand";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { here } from "../../../internal/test/here";
import { AutoMovieArchetypeHat } from "@automovie/archetypes";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";

/** Where things are worn by the person `a`, as places that the site `wear` of each of them faces. */
export namespace wornOn {
  /** Metres up and ahead of where it sits well, and degrees by which it is tipped ahead. */
  export interface IOff {
    readonly up?: number;
    readonly ahead?: number;
    readonly tips?: number;
  }

  /** Glasses on the bridge of the nose. */
  export function nose({ up = 0, ahead = 0, tips = 0 }: IOff = {}): IAutoMovieFrameOffset {
    return shifted(onPart("a", "noseBridge"), { y: ahead, z: up }, turnedBy("x", tips));
  }

  /** A straw hat with a wide brim, as `hat`. */
  export function brimHat(): IPlacedModel {
    return inHand.lying(AutoMovieArchetypeHat.create({ location: here(), id: "hat", style: "brimHat", width: 0.32, height: 0.11, depth: 0.176, thickness: 0.003, mass: 0.14 }, 1), { at: ORIGIN });
  }

  /** A hat on the crown of the person `a`, or of another one. The place in a hat runs ahead along its own first axis. */
  export function crown({ tips = 0, person = "a" }: Pick<IOff, "tips"> & { readonly person?: string } = {}): IAutoMovieFrameOffset {
    return shifted(shifted(onPart(person, "crown"), undefined, turnedBy("x", tips)), undefined, turnedBy("y", 90));
  }

  /** A watch on the inside of the case, some metres along the arm toward the hand. */
  export function wrist(along: number = 0): IAutoMovieFrameOffset {
    return shifted(onPart("a", "leftWrist"), { x: along }, turnedBy("y", 90));
  }

  /** What bears the thing there from the first second on: the act `<thing> held`. */
  export function wears(thing: string, on: IAutoMovieFrameReference, lasts: IAutoMovieInstantReference | null = null): IAutoMovieStagingGroup {
    return inHand.holds(thing, { a: onPart(thing, "wear"), b: facing(on) }, lasts);
  }
}
