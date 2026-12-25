import type { AutoMovieArchetypeCricketWicket } from "../../models/sport/field/AutoMovieArchetypeCricketWicket";

/**
 * What a wicket measures where neither the Law nor its author says it, metres.
 *
 * The stumps are as thick as the Law lets them be
 * (`CRICKET_WICKET_SOURCE`). It says that the tops are domed and grooved and
 * gives neither size, so the depth of the groove is estimated, and so are the
 * thicknesses of a bail's barrel and spigots.
 */
export const CRICKET_WICKET_REFERENCE = {
  diameter: 0.0381,
  barrelDiameter: 0.018,
  spigotDiameter: 0.008,
  groove: 0.006,
} as const satisfies Readonly<
  Partial<Record<AutoMovieArchetypeCricketWicket.Dimension, number>>
>;
