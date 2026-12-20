import {
  AutoMovieCoreCompiledModel,
  AutoMovieCoreModelCompiler,
} from "@automovie/core";
import type {
  AutoMovieAcousticMaterial,
  AutoMovieModelMaterial,
  IAutoMovieAffordance,
  IAutoMovieArchetypeError,
  IAutoMovieArticulationSite,
  IAutoMovieBody,
  IAutoMovieCompiledModel,
  IAutoMovieCompiledModelCavity,
  IAutoMovieCompiledModelPose,
  IAutoMovieCompiledModelReader,
  IAutoMovieEntity,
  IAutoMovieHingeResistance,
  IAutoMovieMaterial,
  IAutoMovieModel,
  IAutoMovieModelDeclaration,
  IAutoMovieModelFriction,
  IAutoMovieModelPart,
  IAutoMovieModelVehicle,
  IAutoMoviePhysicalShape,
  IAutoMovieResult,
  IAutoMovieTransform,
  IAutoMovieVector3,
  IAutoMovieVehicle,
} from "@automovie/interface";

import { readArchetypeOperation } from "../../internal/seeded-parameters/readArchetypeOperation";
import type { AutoMovieArchetypeFracture } from "./AutoMovieArchetypeFracture";
import type { IAutoMovieArchetypeProps } from "./IAutoMovieArchetypeProps";

/**
 * What a producer returns: a model of one thing people hold, use, sit on, ride
 * or fight with, with typed access to what a person's act reads from it.
 *
 * An archetype is an `IAutoMovieModel`: its own enumerable members are exactly
 * a generated model's (`id`, `name`, `origin`, `parts`, `skeleton`, `entity`,
 * `body`, `affordances`, `materials`, `asset`), so it goes wherever a model
 * goes, serialises as one, and two archetypes from the same parameters and seed
 * serialise to the same text. Everything else is reached through accessors that
 * a copy or a serialisation leaves behind:
 *
 * - `affordance(id)` and `site(id, u, v)` give a contact and a place on it, with
 *   `id` checked against the producer's closed id type at compile time and
 *   refused at run time with the ids that exist;
 * - `articulate(state)` gives the archetype with its articulations at the stated
 *   travels, parts and carried affordances moved with them, followers set by
 *   their leaders and lines laid again between their ends; `travel(id)` gives
 *   any articulation's travel, a follower's included, and `span(id)` a line's
 *   ends and slack. The travels live on the instance only: a serialised posed
 *   archetype is a picture of that pose and carries no state, so articulate
 *   from the archetype a producer returned, never from a copy read back;
 * - `dimensions` gives each free dimension and `provenance` its source. Physical
 *   models carry mass, centre and inertia in `properties`. For visual models
 *   both `properties` and `body` are null.
 * - `shapes()` gives colliders for a hand to close on, and `placed(id,
 *   placement)` a contact's frame in the world;
 * - `cavity(id)` judges what fits in a room and gets out of it, and `sweep(id)`
 *   what stops a joint on its way;
 * - `surface(part)` gives what a part's surface is made of and `friction(part,
 *   against)` its measured friction against another material, while `body`
 *   carries the static and kinetic friction of what the model rests on against
 *   its ground. Lengths are metres, masses kilograms and angles degrees. The
 *   model's space has `+Y` up and `+Z` to the front of a thing that has one; an
 *   archetype that stands on the floor has its origin on the floor.
 *
 * @template Id The archetype's affordance ids, a closed union the producer
 *   declares.
 * @template Dimension The archetype's free dimensions, a closed union the
 *   producer declares.
 * @template Physical Mass properties or null for a visual-only model.
 */
export class AutoMovieArchetype<
  Id extends string = string,
  Dimension extends string = string,
  Physical extends IAutoMovieCompiledModel.IMassProperties | null =
    IAutoMovieCompiledModel.IMassProperties,
