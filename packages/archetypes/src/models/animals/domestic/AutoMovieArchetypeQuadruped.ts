import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { QUADRUPED_KINDS } from "../../../internal/quadruped-anatomy/QUADRUPED_KINDS";
import { createQuadrupedArchetype } from "../../../internal/quadruped-anatomy/createQuadrupedArchetype";
import type { CreateCohortQuadrupedAffordance } from "../../../internal/quadruped-placement/CreateCohortQuadrupedAffordance";
import { AutoMovieArchetypeEquine } from "../equine/AutoMovieArchetypeEquine";
import { AutoMovieArchetypeHorse } from "../equine/AutoMovieArchetypeHorse";
import { AutoMovieArchetypePony } from "../equine/AutoMovieArchetypePony";
import { AutoMovieArchetypeCamel } from "../wildlife/AutoMovieArchetypeCamel";
import { AutoMovieArchetypeDeer } from "../wildlife/AutoMovieArchetypeDeer";
import { AutoMovieArchetypeCat } from "./AutoMovieArchetypeCat";
import { AutoMovieArchetypeDog } from "./AutoMovieArchetypeDog";
import { AutoMovieArchetypeDonkey } from "./AutoMovieArchetypeDonkey";
import { AutoMovieArchetypeMule } from "./AutoMovieArchetypeMule";
import { AutoMovieArchetypeOx } from "./AutoMovieArchetypeOx";
import type { AutoMovieArchetypeQuadrupedBody } from "./AutoMovieArchetypeQuadrupedBody";

/** Four-legged animals of every kind, over one shared body. */
export namespace AutoMovieArchetypeQuadruped {
  /**
   * A four-legged animal of a kind, with its kind's tack. Every kind shares one
   * body of the horse's bone vocabulary (`AutoMovieArchetypeQuadrupedBody`) and
   * differs from the others only by its species' data, its proportions and its
   * tack.
   *
   * A `dog` is a coarse Husky cohort with a required authored mass and an
   * optional collar, and a `cat` a bare adult domestic cat. Ox, single-hump
   * camel and Boso sika are coarse cohort references with identifying parts and
   * optional equipment. Fixed cohort means state no population variation.
   *
   * @param params The kind, and the kind's own parameters.
   * @param seed Draws within each free dimension's band. Omit for midpoints.
   * @returns The selected animal or the construction findings from its producer.
   */
  export function create(
    params: AutoMovieArchetypeQuadruped.IParams,
    seed?: number,
  ): AutoMovieArchetype.IConstruction<
    AutoMovieArchetypeQuadruped.Affordance,
    AutoMovieArchetypeQuadruped.Dimension
  > {
    return createQuadrupedArchetype(params, seed);
  }
  /**
   * The animal species `create` builds, each by its own producer.
   *
   * - `horse`, `pony`, `donkey` and `mule`: the equids, which share the horse
   *   tack contract (`EQUIDS`).
   * - `dog`: a coarse Husky cohort prototype with an optional collar.
   * - `cat`: a bare adult domestic cat.
   * - `ox`: a coarse cohort ox with optional equipment.
   * - `camel`: a single-hump camel with optional equipment.
   * - `deer`: a Boso sika deer.
   */
  export type Kind =
    | "horse"
    | "pony"
    | "donkey"
    | "mule"
    | "dog"
    | "cat"
    | "ox"
    | "camel"
    | "deer";

  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = QUADRUPED_KINDS;

  /** The four existing equids, which share the horse tack contract. */
  export const EQUIDS: readonly ("horse" | "pony" | "donkey" | "mule")[] = [
    "horse",
    "pony",
    "donkey",
    "mule",
  ];

  /**
   * The joint and site ids of every kind, each kind building its own subset:
   * the joints under their bones' ids, the equids' tack contacts, documented on
   * `AutoMovieArchetypeEquine.Affordance`, and the other kinds' equipment
   * contacts, documented on `AutoMovieArchetypeQuadrupedEquipment.Affordance`.
   */
  export type Affordance =
    | AutoMovieArchetypeEquine.Affordance
    | CreateCohortQuadrupedAffordance;

  /**
   * The free dimensions of every kind: each kind's own, as its producer lists
   * them.
   */
  export type Dimension = AutoMovieArchetypeEquine.Dimension;

  /** The parameters: the kind, and the kind's own parameters. */
  export type IParams =
    | IHorseParams
    | IPonyParams
    | IDonkeyParams
    | IMuleParams
    | IDogParams
    | ICatParams
    | IOxParams
    | ICamelParams
    | IDeerParams;

  /** Parameters for the horse kind. */
  export interface IHorseParams extends AutoMovieArchetypeHorse.IParams {
    /** The animal kind: `horse`. */
    kind: "horse";
  }

  /** Parameters for the pony kind. */
  export interface IPonyParams extends AutoMovieArchetypePony.IParams {
    /** The animal kind: `pony`. */
    kind: "pony";

    /** A pony takes no sex parameter. */
    sex?: never;
  }

