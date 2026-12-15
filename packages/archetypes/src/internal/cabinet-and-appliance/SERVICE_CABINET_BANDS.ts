import type { AutoMovieArchetypeMachine } from "../../architecture/interior/AutoMovieArchetypeMachine";
import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import { SERVICE_CABINET_MERCHANT } from "./SERVICE_CABINET_MERCHANT";
import { SERVICE_CABINET_NCR } from "./SERVICE_CABINET_NCR";
import { SERVICE_CABINET_STRADA } from "./SERVICE_CABINET_STRADA";

/**
 * The band of each free dimension, by kind.
 */
export const SERVICE_CABINET_BANDS: Readonly<
  Record<
    AutoMovieArchetypeMachine.Kind,
    Readonly<
      Partial<
        Record<AutoMovieArchetypeMachine.Dimension, IAutoMovieArchetypeBand>
      >
    >
  >
> = {
  vendingMachine: {
    height: AutoMovieArchetypeBand.metres(
      1.83,
      1.83,
      SERVICE_CABINET_MERCHANT,
    ),
    depth: AutoMovieArchetypeBand.metres(
      0.813,
      0.813,
      SERVICE_CABINET_MERCHANT,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      250,
      350,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  },
  atm: {
    width: AutoMovieArchetypeBand.metres(
      0.77,
      0.77,
      `${SERVICE_CABINET_NCR}: the fascia`,
    ),
    height: AutoMovieArchetypeBand.metres(
      1.575,
      1.575,
      SERVICE_CABINET_NCR,
    ),
    depth: AutoMovieArchetypeBand.metres(0.8, 0.8, SERVICE_CABINET_NCR),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      250,
      400,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  },
  payStation: {
    width: AutoMovieArchetypeBand.metres(
      0.29,
      0.29,
      `${SERVICE_CABINET_STRADA}: the body`,
    ),
    height: AutoMovieArchetypeBand.metres(
      1.488,
      1.488,
      `${SERVICE_CABINET_STRADA}: the body`,
    ),
    depth: AutoMovieArchetypeBand.metres(
      0.328,
      0.328,
      `${SERVICE_CABINET_STRADA}: the body`,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      60,
      90,
      AutoMovieArchetypeBand.TYPICAL_MASS,
      true,
    ),
  },
};