> implements IAutoMovieModel {
  /** Model id, unique in a scene; the producer's `id` parameter or its own name. */
  public readonly id: string;

  /** Readable name of the thing, such as `dining chair`. */
  public readonly name: string | null;

  /** Always generated: the geometry is fully described by `parts`. */
  public readonly origin: "generated" = "generated" as const;

  /** The parts at the current articulation state. */
  public readonly parts: IAutoMovieModelPart[];

  /**
   * Always null: an archetype is a rigid or articulated object, never a
   * humanoid rig.
   */
  public readonly skeleton: null = null;

  /**
   * The ball joints, effectors, sites and link masses at rest, the same at
   * every articulation state; undefined for a model whose affordances tell all
   * of it.
   */
  public readonly entity: IAutoMovieEntity | undefined;

  /**
   * Rest mass, centre and contact coefficients, or null for a visual-only
   * model.
   */
  public readonly body: Physical extends null ? null : IAutoMovieBody;

  /** The contacts at the current articulation state. */
  public readonly affordances: IAutoMovieAffordance<Id>[];

  /** The few flat materials the parts cite. */
  public readonly materials: IAutoMovieMaterial[];

  /**
   * The class the model sounds as when struck, so its contacts get their foley
   * without the production declaring one; undefined for a body that is no
   * struck solid.
   */
  public readonly acoustic: AutoMovieAcousticMaterial | undefined;

  /** Always null: no binary payload backs an archetype. */
  public readonly asset: null = null;

  /** The compiled model at rest. */
  private readonly rest: AutoMovieArchetype.IProps<Id, Dimension, Physical>;

  /** Core's reader of that model, shared by every articulation state. */
  private readonly reader: IAutoMovieCompiledModelReader<Id, Dimension>;

  /** The model at this articulation state. */
  private readonly pose: IAutoMovieCompiledModelPose<Id>;

  /** The travel of each articulation that was set. */
  private readonly articulationState: Partial<Record<Id, number>>;

  /**
   * An archetype from a compiled model.
   *
   * @param props The compiled model at rest.
   * @param articulated The same model's reader at another articulation state;
   *   at rest when absent.
   * @throws {IAutoMovieArchetypeError} For a rest pose the model cannot take.
   */
  public constructor(
    props: AutoMovieArchetype.IProps<Id, Dimension, Physical>,
    articulated?: AutoMovieArchetype.IArticulated<Id, Dimension>,
  ) {
    this.rest = props;
    this.reader =
      articulated?.reader ?? AutoMovieCoreCompiledModel.prepare(props);
    this.pose =
      articulated?.pose ?? readArchetypeOperation(this.reader.pose({}));
    this.articulationState = articulated?.state ?? {};
    Object.defineProperties(this, {
      rest: { enumerable: false },
      reader: { enumerable: false },
      pose: { enumerable: false },
      articulationState: { enumerable: false },
    });
    this.id = props.id;
    this.name = props.name;
    this.parts = this.pose.parts;
    this.entity = props.entity ?? undefined;
    // The declared physics decides whether the model has mass.
    this.body = AutoMovieCoreCompiledModel.body(props) as Physical extends null
      ? null
      : IAutoMovieBody;
    this.affordances = this.pose.affordances;
    this.materials = props.materials;
    this.acoustic = props.acoustic;
  }

  /**
   * Compile a declared model.
   *
   * @template Physical Null for a declaration whose `physics` is null.
   * @param declaration What the family states about the model.
   * @returns The model at rest, or every finding on the declaration.
   */
  public static compile<
    Id extends string,
    Dimension extends string,
    Physical extends IAutoMovieCompiledModel.IMassProperties | null =
      IAutoMovieCompiledModel.IMassProperties,
  >(
    declaration: IAutoMovieModelDeclaration<Id, Dimension>,
  ): AutoMovieArchetype.IAdmission<AutoMovieArchetype<Id, Dimension, Physical>> {
    const model: IAutoMovieResult<
      IAutoMovieCompiledModel<Id, Dimension>,
      IAutoMovieArchetypeError,
      null
    > = AutoMovieCoreModelCompiler.compile(declaration);
    return model.success
      ? {
          success: true,
          value: new AutoMovieArchetype(
            // The declared physics decides whether the model has mass.
            model.value as AutoMovieArchetype.IProps<Id, Dimension, Physical>,
          ),
        }
      : model;
  }

  /** The producer's name, such as `chair`, which refusals carry. */
  public get archetype(): string {
    return this.rest.archetype;
  }

  /**
   * The value of each free dimension this variant has, in the unit of its band:
   * drawn from the seed, or fixed by a parameter. A dimension the variant
   * lacks, as a stool lacks a back height, is absent.
   */
  public get dimensions(): Readonly<Partial<Record<Dimension, number>>> {
    return this.rest.dimensions;
  }

  /**
   * Where the dimensions came from: the band each drawn dimension was drawn in,
   * and the model picked on each axis, by axis. A figure a model gives has no
   * band; its model's name is the record.
   */
  public get provenance(): IAutoMovieCompiledModel.IProvenance<Dimension> {
    return this.rest.provenance;
  }

  /** Rest mass, centre of mass and inertia, or null for a visual-only model. */
  public get properties(): Physical {
    return this.rest.properties;
  }

  /**
   * Each part's own mass, kilograms, by part id; a part without solid volume
   * weighs nothing. The masses sum to `properties.mass`.
   *
   * Use it to weigh a group of parts, such as the parts one link of the
   * model's entity carries (`IAutoMovieLinkBody`).
   */
  public get masses(): Readonly<Record<string, number>> {
    return this.rest.masses;
  }

  /** The convex cells by part id. */
  public get convexCells(): IAutoMovieCompiledModel["cells"] {
    return this.rest.cells;
  }

  /**
   * The physical material the producer declares; null for a visual-only model.
   */
  public get physicalMaterial(): AutoMovieModelMaterial | null {
    return this.rest.material;
  }

  /**
   * The travel of each articulation that was set, by id; a follower's is read
   * through `travel`.
   */
  public get state(): Partial<Record<Id, number>> {
    return this.articulationState;
  }

  /** Whether the model declares any articulation, including at rest. */
  public get hasArticulations(): boolean {
    return this.pose.travels.size > 0;
  }

  /** The lines this archetype lays between moving frames, at rest. */
  public get spans(): readonly IAutoMovieCompiledModel.ILine[] {
    return this.rest.spans;
  }

  /**
   * An articulation's travel at this state: the travel set for a leader, 0 for
   * one not set, and the travel its leader gives a follower.
   *
   * @param id The articulation's id.
   * @returns The travel, degrees for the turning kinds and metres for the
   *   others, or the model's articulations for an unknown id.
   */
  public travel(id: Id): AutoMovieArchetype.IAdmission<number> {
    return this.pose.travel(id);
  }

  /**
   * One of the archetype's lines at the current articulation state: where its
   * ends are and whether it is slack.
   *
   * @param id The line's part id.
   * @returns Its model-space state, or the declared lines for an unknown id.
   */
  public span(
    id: string,
  ): AutoMovieArchetype.IAdmission<IAutoMovieCompiledModelPose.ILine> {
    return this.pose.line(id);
  }

  /**
   * One of the archetype's contacts, at the current articulation state.
   *
   * @param id The affordance id.
   * @returns The affordance, its frame in the model's space.
   * @throws {IAutoMovieArchetypeError} When the archetype declares no such
   *   affordance, listing the ids it declares; a producer's variant may lack an
   *   id its type allows, as a glass lacks a mug's handle.
   */
  public affordance(id: Id): IAutoMovieAffordance {
    return readArchetypeOperation(this.affordanceResult(id));
  }

  /** Read an authored contact id and report the declared alternatives when absent. */
  public affordanceResult(
    id: string,
  ): AutoMovieArchetype.IAdmission<IAutoMovieAffordance> {
    return this.pose.affordance(id);
  }

  /**
   * A contact site on an affordance, by coordinates over its extent as
   * `AutoMovieCoreCompiledModel.site` defines them.
   *
   * @param id The affordance id.
   * @param u The first coordinate, 0 to 1; the middle when absent.
   * @param v The second coordinate, 0 to 1; the middle when absent.
   * @returns The site's frame in the model's space.
   * @throws {IAutoMovieArchetypeError} For an unknown id, or a coordinate
   *   outside 0 to 1.
   */
  public site(id: Id, u?: number, v?: number): IAutoMovieTransform {
    return readArchetypeOperation(this.siteResult(id, u, v));
  }

  /** Read an authored site with its contact or coordinate findings. */
  public siteResult(
    id: string,
    u?: number,
    v?: number,
  ): AutoMovieArchetype.IAdmission<IAutoMovieTransform> {
    const contact: AutoMovieArchetype.IAdmission<IAutoMovieAffordance> =
      this.affordanceResult(id);
    return contact.success
      ? AutoMovieCoreCompiledModel.site(
          this.rest.archetype,
          contact.value,
          u,
          v,
        )
      : contact;
  }

  /**
   * A contact's frame in the world, with the archetype placed.
   *
   * @param id The affordance id.
   * @param placement The archetype's placement in the world, with unit scale:
   *   the frame a scene or a moving support gives its root.
   * @returns The affordance's frame in the world.
   * @throws {IAutoMovieArchetypeError} For an unknown id.
   */
  public placed(id: Id, placement: IAutoMovieTransform): IAutoMovieTransform {
    return readArchetypeOperation(this.pose.placed(id, placement));
  }

  /**
   * The vehicle sheet a family's command reads from this articulation state.
   *
   * @param command The sheet's values and where each measured one is read.
   * @returns The sheet, or the findings on the joints and sites it names.
   */
  public vehicle(
    command: IAutoMovieModelVehicle<Id, Dimension>,
  ): AutoMovieArchetype.IAdmission<
    IAutoMovieVehicle<Id> | IAutoMovieVehicle.ITowed<Id>
  > {
    return this.pose.vehicle(command);
  }

  /**
   * This archetype with its articulations at stated travels.
   *
   * @param state One input per coupled degree of freedom, by its leader or an
   *   explicitly reversible follower, degrees for turning kinds and metres for
   *   translating kinds. An independent articulation not listed is at rest,
   *   whatever this archetype's own state.
   * @returns A new archetype; this one is unchanged. For a refused travel, this
   *   archetype with the findings.
   */
  public articulate(
    state: Partial<Record<Id, number>>,
  ): IAutoMovieResult<
    AutoMovieArchetype<Id, Dimension, Physical>,
    IAutoMovieArchetypeError
  > {
    const pose: AutoMovieArchetype.IAdmission<IAutoMovieCompiledModelPose<Id>> =
      this.reader.pose(state);
    return pose.success
      ? {
          success: true,
          value: new AutoMovieArchetype<Id, Dimension, Physical>(this.rest, {
            reader: this.reader,
            pose: pose.value,
            state: { ...state },
          }),
        }
      : { ...pose, value: this };
  }

  /**
   * A reader of one named contact at absolute travels, without the rest of the
   * model's pose.
   *
   * @returns The reader, or undefined for a model that needs its whole pose.
   */
  public prepareArticulateSite():
    | IAutoMovieArticulationSite<Readonly<Partial<Record<string, number>>>>
    | undefined {
    return this.reader.site(this.pose);
  }

  /**
   * This archetype with its rest parts replaced, keeping identity, materials,
   * dimensions and rest mass properties. Lines are laid again and held grips
   * follow them.
   *
   * @param parts The parts in the new pose, in the model's space; the same ids
   *   as this archetype's.
   * @param frames The frame of each contact, in the order of `affordances`. A
   *   contact follows the part that carries it when absent.
   * @returns A new archetype at rest in that pose; this one is unchanged.
   */
  public reposed(
    parts: IAutoMovieModelPart[],
    frames?: readonly IAutoMovieTransform[],
  ): AutoMovieArchetype<Id, Dimension, Physical> {
    return new AutoMovieArchetype<Id, Dimension, Physical>({
      ...this.reader.carry(parts, frames),
      properties: this.rest.properties,
    });
  }

  /**
   * What a part's surface is made of.
   *
   * @param part The part's id.
   * @returns The material its producer declared, or null when it declared none.
   */
  public surface(part: string): AutoMovieModelMaterial | null {
    return this.rest.surfaces[part] ?? null;
  }

  /**
   * The friction between a part and a material, as a measured pair gives it.
   *
   * @param part The part's id.
   * @param against The other surface's material: a hand's, a floor's, another
   *   part's.
   * @returns The pair's coefficients and source, or findings when the part
   *   declares no surface or no source measured the pair.
   */
  public friction(
    part: string,
    against: AutoMovieModelMaterial,
  ): AutoMovieArchetype.IAdmission<IAutoMovieModelFriction> {
    return AutoMovieCoreCompiledModel.friction(this.rest, part, against);
  }

  /**
   * The archetype's colliders at the current articulation state, in the model's
   * space.
   *
   * @returns The part solids, or an empty list for a visual-only model.
   */
  public shapes(): IAutoMoviePhysicalShape[] {
    return this.pose.shapes();
  }

  /**
   * The moment of inertia about a line through a point, at rest: what a swing
   * about the hands or a tilt about an edge works against.
   *
   * @param through A point of the line in the model's space, metres.
   * @param direction The line's direction; any length.
   * @returns The moment in kg m squared, or the finding for a visual-only model or invalid line.
   */
  public moment(
    through: IAutoMovieVector3,
    direction: IAutoMovieVector3,
  ): AutoMovieArchetype.IAdmission<number> {
    return AutoMovieCoreCompiledModel.moment(this.rest, through, direction);
  }

  /**
   * The moment of inertia, about a turning joint's axis, of all it carries at
   * rest, the parts on joints that ride it too.
   *
   * @param id The joint's id.
   * @returns The moment in kg m squared, or the finding on the joint or on its
   *   masses.
   */
  public jointMoment(id: Id): AutoMovieArchetype.IAdmission<number> {
    return AutoMovieCoreCompiledModel.jointMoment(this.rest, id);
  }

  /** Read the rest inertia and friction torque at a declared pull site. */
  public jointResistance(
    id: Id,
    pull: IAutoMovieCompiledModel.IPull<Id>,
  ): AutoMovieArchetype.IAdmission<IAutoMovieHingeResistance> {
    return AutoMovieCoreCompiledModel.jointResistance(this.rest, id, pull);
  }

  /**
   * The room inside a `cavity`, to judge what goes in and out of it.
   *
   * @param id The cavity's id.
   * @returns The reader of fits and transfers, or the finding on the id.
   */
  public cavity(
    id: Id,
  ): AutoMovieArchetype.IAdmission<IAutoMovieCompiledModelCavity> {
    return AutoMovieCoreCompiledModel.prepareCavity(
      this.rest,
      id,
      this.reader,
    );
  }

  /**
   * A joint's runs among the things that could stop it, such as a lid over what
   * its case holds.
   *
   * @param id The joint's id.
   * @returns The reader of a run, whose value is the first contact or null for
   *   a clear one, or the finding on the joint.
   */
  public sweep(
    id: Id,
  ): ReturnType<typeof AutoMovieCoreCompiledModel.prepareSweep> {
    return AutoMovieCoreCompiledModel.prepareSweep(
      this.rest,
      id,
      this.reader,
    );
  }

  /**
   * What a hit leaves of this archetype at rest: its remainder and its
   * fragments, each an archetype, or null when it does not break.
   *
   * @param hit The hit's energy and momentum, and the point it strikes.
   * @returns The remainder, null when every part breaks off, each fragment and
   *   the motion they all leave with; null when no fracture sets or no calibrated
   *   `contact.fracture` threshold are declared, or the hit is below that
   *   threshold. An invalid hit or fragment carries its findings and a null value.
   */
  public broken(
    hit: AutoMovieArchetypeFracture.IHit,
  ): AutoMovieArchetype.IAdmission<
    AutoMovieArchetypeFracture.IPieces<Id, Dimension> | null
  > {
    const split = AutoMovieCoreCompiledModel.split<Id, Dimension>(
      this.rest,
      hit,
    );
    if (!split.success) return split;
    if (split.value === null) return { ...split, value: null };
    // Only a model with mass breaks, and each of its pieces has mass.
    const piece = (
      model: IAutoMovieCompiledModel<Id, Dimension>,
    ): AutoMovieArchetype<Id, Dimension> =>
      new AutoMovieArchetype(model as AutoMovieArchetype.IProps<Id, Dimension>);
    return {
      ...split,
      value: {
        remainder:
          split.value.remainder === null ? null : piece(split.value.remainder),
        fragments: split.value.fragments.map(({ id, model }) => ({
          id,
          archetype: piece(model),
        })),
        velocity: split.value.velocity,
        angularVelocity: split.value.angularVelocity,
      },
    };
  }
}

/** Companion types of {@link AutoMovieArchetype}. */
export namespace AutoMovieArchetype {
  /** A finished value, or a null value with the findings on its input. */
  export type IAdmission<Value> = IAutoMovieResult<Value, IAutoMovieArchetypeError, null>;

  /** A compiled model at one articulation state. */
  export interface IArticulated<Id extends string, Dimension extends string> {
    /** Core's reader of the model. */
    reader: IAutoMovieCompiledModelReader<Id, Dimension>;

    /** The model at the state, as the reader posed it. */
    pose: IAutoMovieCompiledModelPose<Id>;

    /** The travels that were set. */
    state: Partial<Record<Id, number>>;
  }

  /** A generated model or recoverable findings on its authored inputs. */
  export type IConstruction<Id extends string, Dimension extends string> =
    IAdmission<AutoMovieArchetype<Id, Dimension>>;

  /** A compiled model at rest, as {@link IAutoMovieArchetypeProps} records it. */
  export type IProps<
    Id extends string,
    Dimension extends string,
    Physical extends IAutoMovieCompiledModel.IMassProperties | null =
      IAutoMovieCompiledModel.IMassProperties,
  > = IAutoMovieArchetypeProps<Id, Dimension, Physical>;
}
