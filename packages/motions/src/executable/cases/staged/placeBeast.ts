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
export function placeBeast(kind: placeBeast.Kind, { id = kind, at = ORIGIN, facing = 0 }: placeBeast.IPlace = {}, model = partModel.from): placeBeast.IBeast {
  const { declaration, size } = KINDS[kind](id, model);
  let position = at;
  if (typeof position === "function") {
    if (size === undefined) throw new Error(`${kind} has no declared length`);
    position = position(size);
  }
  const animal: IPlacedModel = placeModel({ declaration, at: position, facing, ...(size === undefined ? { heightAt: "aimShoulder" } : {}) });
  return { animal, size: size ?? animal.height };
}
export namespace placeBeast {
  export type Kind = "horse" | "cob" | "foal" | "dog" | "ox" | "camel" | "cat" | "frog" | "crab" | "spider" | "insect" | "myriapod" | "bird" | "fish" | "snake" | "squid" | "jellyfish";

  export interface IPlace {
    /** Its id. That of its kind when absent. */
    readonly id?: string;

    /** Where its origin is, optionally given as a function of its declared length. */
    readonly at?: IAutoMovieVector3 | ((length: number) => IAutoMovieVector3);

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
type Declared = (id: string, model: typeof partModel.from) => { readonly declaration: IAutoMoviePartModel; readonly size?: number };

const KINDS: Readonly<Record<placeBeast.Kind, Declared>> = {
  horse: (id, model) => ({ declaration: model(id, AutoMovieArchetypeHorse.part, HORSE_INPUTS.horse) }),
  cob: (id, model) => ({ declaration: model(id, AutoMovieArchetypeHorse.part, HORSE_INPUTS.cob) }),
  foal: (id, model) => ({ declaration: model(id, AutoMovieArchetypeHorse.part, HORSE_INPUTS.foal) }),
  dog: (id, model) => ({ declaration: model(id, AutoMovieArchetypeDog.part, { massKg: AutoMovieArchetypeDog.REFERENCE.mass }) }),
  ox: (id, model) => ({ declaration: model(id, AutoMovieArchetypeOx.part) }),
  camel: (id, model) => ({ declaration: model(id, AutoMovieArchetypeCamel.part) }),
  cat: (id, model) => ({ declaration: model(id, AutoMovieArchetypeCat.part) }),
  frog: (id, model) => ({
    declaration: model(id, AutoMovieArchetypeFrog.part, {
      length: FROG.length,
      massKg: FROG.mass,
    }),
    size: FROG.length,
  }),
  crab: (id, model) => ({
    declaration: model(id, AutoMovieArchetypeCrab.part, {
      width: CRAB.width,
      massKg: CRAB.mass,
    }),
    size: CRAB.width,
  }),
  spider: (id, model) => ({
    declaration: model(id, AutoMovieArchetypeSpider.part, {
      length: SPIDER.length,
      massKg: SPIDER.mass,
    }),
    size: SPIDER.length,
  }),
  insect: (id, model) => ({ declaration: model(id, AutoMovieArchetypeInsect.part, { length: BEE.length, massKg: BEE.mass }), size: BEE.length }),
  myriapod: (id, model) => ({
    declaration: model(id, AutoMovieArchetypeMyriapod.part, {
      length: MYRIAPOD.length,
      massKg: MYRIAPOD.mass,
    }),
    size: MYRIAPOD.length,
  }),
  bird: (id, model) => ({ declaration: model(id, AutoMovieArchetypeBird.part, { length: PIGEON.length, span: PIGEON.span, massKg: PIGEON.mass }), size: PIGEON.length }),
  fish: (id, model) => ({ declaration: model(id, AutoMovieArchetypeFish.part, { ...TROUT }), size: TROUT.length }),
  snake: (id, model) => ({ declaration: model(id, AutoMovieArchetypeSnake.part, { length: ADDER.length, massKg: ADDER.mass, headRadius: ADDER.headRadius, radii: ADDER.radii }), size: ADDER.length }),
  squid: (id, model) => ({
    declaration: model(id, AutoMovieArchetypeSquid.part, {
      mantleLength: SQUID.mantleLength,
      mantleDiameter: SQUID.mantleDiameter,
      finSpan: SQUID.finSpan,
      armLength: SQUID.armLength,
      tentacleLength: SQUID.tentacleLength,
      massKg: SQUID.mass,
    }),
    size: SQUID.mantleLength,
  }),
  jellyfish: (id, model) => ({
    declaration: model(id, AutoMovieArchetypeJellyfish.part, {
      bellDiameter: JELLYFISH.bellDiameter,
      bellHeight: JELLYFISH.bellHeight,
      bellWall: JELLYFISH.bellWall,
      tentacleLength: JELLYFISH.tentacleLength,
      massKg: JELLYFISH.mass,
    }),
    size: JELLYFISH.bellDiameter,
  }),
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
const FROG = AutoMovieArchetypeFrog.REFERENCE;
const CRAB = AutoMovieArchetypeCrab.REFERENCE;
const SPIDER = AutoMovieArchetypeSpider.REFERENCE;
const MYRIAPOD = AutoMovieArchetypeMyriapod.REFERENCE;
const SQUID = AutoMovieArchetypeSquid.REFERENCE;
const JELLYFISH = AutoMovieArchetypeJellyfish.REFERENCE;
