import { AutoMovieArchetype } from "../core/AutoMovieArchetype";
import { AutoMovieArchetypeBand } from "../core/AutoMovieArchetypeBand";
import { AutoMovieArchetypeDrawSession } from "../core/AutoMovieArchetypeDrawSession";
import type { IAutoMovieArchetypeBand } from "../core/IAutoMovieArchetypeBand";

import { POLEARM_LANCE_HEADS_SOURCE } from "../internal/stage-prop-geometry/POLEARM_LANCE_HEADS_SOURCE";
import { POLEARM_LANCE_HEAD_SOURCE } from "../internal/stage-prop-geometry/POLEARM_LANCE_HEAD_SOURCE";
import { POLEARM_LANCE_SOURCE } from "../internal/stage-prop-geometry/POLEARM_LANCE_SOURCE";
import { POLEARM_POWER_SOURCE } from "../internal/stage-prop-geometry/POLEARM_POWER_SOURCE";
import { POLEARM_SOCKETS_SOURCE } from "../internal/stage-prop-geometry/POLEARM_SOCKETS_SOURCE";
import { POLEARM_SPEAR_MASS_SOURCE } from "../internal/stage-prop-geometry/POLEARM_SPEAR_MASS_SOURCE";
import { POLEARM_SPEAR_SOURCE } from "../internal/stage-prop-geometry/POLEARM_SPEAR_SOURCE";
import { POLEARM_STAFF_SOURCE } from "../internal/stage-prop-geometry/POLEARM_STAFF_SOURCE";
import { createPolearmArchetype } from "../internal/stage-prop-geometry/createPolearmArchetype";

/** Constructs the polearm archetype from its recipe. */
export namespace AutoMovieArchetypePolearm {
  /**
   * A weapon on a long shaft: a staff or a spear held in two hands, or a
   * cavalry lance couched in one.
   *
   * It stands along `+Y` from its butt at the origin. The `shaft` is one bar
   * the two hands share, so the hands' spacing and their sliding along it are
   * the wielding act's choice of sites. A spear and a lance carry a flat head
   * above the shaft, its edges toward `+Z` and `-Z`; `length` is the shaft
   * alone and `headLength` the head above it. `tip` is the upper end, the way a
   * thrust goes, and `butt` the lower. A lance also declares `grip`, the sling
   * at the shaft's midpoint where the one hand holds it; the steel head puts
   * the balance ahead of it, so a couched lance's point is carried forward of
   * the hand. A thrown spear is `AutoMovieArchetypeJavelin`'s.
   *
   * @param params The kind, a spear's head and any dimension the author fixes.
   * @param seed The seed that picks the head left free and draws every
   *   dimension left free inside its band; absent, the first head and the
   *   middle of each band.
   * @throws {AutoMovieArchetypeRefusal} For a head not of the kind, a fixed
   *   dimension outside its band or one the head gives, or a head length fixed
   *   on a staff, or a lance's shaft length fixed, which its head sets.
   */
  export function create(
    params: AutoMovieArchetypePolearm.IParams,
    seed?: number,
  ): AutoMovieArchetype<
    AutoMovieArchetypePolearm.Affordance,
    AutoMovieArchetypePolearm.Dimension
  > {
    return createPolearmArchetype(params, seed);
  }

  /**
   * The kinds of polearm: a plain `staff`, a `spear` with a catalogued head and
   * a `lance`.
   */
  export type Kind = "staff" | "spear" | "lance";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = ["staff", "spear", "lance"];

  /**
   * A head's thickness as a share of its read width: a construction proportion
   * that no act reads, since the head's read mass, not its volume, places the
   * balance.
   */
  export const HEAD_THICKNESS: number = 0.25;

  /**
   * The read lance's overall length, metres: the Pattern 1894's 2.76 m (Royal
   * Armouries).
   */
  export const LANCE_LENGTH: number = 2.76;

  /**
   * The read model names each kind selects from in `MODELS`, `never` for a kind
   * without read models.
   */
  export interface IKindModels {
    /** None: a staff has no read models. */
    staff: never;

    /** Met 1989.220 and Museum Wales' medieval iron spearhead. */
    spear: "met1989" | "walesIron";

    /** None: the lance has no read models. */
    lance: never;
  }

  /**
   * The catalogued spearheads that state their weight, a spear's only:
   * `met1989`, the Met's 1989.220, and `walesIron`, Museum Wales' medieval iron
   * head.
   */
  export type Model = IKindModels[Kind];

