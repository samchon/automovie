import {
  AutoMovieArchetypeBird,
  AutoMovieArchetypeCamel,
  AutoMovieArchetypeCat,
  AutoMovieArchetypeCrab,
  AutoMovieArchetypeDog,
  AutoMovieArchetypeFish,
  AutoMovieArchetypeFrog,
  AutoMovieArchetypeHorse,
  AutoMovieArchetypeInsect,
  AutoMovieArchetypeJellyfish,
  AutoMovieArchetypeMyriapod,
  AutoMovieArchetypeOx,
  AutoMovieArchetypeSnake,
  AutoMovieArchetypeSpider,
  AutoMovieArchetypeSquid,
} from "@automovie/archetypes";
import type { IAutoMovieModelDeclaration, IAutoMovieVector3 } from "@automovie/interface";

import { HORSE_INPUTS } from "../../../internal/test/staging/HORSE_INPUTS";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { STAGE_LOCATION } from "../../../internal/test/staging/STAGE_LOCATION";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { ORIGIN } from "../../../internal/statement/ORIGIN";

/**
 * An animal that stands, lies or swims in a staging, and the length that its moves are shares of.
 *
 * An animal on four legs counts by the height of its trunk, which its own rig says, and any other
 * one by the length that its model declares. So one table of moves serves a horse and its foal.
 */
export function placeBeast(kind: placeBeast.Kind, { id = kind, at = ORIGIN, facing = 0 }: placeBeast.IPlace = {}): placeBeast.IBeast {
  const { declaration, size } = KINDS[kind](id);
  const animal: IPlacedModel = placeModel({ declaration, at, facing });
  return { animal, size: size ?? animal.height };
}
export namespace placeBeast {
  export type Kind = "horse" | "cob" | "foal" | "dog" | "ox" | "camel" | "cat" | "frog" | "crab" | "spider" | "insect" | "myriapod" | "bird" | "fish" | "snake" | "squid" | "jellyfish";

  export interface IPlace {
    /** Its id. That of its kind when absent. */
    readonly id?: string;

    /** The point of the ground below the origin of its model. */
    readonly at?: IAutoMovieVector3;

    /** Degrees to the left. */
    readonly facing?: number;
  }

  export interface IBeast {
    readonly animal: IPlacedModel;

    /** Metres of a share of 1. */
    readonly size: number;
  }
}

/** The declaration, and the length that counts where no height of a trunk does. */
type Declared = (id: string) => { readonly declaration: IAutoMovieModelDeclaration; readonly size?: number };

const KINDS: Readonly<Record<placeBeast.Kind, Declared>> = {
  horse: (id) => ({ declaration: AutoMovieArchetypeHorse.create({ ...HORSE_INPUTS.horse, location: STAGE_LOCATION, id }, 3) }),
  cob: (id) => ({ declaration: AutoMovieArchetypeHorse.create({ ...HORSE_INPUTS.cob, location: STAGE_LOCATION, id }, 3) }),
  foal: (id) => ({ declaration: AutoMovieArchetypeHorse.create({ ...HORSE_INPUTS.foal, location: STAGE_LOCATION, id }, 3) }),
  dog: (id) => ({ declaration: AutoMovieArchetypeDog.create({ ...AutoMovieArchetypeDog.REFERENCE, location: STAGE_LOCATION, id }, 1) }),
  ox: (id) => ({ declaration: AutoMovieArchetypeOx.create({ ...AutoMovieArchetypeOx.REFERENCE, location: STAGE_LOCATION, id }, 1) }),
  camel: (id) => ({ declaration: AutoMovieArchetypeCamel.create({ ...AutoMovieArchetypeCamel.REFERENCE, location: STAGE_LOCATION, id }, 3) }),
  cat: (id) => ({ declaration: AutoMovieArchetypeCat.create({ location: STAGE_LOCATION, id }, 3) }),
  frog: (id) => ({ declaration: AutoMovieArchetypeFrog.create({ ...AutoMovieArchetypeFrog.REFERENCE, location: STAGE_LOCATION, id }), size: AutoMovieArchetypeFrog.REFERENCE.length }),
  crab: (id) => ({ declaration: AutoMovieArchetypeCrab.create({ ...AutoMovieArchetypeCrab.REFERENCE, location: STAGE_LOCATION, id }), size: AutoMovieArchetypeCrab.REFERENCE.width }),
  spider: (id) => ({ declaration: AutoMovieArchetypeSpider.create({ ...AutoMovieArchetypeSpider.REFERENCE, location: STAGE_LOCATION, id }), size: AutoMovieArchetypeSpider.REFERENCE.length }),
  insect: (id) => ({ declaration: AutoMovieArchetypeInsect.create({ location: STAGE_LOCATION, id, sizes: "specimen", ...BEE }), size: BEE.length }),
  myriapod: (id) => ({ declaration: AutoMovieArchetypeMyriapod.create({ ...AutoMovieArchetypeMyriapod.REFERENCE, location: STAGE_LOCATION, id }), size: AutoMovieArchetypeMyriapod.REFERENCE.length }),
  bird: (id) => ({ declaration: AutoMovieArchetypeBird.create({ location: STAGE_LOCATION, id, sizes: "specimen", ...PIGEON }), size: PIGEON.length }),
  fish: (id) => ({ declaration: AutoMovieArchetypeFish.create({ location: STAGE_LOCATION, id, ...TROUT }), size: TROUT.length }),
  snake: (id) => ({ declaration: AutoMovieArchetypeSnake.create({ location: STAGE_LOCATION, id, ...ADDER }), size: ADDER.length }),
  squid: (id) => ({ declaration: AutoMovieArchetypeSquid.create({ location: STAGE_LOCATION, id, ...SQUID }), size: SQUID.mantleLength }),
  jellyfish: (id) => ({ declaration: AutoMovieArchetypeJellyfish.create({ location: STAGE_LOCATION, id, ...JELLYFISH }), size: JELLYFISH.bellDiameter }),
};

/** Chosen sizes. No specimen was measured. */
const BEE = { length: 0.013, mass: 0.0001 } as const;
const PIGEON = { length: 0.33, span: 0.66, mass: 0.35 } as const;
const TROUT = {
  length: 0.3175, peduncle: 0.27,
  sections: [
    { width: 0.012, depth: 0.022 }, { width: 0.025, depth: 0.046 }, { width: 0.038, depth: 0.07 }, { width: 0.034, depth: 0.062 },
    { width: 0.027, depth: 0.049 }, { width: 0.019, depth: 0.037 }, { width: 0.014, depth: 0.025 },
  ],
  caudalSpread: 0.076, dorsalHeight: 0.025, pectoralLength: 0.025, finThickness: 0.002,
} as const;
const ADDER = { length: 0.99, mass: 0.45, headRadius: 0.012, radii: [0.009, 0.01, 0.011, 0.012, 0.013, 0.013, 0.013, 0.013, 0.013, 0.013, 0.013, 0.008, 0.002] } as const;
const { SQUID, JELLYFISH } = { SQUID: AutoMovieArchetypeSquid.REFERENCE, JELLYFISH: AutoMovieArchetypeJellyfish.REFERENCE };
