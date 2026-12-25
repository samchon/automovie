import type {
  AutoMovieModelUnit,
  IAutoMovieCompilerLocation,
  IAutoMovieModelDeclaration,
  IAutoMovieModelOption,
  IAutoMovieModelValue,
} from "@automovie/interface";

import { kindsOf } from "../../../internal/authored-measures/kindsOf";
import { STREET_FIXTURE_BANDS } from "../../../internal/street-fixtures/STREET_FIXTURE_BANDS";
import { STREET_FIXTURE_MODELS } from "../../../internal/street-fixtures/STREET_FIXTURE_MODELS";
import { STREET_FIXTURE_UNITS } from "../../../internal/street-fixtures/STREET_FIXTURE_UNITS";
import { createStreetFixtureArchetype } from "../../../internal/street-fixtures/createStreetFixtureArchetype";
import { AutoMovieArchetypeBollard } from "./AutoMovieArchetypeBollard";
import { AutoMovieArchetypeFireHydrant } from "./AutoMovieArchetypeFireHydrant";
import { AutoMovieArchetypeLampPost } from "./AutoMovieArchetypeLampPost";
import { AutoMovieArchetypeSignPost } from "./AutoMovieArchetypeSignPost";
import { AutoMovieArchetypeTrafficCone } from "./AutoMovieArchetypeTrafficCone";

