import type { IAutoMovieModelBand } from "@automovie/interface";

import type { AutoMovieArchetype } from "../../../core/AutoMovieArchetype";
import * as animals from "../../../animals";
import * as architecture from "../../../architecture";
import * as furniture from "../../../furniture";
import * as gym from "../../../gym";
import * as music from "../../../music";
import * as nature from "../../../nature";
import * as props from "../../../props";
import * as siege from "../../../siege";
import * as sport from "../../../sport";
import * as vehicles from "../../../vehicles";
import * as weapons from "../../../weapons";
import type { IArchetypeFamily } from "./IArchetypeFamily";
import { isArchetypeFamily } from "./isArchetypeFamily";

/**
 * The parameters that choose each variant of a family whose variants are not
 * chosen by `kind`, and of a family that states one set of bands for every
 * variant.
 */
const VARIANTS: Readonly<
  Record<string, Readonly<Record<string, Readonly<Record<string, unknown>>>>>
> = {
  AutoMovieArchetypeCloth: {
    towel: { model: "towel" },
    sheet: { model: "sheet" },
    flag: { model: "flag" },
  },
  AutoMovieArchetypeControl: {
    lever: { kind: "lever" },
    dial: { kind: "dial" },
  },
  AutoMovieArchetypeCord: {
    rope: { model: "rope" },
    lace: { model: "lace" },
  },
  AutoMovieArchetypeDoor: {
    lever: { hardware: "lever" },
    knob: { hardware: "knob" },
    plate: { hardware: "plate" },
    sliding: { kind: "sliding" },
  },
  AutoMovieArchetypeHandgun: {
    fullSize: { frame: "fullSize" },
    compact: { frame: "compact" },
    revolver: { frame: "revolver" },
    flintlock: { frame: "flintlock" },
  },
  AutoMovieArchetypeThrowingCircle: {
    shot: { event: "shot" },
    hammer: { event: "hammer" },
    discus: { event: "discus" },
    javelin: { event: "javelin" },
  },
};

/**
 * The parameters of other forms of a family whose default form leaves some
 * dimensions unread: a saddled equine draws no harness.
 */
const ALTERNATIVES: Readonly<
  Record<string, Readonly<Record<string, Readonly<Record<string, unknown>>>>>
> = Object.fromEntries(
  ["Horse", "Pony", "Mule", "Donkey"].map((name: string) => [
    `AutoMovieArchetype${name}`,
    {
      harness: { tack: "harness" },
      both: { tack: "both" },
      pack: { tack: "pack" },
    },
  ]),
);

/** A consumer of dimensions that shape no part: the model records them. */
const recorded =
  (...names: string[]) =>
  (_family: unknown, model: AutoMovieArchetype): unknown =>
    names.map(
      (name: string) =>
        (model.dimensions as Readonly<Record<string, number>>)[name],
    );

/**
 * The consumers some families offer for dimensions the frame does not carry,
 * by export name.
 */
const CONSUMERS: Readonly<
  Record<string, (family: unknown, model: AutoMovieArchetype) => unknown>
> = {
  AutoMovieArchetypeSwing: (family, model) =>
    (family as { seat: (swing: AutoMovieArchetype) => unknown }).seat(model),
  // An equid's stride tempo shapes no part: the model records it for the gait.
  ...Object.fromEntries(
    ["Horse", "Pony", "Mule", "Donkey"].map((name: string) => [
      `AutoMovieArchetype${name}`,
      recorded("tempo"),
    ]),
  ),
  // A bow's draw force and a cannon's shot calibre are records of the model.
  AutoMovieArchetypeBow: recorded("draw"),
  AutoMovieArchetypeCannon: recorded("ball"),
  // A throwing arm's mass and weight are stated apart from the parts' mass.
  AutoMovieArchetypeSiegeEngine: recorded("armMass", "counterweight"),
  AutoMovieArchetypeTrebuchet: recorded("armMass", "counterweight"),
  AutoMovieArchetypeDoor: (family, model) => {
    // A sliding door has no hinge to resist: the model only records its
    // reference opening force.
    if (model.affordances.some(({ id }) => id === "slide"))
      return model.dimensions.force;
    return (
      family as { hingeResistance: (door: AutoMovieArchetype) => unknown }
    ).hingeResistance(model);
  },
  // A reel's line per handle turn shapes no part: the model only records it.
  AutoMovieArchetypeSpinningRod: recorded("retrieve"),
};

/**
 * Every public family of animals, architecture, nature and vehicles that builds
 * models, by its export name; a family that states its bands for each kind is
 * one entry for each kind, named `<export>/<kind>`.
 *
 * A family's own `REFERENCE` stands for the dimensions it cannot draw, such as
 * a deck's length. A producer that needs a choice besides its kind, such as a
 * car's model, is checked by the cases that state that choice.
 */