  /**
   * Each kind's heads whole, the default first, each as its record states it:
   *
   * - Met 1989.220, European ca. 800-1000: L. 54 cm, W. 4.8 cm, 444 g
   *   (https://collectionapi.metmuseum.org/public/collection/v1/objects/24939).
   * - Museum Wales, medieval iron spearhead: 362 mm long, 33.3 mm wide, 141.7 g
   *   (https://museum.wales/collections/online/object/4042a243-29ff-3c1d-803d-7c2dda0d54d6).
   *
   * The head's mass places the spear's balance, so a head whose record states
   * no weight is not a model: Museum Wales' socketed medieval head, its
   * Segontium and its Loughor Roman heads. No volume model of a head derives
   * it: a lozenge blade with its section's thickness a quarter of its width
   * gives the Met head's blade 287 g against the whole head's read 444 g and
   * the Wales head 131 g against its 141.7 g, and no weighed record gives the
   * socket that would close the gap.
   */
  export const MODELS: Readonly<{
    [K in Kind]?: Readonly<
      Record<IKindModels[K], Readonly<Partial<Record<Dimension, number>>>>
    >;
  }> = {
    spear: {
      met1989: { headLength: 0.54, headWidth: 0.048, headMass: 0.444 },
      walesIron: { headLength: 0.362, headWidth: 0.0333, headMass: 0.1417 },
    },
  };

  /**
   * The affordance ids:
   *
   * - `shaft`: the shaft as one bar for both hands, taken from the `-Z` side, its
   *   length along `+Y`.
   * - `tip`: the upper end, a spear's point, facing up along the weapon.
   * - `butt`: the lower end, facing down.
   * - `grip`: a lance's sling at the shaft's midpoint, taken from the `-Z` side.
   */
  export type Affordance = "shaft" | "tip" | "butt" | "grip";

  /**
   * The free dimensions, metres unless stated:
   *
   * - `length`: the shaft; a lance's is its overall length less its head.
   * - `headLength`: a spear's or a lance's head above the shaft.
   * - `headWidth`: the head's blade across, edge to edge.
   * - `headMass`: the head's mass, kilograms, its share of the whole placing the
   *   balance.
   * - `diameter`: the shaft's thickness.
   * - `mass`: kilograms.
   */
  export type Dimension =
    | "length"
    | "headLength"
    | "headWidth"
    | "headMass"
    | "diameter"
    | "mass";

  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<
    Record<Dimension, AutoMovieArchetypeDrawSession.Unit>
  > = {
    length: "m",
    headLength: "m",
    headWidth: "m",
    headMass: "kg",
    diameter: "m",
    mass: "kg",
  };

  /**
   * The parameters: the kind, a spear's head, and any free dimension fixed to a
   * value inside its band.
   */
  export type IParams = {
    [K in Kind]: IKindParams<K>;
  }[Kind];

  /** One kind's parameters, offering only the models that kind reads. */
  export interface IKindParams<K extends Kind> extends Partial<
    Record<Dimension, number>
  > {
    /** Which polearm. */
    kind: K;

    /**
     * Which catalogued spearhead a spear carries; picked from the seed when
     * absent. A staff and a lance have none.
     */
    model?: IKindModels[K];

    /** The model's id, unique in a scene; `polearm` when absent. */
    id?: string;
  }

  /** The band of each free dimension a head leaves, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieArchetypeBand>>>>
  > = {
    staff: {
      length: AutoMovieArchetypeBand.metres(
        1.8,
        2.7,
        POLEARM_STAFF_SOURCE,
        true,
      ),
      diameter: AutoMovieArchetypeBand.metres(
        0.03,
        0.035,
        "a staff's thickness, not read at a source",
        true,
      ),
      mass: AutoMovieArchetypeBand.of(
        "kg",
        1,
        1.8,
        "an ash staff of these sizes at about 700 kg per cubic metre, not read at a source",
        true,
      ),
    },
    spear: {
      length: AutoMovieArchetypeBand.metres(
        2,
        3,
        POLEARM_SPEAR_SOURCE,
        true,
      ),
      diameter: AutoMovieArchetypeBand.metres(
        0.016,
        0.0235,
        POLEARM_SOCKETS_SOURCE,
        true,
      ),
      mass: AutoMovieArchetypeBand.of(
        "kg",
        1.8144,
        2.5798,
        POLEARM_SPEAR_MASS_SOURCE,
      ),
    },
    lance: {
      headLength: AutoMovieArchetypeBand.metres(
        0.207,
        0.277,
        POLEARM_LANCE_HEADS_SOURCE,
        true,
      ),
      headWidth: AutoMovieArchetypeBand.metres(
        0.015,
        0.015,
        `${POLEARM_LANCE_HEAD_SOURCE}, applied to the Pattern 1894`,
        true,
      ),
      headMass: AutoMovieArchetypeBand.of(
        "kg",
        0.18,
        0.18,
        `${POLEARM_LANCE_HEAD_SOURCE}, applied to the Pattern 1894`,
        true,
      ),
      diameter: AutoMovieArchetypeBand.metres(
        0.03,
        0.04,
        POLEARM_POWER_SOURCE,
        true,
      ),
      mass: AutoMovieArchetypeBand.of(
        "kg",
        2.19,
        2.19,
        POLEARM_LANCE_SOURCE,
      ),
    },
  };
}