  /** Parameters for the donkey kind. */
  export interface IDonkeyParams extends AutoMovieArchetypeEquine.IParams {
    /** The animal kind: `donkey`. */
    kind: "donkey";

    /** A donkey takes no breed parameter. */
    breed?: never;

    /** A donkey takes no sex parameter. */
    sex?: never;
  }

  /** Parameters for the mule kind. */
  export interface IMuleParams extends AutoMovieArchetypeMule.IParams {
    /** The animal kind: `mule`. */
    kind: "mule";

    /** A mule takes no breed parameter. */
    breed?: never;
  }

  /** Parameters for the dog kind. */
  export interface IDogParams extends AutoMovieArchetypeDog.IParams {
    /** The animal kind: `dog`. */
    kind: "dog";
  }

  /** Parameters for the cat kind. */
  export interface ICatParams extends AutoMovieArchetypeCat.IParams {
    /** The animal kind: `cat`. */
    kind: "cat";
  }

  /** Parameters for the ox kind. */
  export interface IOxParams extends AutoMovieArchetypeOx.IParams {
    /** The animal kind: `ox`. */
    kind: "ox";
  }

  /** Parameters for the camel kind. */
  export interface ICamelParams extends AutoMovieArchetypeCamel.IParams {
    /** The animal kind: `camel`. */
    kind: "camel";
  }

  /** Parameters for the deer kind. */
  export interface IDeerParams extends AutoMovieArchetypeDeer.IParams {
    /** The animal kind: `deer`. */
    kind: "deer";
  }

  /** Each kind's producer. */
  export const PRODUCERS: Readonly<IProducers> = {
    horse: AutoMovieArchetypeHorse.create,
    pony: AutoMovieArchetypePony.create,
    donkey: AutoMovieArchetypeDonkey.create,
    mule: AutoMovieArchetypeMule.create,
    dog: AutoMovieArchetypeDog.create,
    cat: AutoMovieArchetypeCat.create,
    ox: AutoMovieArchetypeOx.create,
    camel: AutoMovieArchetypeCamel.create,
    deer: AutoMovieArchetypeDeer.create,
  };

  /** Each kind's `create` function, the shape of `PRODUCERS`. */
  export interface IProducers {
    /** The horse's producer. */
    horse: (
      params?: AutoMovieArchetypeHorse.IParams,
      seed?: number,
    ) => AutoMovieArchetype.IConstruction<
      AutoMovieArchetypeEquine.Affordance,
      AutoMovieArchetypeEquine.Dimension
    >;

    /** The pony's producer. */
    pony: (
      params?: AutoMovieArchetypePony.IParams,
      seed?: number,
    ) => AutoMovieArchetype.IConstruction<
      AutoMovieArchetypeEquine.Affordance,
      AutoMovieArchetypeEquine.Dimension
    >;

    /** The donkey's producer. */
    donkey: (
      params?: AutoMovieArchetypeEquine.IParams,
      seed?: number,
    ) => AutoMovieArchetype.IConstruction<
      AutoMovieArchetypeEquine.Affordance,
      AutoMovieArchetypeEquine.Dimension
    >;

    /** The mule's producer. */
    mule: (
      params?: AutoMovieArchetypeMule.IParams,
      seed?: number,
    ) => AutoMovieArchetype.IConstruction<
      AutoMovieArchetypeEquine.Affordance,
      AutoMovieArchetypeEquine.Dimension
    >;

    /** The dog's producer. */
    dog: (
      params: AutoMovieArchetypeDog.IParams,
      seed?: number,
    ) => AutoMovieArchetype.IConstruction<
      AutoMovieArchetypeDog.Affordance,
      AutoMovieArchetypeQuadrupedBody.Dimension
    >;

    /** The cat's producer. */
    cat: (
      params?: AutoMovieArchetypeCat.IParams,
      seed?: number,
    ) => AutoMovieArchetype.IConstruction<
      AutoMovieArchetypeQuadrupedBody.Bone,
      AutoMovieArchetypeQuadrupedBody.Dimension
    >;

    /** The ox's producer. */
    ox: (
      params: AutoMovieArchetypeOx.IParams,
      seed?: number,
    ) => AutoMovieArchetype.IConstruction<
      CreateCohortQuadrupedAffordance,
      AutoMovieArchetypeQuadrupedBody.Dimension
    >;

    /** The camel's producer. */
    camel: (
      params: AutoMovieArchetypeCamel.IParams,
      seed?: number,
    ) => AutoMovieArchetype.IConstruction<
      CreateCohortQuadrupedAffordance,
      AutoMovieArchetypeQuadrupedBody.Dimension
    >;

    /** The deer's producer. */
    deer: (
      params?: AutoMovieArchetypeDeer.IParams,
      seed?: number,
    ) => AutoMovieArchetype.IConstruction<
      CreateCohortQuadrupedAffordance,
      AutoMovieArchetypeQuadrupedBody.Dimension
    >;
  }
}