/** What stands on a street: cones, bollards, hydrants, lamp and sign posts. */
export namespace AutoMovieArchetypeStreetFixture {
  /**
   * The street fixture a kind names, standing on Y = 0.
   *
   * @param params The kind, its read model and any dimension to fix.
   * @param seed Resolves unspecified values.
   * @returns The model declaration.
   */
  export function create(
    params: AutoMovieArchetypeStreetFixture.IParams,
    seed?: number,
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeStreetFixture.Affordance,
    AutoMovieArchetypeStreetFixture.Dimension
  > {
    return createStreetFixtureArchetype(params, seed);
  }

  /**
   * The kinds of street fixture, each built by its own producer:
   *
   * - `trafficCone`: a traffic cone, `AutoMovieArchetypeTrafficCone`.
   * - `bollard`: a steel pipe bollard, `AutoMovieArchetypeBollard`.
   * - `hydrant`: a fire hydrant, `AutoMovieArchetypeFireHydrant`.
   * - `lampPost`: a street lamp post, `AutoMovieArchetypeLampPost`.
   * - `signPost`: a STOP sign on its post, `AutoMovieArchetypeSignPost`.
   */
  export type Kind =
    | "trafficCone"
    | "bollard"
    | "hydrant"
    | "lampPost"
    | "signPost";
  /** Every kind, for a caller that reads one at run time. */
  export const KINDS: readonly Kind[] = kindsOf<Kind>({
    trafficCone: true,
    bollard: true,
    hydrant: true,
    lampPost: true,
    signPost: true,
  });
  /**
   * The affordance ids:
   *
   * - `top`: a cone's top, a round handle it is lifted by; a bollard's top face.
   * - `post`: a bollard's or a lamp post's shaft, a sign post below its sign, an
   *   upright bar.
   * - `nut`: a hydrant's operating nut, a knob turned about `+Y`.
   * - `pumper`, `hoseLeft`, `hoseRight`: a hydrant's pumper nozzle face on `+Z`
   *   and hose nozzle faces on `+X` and `-X`, sockets a hose couples to.
   * - `face`: a sign's front, a surface a production letters.
   * - `light`: the middle of a lamp post's luminaire.
   */
  export type Affordance =
    | "top"
    | "post"
    | "face"
    | "nut"
    | "pumper"
    | "hoseLeft"
    | "hoseRight"
    | "light";
  /**
   * The free dimensions, metres unless stated:
   *
   * - `height`: the fixture above the ground; a lamp post's mounting height; a
   *   sign's bottom edge.
   * - `diameter`: a bollard's pipe, a hydrant's barrel, a lamp post's shaft, a
   *   sign post's side.
   * - `head`, `headHeight`: a lamp post's luminaire across and high; `head` also
   *   a sign's side.
   * - `top`: a lamp post's shaft under its luminaire, `diameter` being its butt.
   * - `nozzleHeight`: a hydrant's nozzles' centreline above the ground;
   *   `pumperReach`, `hoseReach`: its pumper's and hose nozzles' faces from its
   *   axis; `pumperBore`, `hoseBore`: those nozzles across.
   * - `nut`, `nutHeight`, `nutTurn`: a hydrant's operating nut across and high,
   *   and its turn from shut to open, degrees.
   * - `base`, `baseHeight`: a lamp or cone base across and high.
   * - `blankThickness`: a sign blank's thickness.
   * - `foot`, `tip`, `wall`: lower and upper cone diameters and the cone's wall.
   * - `mass`: kilograms.
   */
  export type Dimension =
    | "height"
    | "diameter"
    | "top"
    | "nozzleHeight"
    | "pumperReach"
    | "hoseReach"
    | "pumperBore"
    | "hoseBore"
    | "nut"
    | "nutHeight"
    | "nutTurn"
    | "foot"
    | "tip"
    | "wall"
    | "base"
    | "baseHeight"
    | "head"
    | "headHeight"
    | "blankThickness"
    | "mass";
  /** Each dimension's unit, which its band and any model's figure for it share. */
  export const UNITS: Readonly<Record<Dimension, AutoMovieModelUnit>> =
    STREET_FIXTURE_UNITS;
  /**
   * The read model names each kind selects from in `MODELS`, `never` for a kind
   * without read models.
   */
  export interface IKindModels {
    /** The MUTCD's 18 and 28 in cones. */
    trafficCone: keyof typeof STREET_FIXTURE_MODELS.trafficCone;

    /** Reliance's R-1007 bollards. */
    bollard: keyof typeof STREET_FIXTURE_MODELS.bollard;

    /** A hydrant has no read model names. */
    hydrant: never;

    /** A lamp post has no read model names. */
    lampPost: never;

    /** The MUTCD's 30 and 36 in STOP signs. */
    signPost: keyof typeof STREET_FIXTURE_MODELS.signPost;
  }

  /**
   * The read models: the MUTCD's 18 and 28 in cones, Reliance's R-1007 bollards
   * and the MUTCD's 30 and 36 in STOP signs.
   */
  export type Model = IKindModels[Kind];
  /**
   * The models of each kind that has more than one, with the figures each fixes.
   */
  export const MODELS: Readonly<{
    [K in Exclude<Kind, "hydrant" | "lampPost">]: Readonly<
      Record<IKindModels[K], IAutoMovieModelOption<Dimension>>
    >;
  }> = STREET_FIXTURE_MODELS;
  /**
   * The parameters: the kind, and any dimension the author states in place of
   * its published figure.
   */
  export type IParams = {
    [K in Kind]: IKindParams<K>;
  }[Kind];

  /** The parts whose color an author may choose, by kind. */
  export interface IKindColored {
    trafficCone: AutoMovieArchetypeTrafficCone.Colored;
    bollard: AutoMovieArchetypeBollard.Colored;
    hydrant: AutoMovieArchetypeFireHydrant.Colored;
    lampPost: AutoMovieArchetypeLampPost.Colored;
    signPost: AutoMovieArchetypeSignPost.Colored;
  }

  /** One kind's parameters, offering only the models that kind reads. */
  export interface IKindParams<K extends Kind> extends Partial<
    Record<Dimension, number>
  > {
    location?: IAutoMovieCompilerLocation;
    /** Which fixture. */
    kind: K;
    /**
     * A cone's, a bollard's or a sign's read model; drawn from the seed when
     * absent. A hydrant and a lamp post have one model.
     */
    model?: IKindModels[K];
    /**
     * `published`, when absent, is a read model of a cone, a bollard or a sign.
     * `specimen` is one the author measured, who then states what a model fixes.
     */
    source?: [IKindModels[K]] extends [never] ? never : "published" | "specimen";
    /** Colors in place of the authored ones, by part. */
    colors?: Readonly<Partial<Record<IKindColored[K], string>>>;
    /** The outlets a hydrant has, as `AutoMovieArchetypeFireHydrant` reads them. */
    outlets?: K extends "hydrant"
      ? readonly AutoMovieArchetypeFireHydrant.Outlet[]
      : never;
    /** The shape of a sign's blank, as `AutoMovieArchetypeSignPost` reads it. */
    outline?: K extends "signPost" ? AutoMovieArchetypeSignPost.Outline : never;
    /** A cone's collars, as `AutoMovieArchetypeTrafficCone` reads them. */
    collars?: K extends "trafficCone"
      ? readonly AutoMovieArchetypeTrafficCone.ICollar[]
      : never;
    /** The model's id, unique in a scene; `streetFixture` when absent. */
    id?: string;
  }
  /** The published figure of each dimension the author leaves out, by kind. */
  export const BANDS: Readonly<
    Record<Kind, Readonly<Partial<Record<Dimension, IAutoMovieModelValue>>>>
  > = STREET_FIXTURE_BANDS;
  /** The fixed producer of each saved kind. */
  export const PRODUCERS = {
    trafficCone: AutoMovieArchetypeTrafficCone.create,
    bollard: AutoMovieArchetypeBollard.create,
    hydrant: AutoMovieArchetypeFireHydrant.create,
    lampPost: AutoMovieArchetypeLampPost.create,
    signPost: AutoMovieArchetypeSignPost.create,
  } as const satisfies Readonly<
    Record<Kind, (
      ...args: never[]
    ) => IAutoMovieModelDeclaration>
  >;

  /** The names a caller may choose from, by the parameter that takes them. */
  export const CHOICES = { kind: KINDS } as const;
}
