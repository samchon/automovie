import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeVessel } from "../../props/AutoMovieArchetypeVessel";

export namespace AutoMovieArchetypeVesselData {
  /*
   * IKEA's saucepan, read.
   */
  export const SAUCEPAN: string =
    "IKEA 365+ saucepan 2.0 l, 17 cm across, 10 cm high, 35 cm long with its handle (https://www.ikea.com/gb/en/p/ikea-365-saucepan-with-lid-stainless-steel-40484232/)";

  /*
   * IKEA's pot, read.
   */
  export const POT: string =
    "IKEA 365+ pot 5 qt, 9 in across, 6 in high, 12 in long with its handles (https://www.ikea.com/us/en/p/ikea-365-pot-with-lid-stainless-steel-50577914/)";

  /*
   * IKEA's vases: one read, two seen only in search results.
   */
  export const VASE: string =
    "IKEA BERÄKNA vase, 30 cm high and 16 cm across, packed at 1.35 kg (https://www.ikea.com/nl/en/p/beraekna-vase-clear-glass-20406297); TIDVATTEN, 30 cm by 11.5 cm, and OMTÄNKSAM, 30 cm by 15.5 cm, seen only in search results";

  /*
   * What no source read gives.
   */
  export const UNREAD: string =
    "the IKEA pages read give no weight of the pan alone";

  export const WALL: number = 0.005;

  export const GRIP: number = 0.025;

  export const HANDLE: number = 0.18;

  export const COLORS: Readonly<Record<AutoMovieArchetypeVessel.Kind, string>> =
    {
      bowl: "#f2efe8",
      ashtray: "#8fa3ad",
      saucepan: "#b9bcc0",
      stockpot: "#b9bcc0",
      vase: "#a9c8d8",
    };

  export const UNITS: Readonly<
    Record<
      AutoMovieArchetypeVessel.Dimension,
      AutoMovieArchetypeDrawSession.Unit
    >
  > = {
    diameter: "m",
    height: "m",
    mass: "kg",
  };

  export const MODELS: typeof AutoMovieArchetypeVessel.MODELS = {
    bowl: {
      ikea365: { diameter: 0.16, height: 0.07, mass: 0.44 },
      sunnyDay18: { diameter: 0.166, height: 0.079, mass: 0.477 },
      sunnyDayCereal: { diameter: 0.122, height: 0.08, mass: 0.3 },
    },
    ashtray: {
      nachtmann: { diameter: 0.1, height: 0.03, mass: 0.258 },
      harris: { diameter: 0.168, height: 0.035, mass: 1.7 },
    },
  };

  export const BANDS: Readonly<
    Record<
      AutoMovieArchetypeVessel.Kind,
      Readonly<
        Partial<
          Record<AutoMovieArchetypeVessel.Dimension, IAutoMovieArchetypeBand>
        >
      >
    >
  > = {
    bowl: {},
    ashtray: {},
    saucepan: {
      diameter: AutoMovieArchetypeBand.metres(0.17, 0.17, SAUCEPAN),
      height: AutoMovieArchetypeBand.metres(0.1, 0.1, SAUCEPAN),
      mass: AutoMovieArchetypeBand.of("kg", 0.8, 1.4, UNREAD, true),
    },
    stockpot: {
      diameter: AutoMovieArchetypeBand.metres(
        9 * AutoMovieArchetypeUnits.INCH,
        9 * AutoMovieArchetypeUnits.INCH,
        POT,
      ),
      height: AutoMovieArchetypeBand.metres(
        6 * AutoMovieArchetypeUnits.INCH,
        6 * AutoMovieArchetypeUnits.INCH,
        POT,
      ),
      mass: AutoMovieArchetypeBand.of("kg", 1.8, 3, UNREAD, true),
    },
    vase: {
      diameter: AutoMovieArchetypeBand.metres(0.115, 0.16, VASE, true),
      height: AutoMovieArchetypeBand.metres(0.3, 0.3, VASE),
      mass: AutoMovieArchetypeBand.of(
        "kg",
        1.35,
        1.35,
        `${VASE}; the packed weight, which the vase alone is lighter than by an amount no page gives`,
        true,
      ),
    },
  };
}
