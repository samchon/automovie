import type { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import type { IAutoMovieArchetypeRecord } from "../../core/IAutoMovieArchetypeRecord";
import { EquineNodding } from "../../internal/equine-body-placement/EquineNodding";
import type { IQuadrupedProportionsStance } from "../../internal/quadruped-anatomy/IQuadrupedProportionsStance";
import { QUADRUPED_KINDS } from "../../internal/quadruped-anatomy/QUADRUPED_KINDS";
import { QUADRUPED_SPECIES } from "../../internal/quadruped-anatomy/QUADRUPED_SPECIES";
import { createQuadrupedArchetype } from "../../internal/quadruped-anatomy/createQuadrupedArchetype";
import { speciesQuadrupedArchetype } from "../../internal/quadruped-anatomy/speciesQuadrupedArchetype";
import { QuadrupedRecord } from "../../internal/quadruped-placement/QuadrupedRecord";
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
import type { AutoMovieArchetypeQuadrupedEquipment } from "./AutoMovieArchetypeQuadrupedEquipment";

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
   * The affordance ids of every kind, each kind building its own subset: the
   * equids' tack contacts, documented on `AutoMovieArchetypeEquine.Affordance`,
   * and the other kinds' equipment contacts, documented on
   * `AutoMovieArchetypeQuadrupedEquipment.Affordance`.
   */
  export type Affordance =
    | AutoMovieArchetypeEquine.Affordance
    | AutoMovieArchetypeQuadrupedEquipment.Affordance;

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

  /** A species: what the shared body reads for an animal of its kind. */
  export interface ISpecies {
    /**
     * The producer's name, which the animal's `archetype` carries and refusals
     * name.
     */
    archetype: string;

    /** Neutral standing directions of the limbs, degrees. */
    stance: Readonly<IQuadrupedProportionsStance>;

    /**
     * What each foot stands on, the kind of its effector in the animal's entity
     * (`AutoMovieArchetypeQuadrupedEntity.of`): `hoof` for an ungulate walking
     * on its hooves, `paw` for an animal walking on its digits' pads.
     */
    foot: "hoof" | "paw";

    /**
     * The part ids the common neck nod carries, the neck and head themselves
     * among them, and tack that need not exist on every animal; only the parts
     * an animal has are carried.
     */
    nodding: readonly string[];

    /**
     * The nodding part ids the head itself carries, such as ears, horns,
     * antlers and a bridle: where the head turns on the neck (a rest's fold,
     * an expression, attention), they turn with the head, and the other
     * nodding accessories, such as a collar, a lead or a yoke, stay on the
     * neck. Every id must also be nodding; none when absent.
     */
    headed?: readonly string[];

    /**
     * The part ids the hindquarters carry, such as an equid harness's crupper,
     * breeching and hip straps: where the hindquarters turn on the trunk, they
     * turn with them. They need not exist on every animal. None may be a bone
     * or nodding; none when absent.
     */
    quartered?: readonly string[];

    /**
     * The contact ids the common neck nod carries; they need not exist on every
     * animal. A contact left out keeps the trunk's carriage, as an equid's held
     * reins do.
     */
    noddingContacts?: readonly string[];

    /**
     * The nodding contact ids the head itself carries, such as a roper's head
     * and horns targets: where the head turns on the neck, they turn with the
     * head, and the other nodding contacts, such as a lead's or a yoke's, stay
     * on the neck. Every id must also be a nodding contact; none when absent.
     */
    headedContacts?: readonly string[];
  }

  /**
   * Equid head-carried vocabulary: neck, head, bridle and the optional
   * nostrils. The ear plates, the jaw and the upper lip are bones of their own,
   * hung from the head (`AutoMovieArchetypeQuadrupedBody.FACE`).
   */
  export const BRIDLED: readonly string[] = EquineNodding;

  /**
   * Each kind's species. Every equid stands at the horse's angles
   * (`AutoMovieArchetypeHorse.STANCE`); no pony's, donkey's or mule's were
   * found.
   */
  export const SPECIES: Readonly<Record<Kind, ISpecies>> =
    QUADRUPED_SPECIES;

  /**
   * What a quadruped's producer publishes with it
   * (`AutoMovieArchetype.record`): its species, and its barrel, which its trunk
   * and hindquarters are generated from.
   */
  export interface IRecord {
    /** The record's kind. */
    kind: "quadruped";

    /** The animal's own species: its stance and carriage vocabulary. */
    species: ISpecies;

    /** The barrel its trunk and hindquarters are generated from, at rest. */
    barrel: AutoMovieArchetypeQuadrupedBody.IBarrel;
  }

  /**
   * The record a quadruped's producer published with it.
   *
   * @param animal The animal, at rest or posed.
   * @returns Its record.
   * @throws {IAutoMovieArchetypeError} When the animal is no quadruped's.
   */
  export function record(animal: ISpeciesAnimal): IRecord {
    return QuadrupedRecord(animal);
  }

  /**
   * The species of an animal, as its producer published it.
   *
   * @param animal The animal.
   * @returns Its species.
   * @throws {IAutoMovieArchetypeError} When the animal is no quadruped's.
   */
  export function species(animal: ISpeciesAnimal): ISpecies {
    return speciesQuadrupedArchetype(animal);
  }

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
      AutoMovieArchetypeQuadrupedEquipment.Affordance,
      AutoMovieArchetypeQuadrupedBody.Dimension
    >;

    /** The ox's producer. */
    ox: (
      params: AutoMovieArchetypeOx.IParams,
      seed?: number,
    ) => AutoMovieArchetype.IConstruction<
      AutoMovieArchetypeQuadrupedEquipment.Affordance,
      AutoMovieArchetypeQuadrupedBody.Dimension
    >;

    /** The camel's producer. */
    camel: (
      params: AutoMovieArchetypeCamel.IParams,
      seed?: number,
    ) => AutoMovieArchetype.IConstruction<
      AutoMovieArchetypeQuadrupedEquipment.Affordance,
      AutoMovieArchetypeQuadrupedBody.Dimension
    >;

    /** The deer's producer. */
    deer: (
      params?: AutoMovieArchetypeDeer.IParams,
      seed?: number,
    ) => AutoMovieArchetype.IConstruction<
      AutoMovieArchetypeQuadrupedEquipment.Affordance,
      AutoMovieArchetypeQuadrupedBody.Dimension
    >;
  }

  /** The `animal` argument of `record` and `species`. */
  export interface ISpeciesAnimal {
    /** The producer's name the animal carries. */
    archetype: string;

    /** The record its producer published, a quadruped's for a quadruped. */
    record?: IAutoMovieArchetypeRecord;
  }
}
