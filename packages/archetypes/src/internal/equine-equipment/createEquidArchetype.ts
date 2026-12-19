import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDimensions,
  IAutoMovieModelOption,
} from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedBody } from "../../models/animals/domestic/AutoMovieArchetypeQuadrupedBody";
import { AutoMovieArchetypeEquine } from "../../models/animals/equine/AutoMovieArchetypeEquine";
import { AutoMovieArchetype } from "../../models/core/AutoMovieArchetype";
import { EQUINE_JOINT_ANGLES } from "../equine-body-placement/EQUINE_JOINT_ANGLES";
import { EQUINE_MASS } from "../equine-body-placement/EQUINE_MASS";
import { declareQuadrupedBody } from "../quadruped-anatomy/declareQuadrupedBody";
import { EQUINE_PACK_BANDS } from "./EQUINE_PACK_BANDS";
import type { IEquidRecipe } from "./IEquidRecipe";
import type { IEquineTackForm } from "./IEquineTackForm";
import { declareEquineSites } from "./declareEquineSites";
import { declareEquineTack } from "./declareEquineTack";
import { lengthenEquid } from "./lengthenEquid";

type Dimension = AutoMovieArchetypeEquine.Dimension;
type Option = IAutoMovieModelOption<Dimension>;

/** An equid of one of a recipe's profiles with its tack. */
export function createEquidArchetype(
  recipe: IEquidRecipe,
  params: AutoMovieArchetypeEquine.IParams,
  seed?: number,
): AutoMovieArchetype.IConstruction<
  AutoMovieArchetypeEquine.Affordance,
  Dimension
> {
  const dimensions = AutoMovieCoreModelCompiler.draw<
    Dimension,
    Record<string, string>
  >({
    family: recipe.archetype,
    units: AutoMovieArchetypeEquine.UNITS,
    seed,
    fixed: params,
    choices: {
      tack: {
        value: params.tack ?? "saddle",
        options: Object.fromEntries(
          AutoMovieArchetypeEquine.TACKS.map((tack): [string, Option] => [
            tack,
            tack === "pack" ? { bands: EQUINE_PACK_BANDS } : {},
          ]),
        ),
      },
      seat: {
        value: params.seat,
        options: optionsOf(AutoMovieArchetypeEquine.SEATS),
      },
      rein: {
        value: params.rein,
        options: optionsOf(AutoMovieArchetypeEquine.REINS),
      },
      [recipe.axis]: {
        value: recipe.value,
        options: Object.fromEntries(
          Object.entries(recipe.profiles).map(
            ([name, { bands, bones, figures }]): [string, Option] => [
              name,
              {
                bands: { ...bands, ...bones },
                ...(figures === undefined ? {} : { figures }),
              },
            ],
          ),
        ),
      },
    },
  });
  if (!dimensions.success) return dimensions;
  return AutoMovieArchetype.compile(
    declareEquid(
      params.id,
      recipe.profiles[dimensions.value.choices[recipe.axis]!]!,
      dimensions.value,
    ),
  );
}

/** The equid's body in its tack. A tack's own weight adds to the equid's. */
function declareEquid(
  id: string | undefined,
  profile: AutoMovieArchetypeEquine.IProfile,
  dimensions: IAutoMovieModelDimensions<Dimension, Record<string, string>>,
): IAutoMovieModelDeclaration<AutoMovieArchetypeEquine.Affordance, Dimension> {
  const { values } = dimensions;
  const body = lengthenEquid(profile.body, values);
  const tack = dimensions.choices.tack as AutoMovieArchetypeEquine.Tack;
  const withers: number = values.withersHeight!;
  const girth: number =
    values.girth ??
    AutoMovieCoreModelCompiler.derive(
      { terms: [{ factor: 1, powers: { withers: 1, share: 1 } }] },
      { withers, share: profile.girth! },
    );
  const mass: number =
    values.mass ??
    profile.mass ??
    AutoMovieCoreModelCompiler.derive(EQUINE_MASS, { withers, girth });
  const derived = { girth, mass };
  const props = {
    d: { ...values, ...derived } as Readonly<Record<Dimension, number>>,
    body,
  };
  const worn = declareEquineTack(tack, props);
  const forms: readonly IEquineTackForm[] = [
    declareEquineSites(props),
    ...worn.forms,
  ];
  const { shares, ...animal } = declareQuadrupedBody({
    body,
    withers,
    girth,
    foot: "hoof",
    angles: EQUINE_JOINT_ANGLES,
    carried: carriedBy(forms),
  });
  return {
    id,
    name: profile.names[tack] ?? profile.archetype,
    dimensions,
    derived,
    parts: [...animal.parts, ...forms.flatMap(({ parts }) => parts ?? [])],
    connections: [
      ...animal.connections,
      ...forms.flatMap(({ connections }) => connections ?? []),
    ],
    joints: [...animal.joints, ...forms.flatMap(({ joints }) => joints ?? [])],
    sites: forms.flatMap(({ sites }) => sites ?? []),
    lines: forms.flatMap(({ lines }) => lines ?? []),
    entity: animal.entity,
    physics: {
      mass: AutoMovieCoreModelCompiler.derive(
        { terms: [{ factor: 1, powers: { mass: 1 } }, { factor: worn.mass }] },
        { mass },
      ),
      material: "skin",
      ...(body.foot === undefined ? {} : { rests: body.foot }),
      ...(shares === undefined ? {} : { shares }),
    },
  };
}

/** The tack's parts that move with each bone. */
function carriedBy(
  forms: readonly IEquineTackForm[],
): Partial<Record<AutoMovieArchetypeQuadrupedBody.Bone, readonly string[]>> {
  const named = (bone: "head" | "hindquarters"): readonly string[] =>
    forms.flatMap(({ carried }) => carried?.[bone] ?? []);
  return { head: named("head"), hindquarters: named("hindquarters") };
}

function optionsOf(
  figures: Readonly<
    Record<string, Readonly<Partial<Record<Dimension, number>>>>
  >,
): Record<string, Option> {
  return Object.fromEntries(
    Object.entries(figures).map(([name, value]) => [name, { figures: value }]),
  );
}
