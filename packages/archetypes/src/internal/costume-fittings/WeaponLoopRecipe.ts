import { AutoMovieArchetypeBand } from "../../core/AutoMovieArchetypeBand";
import type { AutoMovieArchetypeDrawSession } from "../../core/AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import type { IAutoMovieArchetypeBand } from "../../core/IAutoMovieArchetypeBand";
import type { AutoMovieArchetypeWeaponLoop } from "../../weapons/AutoMovieArchetypeWeaponLoop";

/*
 * The recipe values AutoMovieArchetypeWeaponLoop publishes. Its builders read them here, so
 * no builder imports the owner that imports it.
 */
/** Every kind, for a caller that reads one at run time. */
const KINDS: readonly AutoMovieArchetypeWeaponLoop.Kind[] = [
  "belt",
  "back",
];

/** The strap's length, metres, by kind: estimates. */
const STRAP: Readonly<
  Record<AutoMovieArchetypeWeaponLoop.Kind, number>
> = {
  belt: 0.08,
  back: 0.2,
};

/** Each dimension's unit, which its band and any model's figure for it share. */
const UNITS: Readonly<
  Record<
    AutoMovieArchetypeWeaponLoop.Dimension,
    AutoMovieArchetypeDrawSession.Unit
  >
> = {
  aperture: "m",
  length: "m",
  mass: "kg",
};

/**
 * Each kind's rings whole, the default first, by their opening inside:
 * Safariland 692S 35 mm
 * (https://varusteleka.com/en-us/products/safariland-model-692s-baton-ring-unissued),
 * Rothco 1.5 in
 * (https://rothco.com/product/rothco-two-ring-baton-flashlight-holder) and
 * High Speed Gear 1.5 in
 * (https://www.highspeedgear.com/products/duty-baton-ring-holder); a back
 * sleeve has none.
 */
const MODELS: Readonly<{
  [K in AutoMovieArchetypeWeaponLoop.Kind]?: Readonly<
    Record<
      AutoMovieArchetypeWeaponLoop.IKindModels[K],
      Readonly<
        Partial<Record<AutoMovieArchetypeWeaponLoop.Dimension, number>>
      >
    >
  >;
}> = {
  belt: {
    safariland692s: { aperture: 0.035 },
    rothco: { aperture: 1.5 * AutoMovieArchetypeUnits.INCH },
    highSpeedGear: { aperture: 1.5 * AutoMovieArchetypeUnits.INCH },
  },
};

/** The band of each free dimension a ring leaves, by kind. */
const BANDS: Readonly<
  Record<
    AutoMovieArchetypeWeaponLoop.Kind,
    Readonly<
      Partial<
        Record<
          AutoMovieArchetypeWeaponLoop.Dimension,
          IAutoMovieArchetypeBand
        >
      >
    >
  >
> = {
  belt: {
    length: AutoMovieArchetypeBand.metres(
      0.025,
      0.04,
      "a ring's depth; the rings' pages read do not give it",
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.05,
      0.12,
      "the rings' pages read give no weight",
      true,
    ),
  },
  back: {
    aperture: AutoMovieArchetypeBand.metres(
      0.075,
      0.09,
      "wider than a bat's barrel, at most 2.61 in across by the Official Baseball Rules 2024, 3.02(a); no bat sleeve's size was found",
      true,
    ),
    length: AutoMovieArchetypeBand.metres(
      0.25,
      0.35,
      "a sleeve holding a bat's barrel; no bat sleeve's size was found",
      true,
    ),
    mass: AutoMovieArchetypeBand.of(
      "kg",
      0.2,
      0.5,
      "no bat sleeve's weight was found",
      true,
    ),
  },
};

export const WeaponLoopRecipe = {
  KINDS,
  STRAP,
  UNITS,
  MODELS,
  BANDS,
} as const;
