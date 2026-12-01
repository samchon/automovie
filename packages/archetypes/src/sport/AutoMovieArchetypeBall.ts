import type { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import type { IArchetypeDispatch } from "../core/internal/IArchetypeDispatch";
import { AutoMovieArchetypeOvalBall } from "./AutoMovieArchetypeOvalBall";
import { AutoMovieArchetypePuck } from "./AutoMovieArchetypePuck";
import { AutoMovieArchetypeSphericalBall } from "./AutoMovieArchetypeSphericalBall";
import { BallBuild } from "./internal/BallBuild";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import { BallBuildData } from "./internal/BallBuildData";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeUnits } from "../core/AutoMovieArchetypeUnits";
import { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";

/** Constructs the ball archetype from its recipe. */
export namespace AutoMovieArchetypeBall {
  /**
   * Reads a saved ball recipe using its canonical producer.
   *
   * @param params The saved kind, optional identifier and any dimensions or
   *   choices the author supplied.
   * @param seed The seed used by the selected producer.
   * @returns The original model and its contacts.
   * @throws {AutoMovieArchetypeRefusal} When the saved kind, choice or
   *   dimension cannot be realized.
   */
  export function create(
    params: AutoMovieArchetypeBall.IParams,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypeBall.Affordance,
    AutoMovieArchetypeBall.Dimension
  > {
    const kind: AutoMovieArchetypeBall.Kind = params.kind;

    // The stored input can carry any former choice. The selected draw admits only its own profile.
    // Each variant admits the saved parameters with its own draw, so the table
    // holds its producers as dispatch methods.
    const variants: Readonly<
      Record<
        AutoMovieArchetypeBall.Kind,
        IArchetypeDispatch<
          Omit<AutoMovieArchetypeBall.IParams, "kind">,
          AutoMovieArchetype<
            AutoMovieArchetypeBall.Affordance,
            AutoMovieArchetypeBall.Dimension
          >
        >
      >
    > = {
      football: { build: AutoMovieArchetypeSphericalBall.create },
      futsal: { build: AutoMovieArchetypeSphericalBall.create },
      basketball: { build: AutoMovieArchetypeSphericalBall.create },
      volleyball: { build: AutoMovieArchetypeSphericalBall.create },
      handball: { build: AutoMovieArchetypeSphericalBall.create },
      tennis: { build: AutoMovieArchetypeSphericalBall.create },
      tableTennis: { build: AutoMovieArchetypeSphericalBall.create },
      padel: { build: AutoMovieArchetypeSphericalBall.create },
      squash: { build: AutoMovieArchetypeSphericalBall.create },
      baseball: { build: AutoMovieArchetypeSphericalBall.create },
      softball: { build: AutoMovieArchetypeSphericalBall.create },
      golf: { build: AutoMovieArchetypeSphericalBall.create },
      cricket: { build: AutoMovieArchetypeSphericalBall.create },
      bowling: { build: AutoMovieArchetypeSphericalBall.create },
      pool: { build: AutoMovieArchetypeSphericalBall.create },
      rugby: { build: AutoMovieArchetypeOvalBall.create },
      americanFootball: { build: AutoMovieArchetypeOvalBall.create },
      fieldHockey: { build: AutoMovieArchetypeSphericalBall.create },
      lacrosse: { build: AutoMovieArchetypeSphericalBall.create },
      puck: { build: AutoMovieArchetypePuck.create },
    };
    return variants[kind].build(params, seed);
  }

  /**
   * The kinds of ball, by sport, each with its rule's size and mass:
   * `football`, `futsal`, `basketball`, `volleyball`, `handball`, `tennis`,
   * `tableTennis`, `padel`, `squash`, `baseball`, `softball`, `golf`,
   * `cricket`, `bowling`, `pool`, `fieldHockey` and `lacrosse` are spheres
   * (`AutoMovieArchetypeSphericalBall`); `rugby` and `americanFootball` are
   * oval (`AutoMovieArchetypeOvalBall`); `puck` is an ice hockey puck
   * (`AutoMovieArchetypePuck`).
   */
  export type Kind =
    | "football"
    | "futsal"
    | "basketball"
    | "volleyball"
    | "handball"
    | "tennis"
    | "tableTennis"
    | "padel"
    | "squash"
    | "baseball"
    | "softball"
    | "golf"
    | "cricket"
    | "bowling"
    | "pool"
    | "rugby"
    | "americanFootball"
    | "fieldHockey"
    | "lacrosse"
    | "puck";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: typeof BallBuild.KINDS = BallBuild.KINDS;

  /**
   * The diameter above which a ball is taken in two hands, metres: a handball's
   * 0.19 m is still palmed, a football's 0.22 m is not. An estimate, not read
   * at a source.
   */
  export const TWO_HANDS: number = 0.2;

  /** Each kind's flat colour, sRGB. */
  export const COLORS: Readonly<Record<AutoMovieArchetypeBall.Kind, string>> = {
    football: "#f2f2f2",
    futsal: "#f0e7ce",
    basketball: "#d2691e",
    volleyball: "#f5e6a8",
    handball: "#3a7bd5",
    tennis: "#d4e157",
    tableTennis: "#fafafa",
    padel: "#d4e157",
    squash: "#202020",
    baseball: "#f5f5f0",
    softball: "#f0e68c",
    golf: "#fafafa",
    cricket: "#9b1c1c",
    bowling: "#1f3a93",
    pool: "#faf5e8",
    rugby: "#f2efe6",
    americanFootball: "#7a3e1d",
    fieldHockey: "#f5f5ec",
    lacrosse: "#fafafa",
    puck: "#111111",
  };

  /**
   * The affordance ids:
   *
   * - `grip`: the ball as a hand or two take it, at its centre, its height off
   *   the floor the aperture: the diameter, a puck's thickness.
   * - `top`: its highest point, facing up.
   * - `rim`: a puck's radial side surface, with the disc diameter and thickness.
   */
  export type Affordance = "grip" | "top" | "rim";

  /**
   * The free dimensions:
   *
   * - `diameter`: metres; an oval ball's across its middle.
   * - `length`: an oval ball's along its long axis, a puck's thickness, metres.
   * - `mass`: kilograms.
   */
  export type Dimension = "diameter" | "length" | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<AutoMovieArchetypeBall.Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    diameter: "m",
    length: "m",
    mass: "kg",
  };

  /**
   * The parameters: the kind, and any free dimension fixed to a value inside
   * its band.
   */
  export interface IParams extends Partial<Record<Dimension, number>> {
    /** Which ball. */
    kind: Kind;

    /** The model's id, unique in a scene; `ball` when absent. */
    id?: string;
  }

  /** The band of each free dimension, by kind. */
  export const BANDS: Readonly<
    Record<
      AutoMovieArchetypeBall.Kind,
      Readonly<
        Partial<
          Record<AutoMovieArchetypeBall.Dimension, IAutoMovieArchetypeBand>
        >
      >
    >
  > = {
    football: {
      diameter: BallBuildData.round(
        0.68,
        0.7,
        `${BallBuildData.IFAB}: circumference 68 to 70 cm`,
      ),
      mass: BallBuildData.kg(
        0.41,
        0.45,
        `${BallBuildData.IFAB}: 410 to 450 g at the start of the match`,
      ),
    },
    basketball: {
      diameter: BallBuildData.round(
        0.75,
        0.77,
        `${BallBuildData.FIBA}: circumference 750 to 770 mm`,
      ),
      mass: BallBuildData.kg(0.58, 0.62, `${BallBuildData.FIBA}: 580 to 620 g`),
    },
    volleyball: {
      diameter: BallBuildData.round(
        0.65,
        0.67,
        `${BallBuildData.FIVB}: circumference 65 to 67 cm`,
      ),
      mass: BallBuildData.kg(0.26, 0.28, `${BallBuildData.FIVB}: 260 to 280 g`),
    },
    handball: {
      diameter: BallBuildData.round(
        0.58,
        0.6,
        `${BallBuildData.IHF}: circumference 58 to 60 cm`,
      ),
      mass: BallBuildData.kg(
        0.425,
        0.475,
        `${BallBuildData.IHF}: 425 to 475 g`,
      ),
    },
    tennis: {
      diameter: AutoMovieArchetypeBand.metres(
        0.0654,
        0.0686,
        `${BallBuildData.ITF}: size 6.54 to 6.86 cm`,
      ),
      mass: BallBuildData.kg(
        0.056,
        0.0594,
        `${BallBuildData.ITF}: 56.0 to 59.4 g`,
      ),
    },
    baseball: {
      diameter: BallBuildData.round(
        9 * AutoMovieArchetypeUnits.INCH,
        9.25 * AutoMovieArchetypeUnits.INCH,
        `${BallBuildData.OBR}: not less than nine nor more than 9 1/4 in round`,
      ),
      mass: BallBuildData.kg(
        5 * AutoMovieArchetypeUnits.OUNCE,
        5.25 * AutoMovieArchetypeUnits.OUNCE,
        `${BallBuildData.OBR}: not less than five nor more than 5 1/4 oz`,
      ),
    },
    softball: {
      diameter: BallBuildData.round(0.302, 0.308, BallBuildData.WBSC),
      mass: BallBuildData.kg(0.178, 0.1984, BallBuildData.WBSC),
    },
    golf: {
      diameter: AutoMovieArchetypeBand.metres(
        0.04267,
        0.04267,
        `${BallBuildData.RANDA}: not less than 1.680 in (42.67 mm) across, the limit the model takes`,
      ),
      mass: BallBuildData.kg(
        0.045,
        0.04593,
        `${BallBuildData.RANDA}: not greater than 1.620 oz (45.93 g); the rule sets no least weight and no maker's ball weight was read, so the lower end is provisional`,
        true,
      ),
    },
    cricket: {
      diameter: BallBuildData.round(
        0.224,
        0.229,
        `${BallBuildData.MCC}: 22.4 to 22.9 cm round`,
      ),
      mass: BallBuildData.kg(
        0.1559,
        0.163,
        `${BallBuildData.MCC}: 155.9 to 163 g`,
      ),
    },
    bowling: {
      diameter: AutoMovieArchetypeBand.metres(
        8.5 * AutoMovieArchetypeUnits.INCH,
        8.595 * AutoMovieArchetypeUnits.INCH,
        `${BallBuildData.USBC}: 8.500 to 8.595 in in diameter`,
      ),
      mass: BallBuildData.kg(
        16 * AutoMovieArchetypeUnits.POUND,
        16 * AutoMovieArchetypeUnits.POUND,
        `${BallBuildData.USBC}: not exceeding 16.00 lb, with no minimum, the limit the model takes`,
      ),
    },
    rugby: {
      diameter: BallBuildData.round(0.58, 0.62, BallBuildData.RUGBY),
      length: AutoMovieArchetypeBand.metres(0.28, 0.3, BallBuildData.RUGBY),
      mass: BallBuildData.kg(0.41, 0.46, BallBuildData.RUGBY),
    },
    americanFootball: {
      diameter: BallBuildData.round(
        21 * AutoMovieArchetypeUnits.INCH,
        21.25 * AutoMovieArchetypeUnits.INCH,
        BallBuildData.NFL,
      ),
      length: AutoMovieArchetypeBand.metres(
        11 * AutoMovieArchetypeUnits.INCH,
        11.25 * AutoMovieArchetypeUnits.INCH,
        BallBuildData.NFL,
      ),
      mass: BallBuildData.kg(
        14 * AutoMovieArchetypeUnits.OUNCE,
        15 * AutoMovieArchetypeUnits.OUNCE,
        BallBuildData.NFL,
      ),
    },
    futsal: {
      diameter: BallBuildData.round(0.62, 0.64, BallBuildData.FUTSAL),
      mass: BallBuildData.kg(0.4, 0.44, BallBuildData.FUTSAL),
    },
    tableTennis: {
      diameter: AutoMovieArchetypeBand.metres(0.04, 0.04, BallBuildData.ITTF),
      mass: BallBuildData.kg(0.00267, 0.00277, BallBuildData.ITTF_MASS),
    },
    padel: {
      diameter: AutoMovieArchetypeBand.metres(
        0.0635,
        0.0677,
        BallBuildData.FIP,
      ),
      mass: BallBuildData.kg(0.056, 0.0594, BallBuildData.FIP),
    },
    squash: {
      diameter: AutoMovieArchetypeBand.metres(
        0.0395,
        0.0405,
        BallBuildData.WSF,
      ),
      mass: BallBuildData.kg(0.023, 0.025, BallBuildData.WSF),
    },
    pool: {
      diameter: AutoMovieArchetypeBand.metres(
        2.25 * AutoMovieArchetypeUnits.INCH,
        2.255 * AutoMovieArchetypeUnits.INCH,
        BallBuildData.WPA,
      ),
      mass: BallBuildData.kg(
        5.5 * AutoMovieArchetypeUnits.OUNCE,
        6 * AutoMovieArchetypeUnits.OUNCE,
        BallBuildData.WPA,
      ),
    },
    fieldHockey: {
      diameter: BallBuildData.round(0.224, 0.235, BallBuildData.FIH),
      mass: BallBuildData.kg(0.156, 0.163, BallBuildData.FIH),
    },
    lacrosse: {
      diameter: BallBuildData.round(0.197, 0.203, BallBuildData.SIXES),
      mass: BallBuildData.kg(0.14175, 0.14883, BallBuildData.SIXES),
    },
    puck: {
      diameter: AutoMovieArchetypeBand.metres(0.076, 0.076, BallBuildData.PUCK),
      length: AutoMovieArchetypeBand.metres(0.025, 0.025, BallBuildData.PUCK),
      mass: BallBuildData.kg(0.156, 0.17, BallBuildData.PUCK),
    },
  };

  /** Each saved selector's named producer. */
  export interface IProducers {
    /** The named producer for the saved `football` selector. */
    football: typeof AutoMovieArchetypeSphericalBall.create;

    /** The named producer for the saved `futsal` selector. */
    futsal: typeof AutoMovieArchetypeSphericalBall.create;

    /** The named producer for the saved `basketball` selector. */
    basketball: typeof AutoMovieArchetypeSphericalBall.create;

    /** The named producer for the saved `volleyball` selector. */
    volleyball: typeof AutoMovieArchetypeSphericalBall.create;

    /** The named producer for the saved `handball` selector. */
    handball: typeof AutoMovieArchetypeSphericalBall.create;

    /** The named producer for the saved `tennis` selector. */
    tennis: typeof AutoMovieArchetypeSphericalBall.create;

    /** The named producer for the saved `tableTennis` selector. */
    tableTennis: typeof AutoMovieArchetypeSphericalBall.create;

    /** The named producer for the saved `padel` selector. */
    padel: typeof AutoMovieArchetypeSphericalBall.create;

    /** The named producer for the saved `squash` selector. */
    squash: typeof AutoMovieArchetypeSphericalBall.create;

    /** The named producer for the saved `baseball` selector. */
    baseball: typeof AutoMovieArchetypeSphericalBall.create;

    /** The named producer for the saved `softball` selector. */
    softball: typeof AutoMovieArchetypeSphericalBall.create;

    /** The named producer for the saved `golf` selector. */
    golf: typeof AutoMovieArchetypeSphericalBall.create;

    /** The named producer for the saved `cricket` selector. */
    cricket: typeof AutoMovieArchetypeSphericalBall.create;

    /** The named producer for the saved `bowling` selector. */
    bowling: typeof AutoMovieArchetypeSphericalBall.create;

    /** The named producer for the saved `pool` selector. */
    pool: typeof AutoMovieArchetypeSphericalBall.create;

    /** The named producer for the saved `rugby` selector. */
    rugby: typeof AutoMovieArchetypeOvalBall.create;

    /** The named producer for the saved `americanFootball` selector. */
    americanFootball: typeof AutoMovieArchetypeOvalBall.create;

    /** The named producer for the saved `fieldHockey` selector. */
    fieldHockey: typeof AutoMovieArchetypeSphericalBall.create;

    /** The named producer for the saved `lacrosse` selector. */
    lacrosse: typeof AutoMovieArchetypeSphericalBall.create;

    /** The named producer for the saved `puck` selector. */
    puck: typeof AutoMovieArchetypePuck.create;
  }

  /** The canonical producer for each saved kind. */
  export const PRODUCERS: Readonly<IProducers> = {
    football: AutoMovieArchetypeSphericalBall.create,
    futsal: AutoMovieArchetypeSphericalBall.create,
    basketball: AutoMovieArchetypeSphericalBall.create,
    volleyball: AutoMovieArchetypeSphericalBall.create,
    handball: AutoMovieArchetypeSphericalBall.create,
    tennis: AutoMovieArchetypeSphericalBall.create,
    tableTennis: AutoMovieArchetypeSphericalBall.create,
    padel: AutoMovieArchetypeSphericalBall.create,
    squash: AutoMovieArchetypeSphericalBall.create,
    baseball: AutoMovieArchetypeSphericalBall.create,
    softball: AutoMovieArchetypeSphericalBall.create,
    golf: AutoMovieArchetypeSphericalBall.create,
    cricket: AutoMovieArchetypeSphericalBall.create,
    bowling: AutoMovieArchetypeSphericalBall.create,
    pool: AutoMovieArchetypeSphericalBall.create,
    rugby: AutoMovieArchetypeOvalBall.create,
    americanFootball: AutoMovieArchetypeOvalBall.create,
    fieldHockey: AutoMovieArchetypeSphericalBall.create,
    lacrosse: AutoMovieArchetypeSphericalBall.create,
    puck: AutoMovieArchetypePuck.create,
  };
}