export function listArchetypeFamilies(): Readonly<
  Record<string, IArchetypeFamily>
> {
  const listed: Record<string, IArchetypeFamily> = {};
  const exported: [string, unknown][] = Object.entries({
    ...animals,
    ...architecture,
    ...furniture,
    ...gym,
    ...music,
    ...nature,
    ...props,
    ...siege,
    ...sport,
    ...vehicles,
    ...weapons,
  }).sort(([a], [b]): number => a.localeCompare(b));
  for (const [name, value] of exported) {
    if (!isArchetypeFamily(value)) continue;
    const base: Record<string, unknown> =
      (value as { REFERENCE?: Record<string, unknown> }).REFERENCE ?? {};
    const bands: Record<string, unknown> = value.BANDS;
    const nested: boolean = !Object.values(bands).every(isBand);
    const choices: Readonly<Record<string, Readonly<Record<string, unknown>>>> =
      VARIANTS[name] ??
      (nested
        ? Object.fromEntries(
            Object.keys(bands).map((kind: string) => [kind, { kind }]),
          )
        : {});
    if (Object.keys(choices).length === 0) {
      listed[name] = {
        create: (params, seed) => value.create({ ...base, ...params }, seed),
        alternatives: alternativesOf(name, value, base),
        consumers: consumerOf(name, value),
        BANDS: bands as Record<string, IAutoMovieModelBand>,
      };
      continue;
    }
    for (const [key, choice] of Object.entries(choices))
      listed[`${name}/${key}`] = {
        create: (params, seed) =>
          value.create({ ...base, ...choice, ...params }, seed),
        alternatives: modelFormsOf(value, key, { ...base, ...choice }),
        excludes: (form, dimension, figure) => {
          // Read shafts settle a cart's gap behind the horse, so a model that
          // has them refuses a stated one.
          const shafts = (
            value as { MODELS?: { shafts?: Record<string, unknown> } }
          ).MODELS?.shafts?.[form];
          if (dimension === "clearance" && shafts !== undefined) return true;
          const range = (
            value as {
              MODELS?: {
                ranges?: Record<
                  string,
                  Record<string, { minimum: number; maximum: number }>
                >;
              };
            }
          ).MODELS?.ranges?.[form]?.[dimension];
          return (
            range !== undefined &&
            (figure < range.minimum || range.maximum < figure)
          );
        },
        consumers: consumerOf(name, value),
        BANDS: (nested ? bands[key] : bands) as Record<
          string,
          IAutoMovieModelBand
        >,
      };
  }
  return listed;
}

/**
 * One form for each read model of a kind whose family states its models'
 * figures (`MODELS.figures`): a model leaves free the dimensions its figures do
 * not give, so each dimension's bounds are checked where some model leaves it
 * free.
 */
function modelFormsOf(
  family: {
    create: (
      params?: Record<string, unknown>,
      seed?: number,
    ) => AutoMovieArchetype.IAdmission<AutoMovieArchetype>;
  },
  kind: string,
  base: Record<string, unknown>,
): IArchetypeFamily["alternatives"] {
  const models: Record<string, unknown> | undefined = (
    family as {
      MODELS?: { figures?: Record<string, Record<string, unknown>> };
    }
  ).MODELS?.figures?.[kind];
  if (models === undefined) return undefined;
  return Object.fromEntries(
    Object.keys(models).map((model: string) => [
      model,
      (params?: Record<string, unknown>, seed?: number) =>
        family.create({ ...base, model, ...params }, seed),
    ]),
  );
}

function alternativesOf(
  name: string,
  family: {
    create: (
      params?: Record<string, unknown>,
      seed?: number,
    ) => AutoMovieArchetype.IAdmission<AutoMovieArchetype>;
  },
  base: Record<string, unknown>,
): IArchetypeFamily["alternatives"] {
  const forms = ALTERNATIVES[name];
  if (forms === undefined) return undefined;
  return Object.fromEntries(
    Object.entries(forms).map(([form, choice]) => [
      form,
      (params?: Record<string, unknown>, seed?: number) =>
        family.create({ ...base, ...choice, ...params }, seed),
    ]),
  );
}

function consumerOf(
  name: string,
  family: unknown,
): ((model: AutoMovieArchetype) => unknown) | undefined {
  const consumer = CONSUMERS[name];
  return consumer === undefined
    ? undefined
    : (model: AutoMovieArchetype): unknown => consumer(family, model);
}

function isBand(value: unknown): value is IAutoMovieModelBand {
  return (
    typeof value === "object" &&
    value !== null &&
    typeof (value as Partial<IAutoMovieModelBand>).minimum === "number"
  );
}
