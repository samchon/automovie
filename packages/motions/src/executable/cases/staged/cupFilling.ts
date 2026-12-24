import { AutoMovieArchetypePourVessel } from "@automovie/archetypes";
import type { IAutoMovieInstantReference, IAutoMovieModelDeclaration, IAutoMovieStagingStatement, IAutoMovieStagingValue } from "@automovie/interface";

import { at } from "../../../internal/statement/at";
import { here } from "../../../internal/test/here";
import { AutoMovieMotionPosture } from "../../../primitives/pose/AutoMovieMotionPosture";
import { jointKept } from "./jointKept";
import { runsOut } from "./runsOut";

/**
 * A cup that is filled from a pitcher, so that both levels and the stream are seen.
 *
 * The cubic metres that are poured and the looks are chosen. The rooms are those inside the walls of the two models.
 */
export namespace cupFilling {
  const POURED = 0.00012;
  const ROOMS = { pitcher: 0.00108, cup: 0.000187 } as const;
  /** Kilograms per cubic metre of water, to which tea and milk are near. */
  const WATER = 1000;
  /** Shares of the time at which the whole stream is there and at which it grows thin. */
  const [FULL, THINS] = [0.2, 0.8] as const;

  /** The pitcher `pitcher`, as full as it is when it runs over its lip at a tilt of 70 degrees. The stream ends some metres below the lip. */
  export function pitcher({ color, seconds, falls }: IStream): IAutoMovieModelDeclaration {
    return AutoMovieArchetypePourVessel.create({
      location: here(), id: "pitcher", kind: "pitcher", model: "taizeCruche",
      contents: { share: 0.46, color, density: WATER, stream: { flow: POURED / (seconds * THINS), speed: 0.3, falls } },
    });
  }

  /** The cup `cup`, filled by a share before, or empty. */
  export function cup(color: string, share: number = 0): IAutoMovieModelDeclaration {
    return AutoMovieArchetypePourVessel.create({ location: here(), id: "cup", kind: "cup", model: "smartStackable", contents: { share, color, density: WATER } });
  }

  /** The pitcher runs into the cup from an instant on: the act `runs`. */
  export function runs(from: IAutoMovieInstantReference, seconds: number): readonly IAutoMovieStagingStatement[] {
    const pouring = (value: number): readonly [IAutoMovieStagingValue] => [{ of: "pouring", value }];
    return [
      ...runsOut("pitcher", from, seconds, POURED / ROOMS.pitcher), ...runsOut("cup", from, seconds, -POURED / ROOMS.cup),
      AutoMovieMotionPosture.play({
        id: "runs", location: here(), from, body: "pitcher", pace: { type: "eased" },
        keys: [{ when: 0, values: pouring(0) }, { when: FULL * seconds, values: pouring(1) }, { when: THINS * seconds, values: pouring(1) }, { when: seconds, values: pouring(0) }],
      }),
      jointKept("pitcher", "pouring", 0, { from: at("runs/end") }),
    ];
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
