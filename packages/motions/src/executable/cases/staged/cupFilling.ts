import { AutoMovieArchetypePourVessel } from "@automovie/archetypes";
import type { IAutoMovieInstantReference, IAutoMovieModelDeclaration, IAutoMovieStagingStatement } from "@automovie/interface";

import { here } from "../../../internal/test/here";
import { letsOut } from "./letsOut";
import { runsOut } from "./runsOut";

/**
 * A cup that is filled from a pitcher or another vessel, so that its level and the stream are seen.
 *
 * The cubic metres that are poured and the looks are chosen. The rooms are those inside the walls of the two models.
 */
export namespace cupFilling {
  const POURED = 0.00012;
  const ROOMS = { pitcher: 0.00108, cup: 0.000187 } as const;
  /** Kilograms per cubic metre of water, to which tea and milk are near. */
  const WATER = 1000;

  /** What a vessel lets out while it fills the cup. It ends some metres below the lip. */
  export function stream(seconds: number, falls: number): AutoMovieArchetypePourVessel.IStream {
    return { flow: letsOut.flow(POURED, seconds), speed: 0.3, falls };
  }

  /** The pitcher `pitcher`, as full as it is when it runs over its lip at a tilt of 70 degrees. */
  export function pitcher({ color, seconds, falls }: IStream): IAutoMovieModelDeclaration {
    return AutoMovieArchetypePourVessel.create({ location: here(), id: "pitcher", kind: "pitcher", model: "taizeCruche", contents: { share: 0.46, color, density: WATER, stream: stream(seconds, falls) } });
  }

  /** The cup `cup`, filled by a share before, or empty. */
  export function cup(color: string, share: number = 0): IAutoMovieModelDeclaration {
    return AutoMovieArchetypePourVessel.create({ location: here(), id: "cup", kind: "cup", model: "smartStackable", contents: { share, color, density: WATER } });
  }

  /** A vessel with that stream runs into the cup from an instant on. */
  export function fills(vessel: string, from: IAutoMovieInstantReference, seconds: number): readonly IAutoMovieStagingStatement[] {
    return [...letsOut(vessel, from, letsOut.once(seconds)), ...runsOut("cup", from, seconds, -POURED / ROOMS.cup)];
  }

  /** The pitcher runs into the cup from an instant on, and its own level falls. */
  export function runs(from: IAutoMovieInstantReference, seconds: number): readonly IAutoMovieStagingStatement[] {
    return [...fills("pitcher", from, seconds), ...runsOut("pitcher", from, seconds, POURED / ROOMS.pitcher)];
  }
  export interface IStream {
    /** Color of what is poured, as `#rrggbb`. */
    readonly color: string;

    /** How long it runs. */
    readonly seconds: number;

    /** Metres from the lip down to where it ends in the cup. */
    readonly falls: number;
  }
}
