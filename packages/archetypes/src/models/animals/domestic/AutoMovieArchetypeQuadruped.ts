import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
} from "@automovie/interface";

import { QUADRUPED_KINDS } from "../../../internal/quadruped-anatomy/QUADRUPED_KINDS";
import type { CreateCohortQuadrupedAffordance } from "../../../internal/quadruped-placement/CreateCohortQuadrupedAffordance";
import { AutoMovieArchetypeEquid } from "../equid/AutoMovieArchetypeEquid";
import { AutoMovieArchetypeHorse } from "../equid/AutoMovieArchetypeHorse";
import { AutoMovieArchetypePony } from "../equid/AutoMovieArchetypePony";
import { AutoMovieArchetypeCamel } from "../wildlife/AutoMovieArchetypeCamel";
import { AutoMovieArchetypeDeer } from "../wildlife/AutoMovieArchetypeDeer";
import { AutoMovieArchetypeCat } from "./AutoMovieArchetypeCat";
import { AutoMovieArchetypeDog } from "./AutoMovieArchetypeDog";
import { AutoMovieArchetypeDonkey } from "./AutoMovieArchetypeDonkey";
import { AutoMovieArchetypeMule } from "./AutoMovieArchetypeMule";
import { AutoMovieArchetypeOx } from "./AutoMovieArchetypeOx";
import { declareQuadrupedDispatchPart } from "../../../internal/animal-parts/declareQuadrupedDispatchPart";

/** Four-legged animals of every kind, over one shared body. */
export namespace AutoMovieArchetypeQuadruped {
  /**
   * A four-legged animal of a kind, with its kind's tack. Every kind shares one
   * body of the horse's bone vocabulary (`AutoMovieArchetypeQuadrupedBody`) and
   * differs from the others only by its species' data, its proportions and its
   * tack.
   *
   * A `dog` is a coarse Husky cohort with a required authored mass and an
   * optional collar, and a `cat` a bare adult domestic cat. Ox, camel and Boso
   * sika are coarse cohort references with identifying parts and optional
   * equipment. Fixed cohort means state no population variation. Each of the
   * five becomes another breed, age or individual by its `build`.
   *
   * @param params The kind, and the kind's own parameters.
   * @param seed The seed for free dimensions.
   * @returns The selected animal declaration.
   */
  export function create(
    params: AutoMovieArchetypeQuadruped.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<Affordance> {
    const { kind, location, id } = params;
    switch (params.kind) {
      case "horse":
        return PRODUCERS.horse(params, seed);
      case "pony":
        return PRODUCERS.pony(params, seed);
      case "donkey":
        return PRODUCERS.donkey(params, seed);
      case "mule":
        return PRODUCERS.mule(params, seed);
      case "dog":
        return PRODUCERS.dog(params, seed);
      case "cat":
        return PRODUCERS.cat(params, seed);
      case "ox":
        return PRODUCERS.ox(params, seed);
      case "camel":
        return PRODUCERS.camel(params, seed);
      case "deer":
        return PRODUCERS.deer(params, seed);
    }
    // Untyped callers can name an unknown species. Keep the supplied choice
    // and all admissible alternatives for the compiler to diagnose.
    return {
      type: "model",
      location,
      id: id ?? "quadruped",
      name: "quadruped",
      draw: {
        family: "quadruped",
        units: {},
        seed,
        choices: {
          kind: {
            value: kind,
            options: Object.fromEntries(KINDS.map((key) => [key, {}])),
          },
        },
      },
      parts: [],
      physics: null,
    };
  }
  /**
   * The animal species `create` builds, each by its own producer.
   *
   * - `horse`, `pony`, `donkey` and `mule`: the equids, which share the horse
   *   tack contract (`EQUIDS`).
   * - `dog`: a coarse Husky cohort prototype with an optional collar.
   * - `cat`: a bare adult domestic cat.
   * - `ox`: a coarse cohort ox with optional equipment.
   * - `camel`: a camel with one hump or the author's own, and optional equipment.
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
   * `AutoMovieArchetypeEquid.Affordance`, the other kinds' equipment
   * contacts, documented on `AutoMovieArchetypeQuadrupedEquipment.Affordance`,
   * and the ox's own, documented on `AutoMovieArchetypeOx.Affordance`.
   */
  export type Affordance =
    | AutoMovieArchetypeEquid.Affordance
    | AutoMovieArchetypeOx.Affordance
    | CreateCohortQuadrupedAffordance;

  /** Each species retains its own required measurements. */
  export type IParams =
    | ({ kind: "horse" } & AutoMovieArchetypeHorse.IParams)
    | ({ kind: "pony" } & AutoMovieArchetypePony.IParams)
    | ({ kind: "donkey" } & AutoMovieArchetypeDonkey.IParams)
    | ({ kind: "mule" } & AutoMovieArchetypeMule.IParams)
    | ({ kind: "dog" } & AutoMovieArchetypeDog.IParams)
    | ({ kind: "cat" } & AutoMovieArchetypeCat.IParams)
    | ({ kind: "ox" } & AutoMovieArchetypeOx.IParams)
    | ({ kind: "camel" } & AutoMovieArchetypeCamel.IParams)
    | ({ kind: "deer" } & AutoMovieArchetypeDeer.IParams);

  export const PRODUCERS = {
    horse: AutoMovieArchetypeHorse.create,
    pony: AutoMovieArchetypePony.create,
    donkey: AutoMovieArchetypeDonkey.create,
    mule: AutoMovieArchetypeMule.create,
    dog: AutoMovieArchetypeDog.create,
    cat: AutoMovieArchetypeCat.create,
    ox: AutoMovieArchetypeOx.create,
    camel: AutoMovieArchetypeCamel.create,
    deer: AutoMovieArchetypeDeer.create,
  } as const;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;

  /** A kind with what its author may state of that kind as one part. */
  export type IPartParams =
    | ({ readonly kind: "horse" } & AutoMovieArchetypeHorse.IPartParams)
    | ({ readonly kind: "pony" } & AutoMovieArchetypePony.IPartParams)
    | ({ readonly kind: "donkey" } & AutoMovieArchetypeDonkey.IPartParams)
    | ({ readonly kind: "mule" } & AutoMovieArchetypeMule.IPartParams)
    | ({ readonly kind: "dog" } & AutoMovieArchetypeDog.IPartParams)
    | ({ readonly kind: "cat" } & AutoMovieArchetypeCat.IPartParams)
    | ({ readonly kind: "ox" } & AutoMovieArchetypeOx.IPartParams)
    | ({ readonly kind: "camel" } & AutoMovieArchetypeCamel.IPartParams)
    | ({ readonly kind: "deer" } & AutoMovieArchetypeDeer.IPartParams);

  /** Declare an animal of a kind as one part, as that kind's own `part` does. */
  export function part(params: IPartParams): IAutoMoviePartAssembly {
    return declareQuadrupedDispatchPart(params);
  }
}
