import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeMachine } from "../../architecture/AutoMovieArchetypeMachine";
import { ServiceCabinetData } from "./ServiceCabinetData";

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
      ServiceCabinetData.MERCHANT,
    ),
    depth: AutoMovieArchetypeBand.metres(
      0.813,
      0.813,
      ServiceCabinetData.MERCHANT,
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
      `${ServiceCabinetData.NCR}: the fascia`,
    ),
    height: AutoMovieArchetypeBand.metres(
      1.575,
      1.575,
      ServiceCabinetData.NCR,
    ),
    depth: AutoMovieArchetypeBand.metres(0.8, 0.8, ServiceCabinetData.NCR),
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
      `${ServiceCabinetData.STRADA}: the body`,
    ),
    height: AutoMovieArchetypeBand.metres(
      1.488,
      1.488,
      `${ServiceCabinetData.STRADA}: the body`,
    ),
    depth: AutoMovieArchetypeBand.metres(
      0.328,
      0.328,
      `${ServiceCabinetData.STRADA}: the body`,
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
