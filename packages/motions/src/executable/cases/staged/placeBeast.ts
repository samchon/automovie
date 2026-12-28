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
import type { IAutoMoviePartModel, IAutoMovieVector3 } from "@automovie/interface";

import { HORSE_INPUTS } from "../../../internal/test/staging/HORSE_INPUTS";
import type { IPlacedModel } from "../../../internal/test/staging/IPlacedModel";
import { placeModel } from "../../../internal/test/staging/placeModel";
import { ORIGIN } from "../../../internal/statement/ORIGIN";
import { partModel } from "./partModel";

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
type Declared = (id: string) => { readonly declaration: IAutoMoviePartModel; readonly size?: number };

const KINDS: Readonly<Record<placeBeast.Kind, Declared>> = {
  horse: (id) => ({ declaration: partModel(id, AutoMovieArchetypeHorse.part({ withersHeight: HORSE_INPUTS.horse.withersHeight, girth: HORSE_INPUTS.horse.girth, massKg: HORSE_INPUTS.horse.mass, saddleBehind: HORSE_INPUTS.horse.saddleBehind })) }),
  cob: (id) => ({ declaration: partModel(id, AutoMovieArchetypeHorse.part({ withersHeight: HORSE_INPUTS.cob.withersHeight, girth: HORSE_INPUTS.cob.girth, massKg: HORSE_INPUTS.cob.mass, saddleBehind: HORSE_INPUTS.cob.saddleBehind })) }),
  foal: (id) => ({ declaration: partModel(id, AutoMovieArchetypeHorse.part({ withersHeight: HORSE_INPUTS.foal.withersHeight, girth: HORSE_INPUTS.foal.girth, massKg: HORSE_INPUTS.foal.mass, saddleBehind: HORSE_INPUTS.foal.saddleBehind })) }),
  dog: (id) => ({ declaration: partModel(id, AutoMovieArchetypeDog.part({ massKg: AutoMovieArchetypeDog.REFERENCE.mass })) }),
  ox: (id) => ({ declaration: partModel(id, AutoMovieArchetypeOx.part()) }),
  camel: (id) => ({ declaration: partModel(id, AutoMovieArchetypeCamel.part()) }),
  cat: (id) => ({ declaration: partModel(id, AutoMovieArchetypeCat.part()) }),
  frog: (id) => ({ declaration: partModel(id, AutoMovieArchetypeFrog.part()), size: AutoMovieArchetypeFrog.REFERENCE.length }),
  crab: (id) => ({ declaration: partModel(id, AutoMovieArchetypeCrab.part()), size: AutoMovieArchetypeCrab.REFERENCE.width }),
  spider: (id) => ({ declaration: partModel(id, AutoMovieArchetypeSpider.part()), size: AutoMovieArchetypeSpider.REFERENCE.length }),
  insect: (id) => ({ declaration: partModel(id, AutoMovieArchetypeInsect.part({ length: BEE.length, massKg: BEE.mass })), size: BEE.length }),
  myriapod: (id) => ({ declaration: partModel(id, AutoMovieArchetypeMyriapod.part()), size: AutoMovieArchetypeMyriapod.REFERENCE.length }),
  bird: (id) => ({ declaration: partModel(id, AutoMovieArchetypeBird.part({ length: PIGEON.length, span: PIGEON.span, massKg: PIGEON.mass })), size: PIGEON.length }),
  fish: (id) => ({ declaration: partModel(id, AutoMovieArchetypeFish.part({ ...TROUT })), size: TROUT.length }),
  snake: (id) => ({ declaration: partModel(id, AutoMovieArchetypeSnake.part({ length: ADDER.length, massKg: ADDER.mass, headRadius: ADDER.headRadius, radii: ADDER.radii })), size: ADDER.length }),
  squid: (id) => ({ declaration: partModel(id, AutoMovieArchetypeSquid.part()), size: SQUID.mantleLength }),
  jellyfish: (id) => ({ declaration: partModel(id, AutoMovieArchetypeJellyfish.part()), size: JELLYFISH.bellDiameter }),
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
