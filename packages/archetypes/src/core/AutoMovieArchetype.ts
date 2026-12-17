import { AutoMovieCoreModelCompiler } from "@automovie/core";
import type {
  AutoMovieAcousticMaterial,
  IAutoMovieAffordance,
  IAutoMovieArchetypeError,
  IAutoMovieArticulationSite,
  IAutoMovieBody,
  IAutoMovieCompiledModel,
  IAutoMovieEntity,
  IAutoMovieMaterial,
  IAutoMovieModel,
  IAutoMovieModelDeclaration,
  IAutoMovieModelPart,
  IAutoMoviePhysicalShape,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IArchetypePose } from "../internal/articulated-placement/IArchetypePose";
import type { IPreparedArchetypePose } from "../internal/articulated-placement/IPreparedArchetypePose";
import { prepareArchetypeContactReader } from "../internal/articulated-placement/prepareArchetypeContactReader";
import { prepareLinkedArchetypeParts } from "../internal/articulated-placement/prepareLinkedArchetypeParts";
import { preparePoseArchetype } from "../internal/articulated-placement/preparePoseArchetype";
import { readModelArticulationTravel } from "../internal/articulated-placement/readModelArticulationTravel";
import { reposeArchetype } from "../internal/articulated-placement/reposeArchetype";
import { resolveModelSpanState } from "../internal/articulated-placement/resolveModelSpanState";
import { travelsArticulationArchetype } from "../internal/articulated-placement/travelsArticulationArchetype";
import { archetypeAffordance } from "../internal/model-assembly/archetypeAffordance";
import { checkArchetypeIds } from "../internal/model-assembly/checkArchetypeIds";
import { createArchetypeBody } from "../internal/model-assembly/createArchetypeBody";
import { detachArchetypeContacts } from "../internal/model-assembly/detachArchetypeContacts";
import { publishArchetypePart } from "../internal/model-assembly/publishArchetypePart";
import type { ArchetypeShapesReader } from "../internal/path-clearance/ArchetypeShapesReader";
import { prepareArchetypeShapeReader } from "../internal/path-clearance/prepareArchetypeShapeReader";
import { breakArchetypeModel } from "../internal/physical-properties/breakArchetypeModel";
import { readArchetypeMoment } from "../internal/physical-properties/readArchetypeMoment";
import { resolveModelPartFriction } from "../internal/physical-properties/resolveModelPartFriction";
import { readArchetypeOperation } from "../internal/seeded-parameters/readArchetypeOperation";
import type { AutoMovieArchetypeArticulation } from "./AutoMovieArchetypeArticulation";
import type { AutoMovieArchetypeConvexCell } from "./AutoMovieArchetypeConvexCell";
import type { AutoMovieArchetypeDrawSession } from "./AutoMovieArchetypeDrawSession";
import { AutoMovieArchetypeFracture } from "./AutoMovieArchetypeFracture";
import { AutoMovieArchetypeFrame } from "./AutoMovieArchetypeFrame";
import { AutoMovieArchetypeFriction } from "./AutoMovieArchetypeFriction";
import type { AutoMovieArchetypeMass } from "./AutoMovieArchetypeMass";
import { AutoMovieArchetypeMaterial } from "./AutoMovieArchetypeMaterial";
import { AutoMovieArchetypeSite } from "./AutoMovieArchetypeSite";
import { AutoMovieArchetypeSpan } from "./AutoMovieArchetypeSpan";
import type { IAutoMovieArchetypeProps } from "./IAutoMovieArchetypeProps";
import type { IAutoMovieArchetypeRecord } from "./IAutoMovieArchetypeRecord";

/**
 * What a producer returns: a model of one thing people hold, use, sit on, ride
 * or fight with, with typed access to what a person's act reads from it.
 *
 * An archetype is an `IAutoMovieModel`: its own enumerable members are exactly
 * a rigid generated model's (`id`, `name`, `origin`, `parts`, `skeleton`,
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
 *   their leaders and spans laid again between their ends; `travel(id)` gives
 *   any articulation's travel, a follower's included, and `span(id)` a span's
 *   ends and slack. The travels live on the instance only: a serialised posed
 *   archetype is a picture of that pose and carries no state, so articulate
 *   from the archetype a producer returned, never from a copy read back;
 * - `dimensions` gives each free dimension and `provenance` its source. Physical
 *   models carry mass, centre and inertia in `properties`. For visual models
 *   both `properties` and `body` are null.
 * - `shapes()` gives colliders for a hand to close on, and `placed(id,
 *   placement)` a contact's frame in the world;
 * - `surface(part)` gives what a part's surface is made of and `friction(part,
 *   against)` its measured friction against another material, while `body`
 *   carries the static and kinetic friction of what the model rests on against
 *   its ground ({@link AutoMovieArchetypeFriction}). Lengths are metres, masses
 *   kilograms and angles degrees. The model's space has `+Y` up and `+Z` to the
 *   front of a thing that has one; an archetype that stands on the floor has
 *   its origin on the floor.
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
  Physical extends AutoMovieArchetypeMass.IProperties | null =
    AutoMovieArchetypeMass.IProperties,
> implements IAutoMovieModel {
  /** Model id, unique in a scene; the producer's `id` parameter or its own name. */
  public readonly id: string;

  /** Readable name of the thing, such as `dining chair`. */
  public readonly name: string | null;

  /** Always generated: the geometry is fully described by `parts`. */
  public readonly origin: "generated" = "generated" as const;

  /** The primitive or convex-cell parts at the current articulation state. */
  public readonly parts: IAutoMovieModelPart[];

  /**
   * Always null: an archetype is a rigid or articulated object, never a
   * humanoid rig.
   */
  public readonly skeleton: null = null;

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

  /** Shared empty travel map for rest-pose and reposed construction. */
  static readonly #EMPTY_TRAVELS: ReadonlyMap<string, number> = new Map();

  /** What the producer built, at rest. */
  readonly #rest: AutoMovieArchetype.IProps<Id, Dimension, Physical>;

  /** Local shape data shared by this model's articulation states. */
  readonly #readShapes: ArchetypeShapesReader | undefined;

  /** The rest model's fixed articulation inputs. */
  readonly #pose: IPreparedArchetypePose<Id>;

  /** The colliders at this model's current placements. */
  readonly #shapes: (() => IAutoMoviePhysicalShape[]) | undefined;

  /** Local shape data for a subclass that creates a new articulation state. */
  protected get preparedShapes(): ArchetypeShapesReader | undefined {
    return this.#readShapes;
  }

  /** The fixed pose reader for a subclass with the same rest model. */
  protected get preparedPose(): IPreparedArchetypePose<Id> {
    return this.#pose;
  }

  /** Admits a requested pose against the existing model's rest geometry. */
  protected admitArticulation(
    state: Partial<Record<Id, number>>,
  ): AutoMovieArchetype.IAdmission<IArchetypePose<Id>> {
    return this.#pose(travelsArticulationArchetype(state));
  }

  /** The travel of each articulation that is away from rest. */
  readonly #state: Partial<Record<Id, number>>;

  /** Every articulation's travel at this state, set or followed. */
  readonly #travels: ReadonlyMap<string, number>;

  /**
   * An archetype from what a producer built, at an articulation state.
   *
   * @param props Rest declarations handed over by the producer. Public poses
   *   own their rigid placements, contacts and flat material colours. Geometry
   *   and admitted convex cells retain identity. A part skin keeps an immutable
   *   bind frame as its joints move.
   * @param state The travel of each articulation; at rest when absent.
   * @param readShapes The shape reader from the model's earlier pose.
   * @param pose The pose reader for the same rest model.
   * @param admission A newly owned, admitted pose of the same model and state.
   * @throws {Error} For duplicate part IDs or duplicate contact IDs.
   * @throws {IAutoMovieArchetypeError} For unsupported travels, invalid line
   *   geometry or incompatible held contacts.
   */
  public constructor(
    props: AutoMovieArchetype.IProps<Id, Dimension, Physical>,
    state: Partial<Record<Id, number>> = {},
    readShapes?: ArchetypeShapesReader,
    pose?: IPreparedArchetypePose<Id>,
    admission?: IArchetypePose<Id>,
  ) {
    if (pose === undefined)
      checkArchetypeIds(props.archetype, props.parts, props.affordances);
    this.#pose = pose ?? preparePoseArchetype(props);
    const posed: IArchetypePose<Id> =
      admission ??
      readArchetypeOperation(
        this.#pose(
          Object.keys(state).length === 0
            ? AutoMovieArchetype.#EMPTY_TRAVELS
            : travelsArticulationArchetype(state),
        ),
      );
    this.id = props.id;
    this.name = props.name;
    this.parts = posed.parts.map(
      (part: IAutoMovieModelPart, index: number): IAutoMovieModelPart =>
        publishArchetypePart(part, props.parts[index]),
    );
    this.#travels = posed.travels;
    this.body = createArchetypeBody<Physical>(props);
    this.affordances = posed.affordances;
    detachArchetypeContacts(this.affordances);
    this.materials = props.materials.map(
      (material: IAutoMovieMaterial): IAutoMovieMaterial => ({
        ...material,
        baseColor: { ...material.baseColor },
        emissive: material.emissive === null ? null : { ...material.emissive },
      }),
    );
    this.acoustic = props.acoustic;
    this.#rest = props;
    this.#readShapes = prepareArchetypeShapeReader(props, readShapes);
    this.#shapes = this.#readShapes?.(
      this.parts,
      props.parts,
      props.spans.length !== 0,
    );
    this.#state = { ...state };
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
    Physical extends AutoMovieArchetypeMass.IProperties | null =
      AutoMovieArchetypeMass.IProperties,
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
    return this.#rest.archetype;
  }

  /**
   * The value of each free dimension this variant has, in the unit of its band:
   * drawn from the seed, or fixed by a parameter. A dimension the variant
   * lacks, as a stool lacks a back height, is absent.
   */
  public get dimensions(): Readonly<Partial<Record<Dimension, number>>> {
    return this.#rest.dimensions;
  }

  /**
   * Where the dimensions came from: the band each drawn dimension was drawn in,
   * and the model picked on each axis, by axis. A figure a model gives has no
   * band; its model's name is the record.
   */
  public get provenance(): AutoMovieArchetypeDrawSession.IProvenance<Dimension> {
    return this.#rest.provenance;
  }

  /** Rest mass, centre of mass and inertia, or null for a visual-only model. */
  public get properties(): Physical {
    return this.#rest.properties;
  }

  /**
   * Each part's own mass, kilograms, by part id, under the producer's total
   * mass and its measured or volume shares;
   * a part without solid volume weighs nothing. The masses sum to
   * `properties.mass`.
   *
   * Use it to weigh a group of parts, such as the parts one link of the
   * model's entity carries (`IAutoMovieLinkBody`), without re-deriving the
   * producer's mass distribution.
   */
  public get masses(): Readonly<Record<string, number>> {
    return this.#rest.masses;
  }

  /**
   * What the producer built the model from (`IAutoMovieArchetypeRecord`), kept
   * through every pose and articulation; undefined for a producer that
   * publishes none.
   */
  public get record(): IAutoMovieArchetypeRecord | undefined {
    return this.#rest.record;
  }

  /** Producer-owned convex wall cells, shared with placed assemblies. */
  public get convexCells(): AutoMovieArchetypeConvexCell.Table {
    return this.#rest.cells;
  }

  /**
   * The physical reference material declared by the producer; null for a mixed
   * assembly, independently of optical colours or per-part friction surfaces.
   */
  public get physicalMaterial(): AutoMovieArchetypeMaterial.Kind | null {
    return this.#rest.material;
  }

  /**
   * The travel of each articulation that was set, by id; a follower's is read
   * through `travel`.
   */
  public get state(): Partial<Record<Id, number>> {
    return this.#state;
  }

  /** Whether the resolved model declares any articulation, including at rest. */
  public get hasArticulations(): boolean {
    return this.#travels.size > 0;
  }

  /** The spans this archetype lays between moving frames, at rest. */
  public get spans(): readonly AutoMovieArchetypeSpan.ISpan[] {
    return this.#rest.spans;
  }

  /**
   * An articulation's travel at this state: the travel set for a leader, 0 for
   * one not set, and the travel its leader gives a follower.
   *
   * @param id The articulation's id.
   * @returns The travel, degrees for the turning kinds and metres for the
   *   others.
   * For an unknown articulation, returns the model's available choices.
   */
  public travel(id: Id): AutoMovieArchetype.IAdmission<number> {
    return readModelArticulationTravel(this.#rest.archetype, this.#travels, id);
  }

  /**
   * One of the archetype's spans at the current articulation state: where its
   * ends are and whether it is slack.
   *
   * @param id The span's part id.
   * @returns Its model-space state, or the declared alternatives when the span is absent.
   */
  public span(
    id: string,
  ): AutoMovieArchetype.IAdmission<AutoMovieArchetypeSpan.IState> {
    return resolveModelSpanState(
      this.#rest.archetype,
      this.name ?? this.id,
      this.#rest.spans,
      this.parts,
      this.affordances,
      id,
    );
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
    const result: AutoMovieArchetype.IAdmission<IAutoMovieAffordance> = this.affordanceResult(
      id,
    );
    if (!result.success) throw result.errors[0]!;
    return result.value;
  }

  /** Read an authored contact id and report the declared alternatives when absent. */
  public affordanceResult(
    id: string,
  ): AutoMovieArchetype.IAdmission<IAutoMovieAffordance> {
    return archetypeAffordance(this, id, this.#rest.archetype);
  }

  /**
   * A contact site on an affordance, by coordinates over its extent as
   * {@link AutoMovieArchetypeSite} defines them.
   *
   * @param id The affordance id.
   * @param u The first coordinate, 0 to 1; the middle when absent.
   * @param v The second coordinate, 0 to 1; the middle when absent.
   * @returns The site's frame in the model's space.
   * @throws {IAutoMovieArchetypeError} For an unknown id, or a coordinate
   *   outside 0 to 1.
   */
  public site(id: Id, u?: number, v?: number): IAutoMovieTransform {
    return readArchetypeOperation(
      AutoMovieArchetypeSite.at(this.#rest.archetype, this.affordance(id), u, v),
    );
  }

  /** Read an authored site with its contact or coordinate findings. */
  public siteResult(
    id: string,
    u?: number,
    v?: number,
  ): AutoMovieArchetype.IAdmission<IAutoMovieTransform> {
    const contact: AutoMovieArchetype.IAdmission<IAutoMovieAffordance> = this.affordanceResult(
      id,
    );
    return contact.success
      ? AutoMovieArchetypeSite.at(this.#rest.archetype, contact.value, u, v)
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
    return AutoMovieArchetypeFrame.compose(
      placement,
      this.affordance(id).frame,
    );
  }

  /**
   * This archetype with its articulations at stated travels.
   *
   * @param state One input per coupled degree of freedom, by its leader or an
   *   explicitly reversible follower, degrees for turning kinds and metres for
   *   translating kinds. An independent articulation not listed is at rest,
   *   whatever this archetype's own state.
   * @returns A new archetype; this one is unchanged.
   * If a travel or coupled input is refused, the original model is the
   * usable pose returned with those findings.
   */
  public articulate(
    state: Partial<Record<Id, number>>,
  ): IAutoMovieResult<AutoMovieArchetype<Id, Dimension, Physical>, IAutoMovieArchetypeError> {
    const admission = this.admitArticulation(state);
    return admission.success
      ? {
          success: true,
          value: new AutoMovieArchetype<Id, Dimension, Physical>(
            this.#rest,
            state,
            this.#readShapes,
            this.#pose,
            admission.value,
          ),
        }
      : { ...admission, value: this };
  }

  /**
   * Prepare selected contact frames for ordinary rigid archetypes; subclasses
   * and flexible spans need the complete pose.
   */
  public static projection(
    model: AutoMovieArchetype<
      string,
      string,
      AutoMovieArchetypeMass.IProperties | null
    >,
  ): AutoMovieArchetypeArticulation.Project | undefined {
    if (
      !AutoMovieArchetype.#usesDefaultArticulation(model) ||
      model.#rest.spans.length
    )
      return undefined;
    return model.#pose.project;
  }

  /**
   * Accept the built-in projection for base archetypes that use the original articulation reader.
   */
  static #usesDefaultArticulation(model: object): boolean {
    return (
      #rest in model &&
      Object.getPrototypeOf(model) === AutoMovieArchetype.prototype &&
      !Object.hasOwn(model, "articulate")
    );
  }

  /**
   * Prepare a model-space reader for a single named contact at absolute
   * travels. Spans can share the direct reader while their anchors stay in the
   * frames the model already admitted. Held span contacts use the full pose.
   * Bind a name with `select` to distinguish a missing contact and invalid
   * travels from a request that still needs the complete pose.
   */
  public prepareArticulateSite():
    | IAutoMovieArticulationSite<Readonly<Partial<Record<string, number>>>>
    | undefined {
    if (!AutoMovieArchetype.#usesDefaultArticulation(this)) return undefined;
    return prepareArchetypeContactReader(
      this.#rest.spans,
      this.#rest.affordances,
      this.#travels,
      this.#pose.project,
      this.affordances,
    );
  }

  /**
   * Bind a link-driven model whose rig supplies every contact frame.
   * Each read admits all spans and held axes before returning. Only model()
   * needs the remaining rigid placements and a published archetype.
   * Keep the model and link frames unchanged while reading the pose.
   *
   * @returns A reader for this rest pose, or undefined for an articulated
   *   source that needs the full articulation graph.
   */
  public prepareLinkedPose<Link extends string>(
    entity: IAutoMovieEntity<Link>,
    rest: Readonly<Record<Link, IAutoMovieRigidTransform>>,
  ): ((links: Readonly<Record<Link, IAutoMovieRigidTransform>>, frames: readonly IAutoMovieTransform[]) => {
    frame(id: Id): IAutoMovieTransform;
    model(): AutoMovieArchetype<Id, Dimension, Physical>;
  }) | undefined {
    if (this.reposed !== AutoMovieArchetype.prototype.reposed ||
        Object.keys(this.#state).length !== 0 ||
        this.parts.length !== this.#rest.parts.length ||
        this.parts.some((part, i) => part.id !== this.#rest.parts[i]!.id)) return undefined;
    for (const travel of this.#travels.values())
      if (travel !== 0) return undefined;
    const place = prepareLinkedArchetypeParts(
      this,
      entity,
      rest,
      this.#rest.spans,
    );
    return (links, frames) => {
      const { parts, complete } = place(links);
      const props = reposeArchetype(this.#rest, parts, frames);
      const pose = preparePoseArchetype(props, this.#pose.spans, this.#travels);
      const admitted = readArchetypeOperation(
        pose(AutoMovieArchetype.#EMPTY_TRAVELS),
      );
      let published: AutoMovieArchetype<Id, Dimension, Physical> | undefined;
      const model = (): AutoMovieArchetype<Id, Dimension, Physical> => {
        if (published === undefined) {
          complete(admitted.parts);
          published = new AutoMovieArchetype<Id, Dimension, Physical>(
            props, {}, this.#readShapes, pose, admitted,
          );
        }
        return published;
      };
      return {
        frame: (id) => {
          const contact = admitted.affordances.find((a) => a.id === id);
          return AutoMovieArchetypeFrame.copy(
            (contact ?? model().affordance(id)).frame,
          );
        },
        model,
      };
    };
  }

  /**
   * This archetype with its rest parts replaced, keeping identity, materials,
   * dimensions and rest mass properties. A rig may supply current contact
   * frames; omitted frames use declared material owners or rest origins.
   * Declared spans are rebuilt and explicitly held line axes follow their
   * current geometry.
   *
   * @param parts The parts in the new pose, in the model's space; the same ids
   *   as this archetype's.
   * @param frames Complete carrier contact frames, one at the place of each
   *   contact in this archetype's affordances, or omitted to retain rest
   *   origins; explicit held-span tangents are derived afterward.
   * @returns A new archetype at rest in that pose; this one is unchanged.
   */
  public reposed(
    parts: IAutoMovieModelPart[],
    frames?: readonly IAutoMovieTransform[],
  ): AutoMovieArchetype<Id, Dimension, Physical> {
    const reposedProps = reposeArchetype(this.#rest, parts, frames);
    const sameOrder: boolean =
      parts.length === this.#rest.parts.length &&
      parts.every(
        (part: IAutoMovieModelPart, index: number): boolean =>
          part.id === this.#rest.parts[index]!.id,
      );
    let zeroRestTravels: ReadonlyMap<string, number> | undefined;
    if (sameOrder && Object.keys(this.#state).length === 0) {
      let allZero: boolean = true;
      for (const value of this.#travels.values()) {
        if (value !== 0) {
          allZero = false;
          break;
        }
      }
      if (allZero) zeroRestTravels = this.#travels;
    }
    const reusedSpans = sameOrder ? this.#pose.spans : undefined;
    return new AutoMovieArchetype<Id, Dimension, Physical>(
      reposedProps,
      {},
      this.#readShapes,
      reusedSpans !== undefined || zeroRestTravels !== undefined
        ? preparePoseArchetype(reposedProps, reusedSpans, zeroRestTravels)
        : undefined,
    );
  }

  /**
   * What a part's surface is made of.
   *
   * @param part The part's id.
   * @returns The material its producer declared, or null when it declared none.
   */
  public surface(part: string): AutoMovieArchetypeFriction.Material | null {
    return Object.hasOwn(this.#rest.surfaces, part)
      ? (this.#rest.surfaces[part] ?? null)
      : null;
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
    against: AutoMovieArchetypeFriction.Material,
  ): AutoMovieArchetype.IAdmission<AutoMovieArchetypeFriction.ICoefficients> {
    return resolveModelPartFriction(
      this.surface(part),
      this.#rest.archetype,
      this.name ?? this.id,
      part,
      this.#rest.surfaces,
      against,
    );
  }

  /**
   * The archetype's colliders at the current articulation state, in the model's
   * space.
   *
   * @returns The admitted part solids, or an empty list for a visual-only
   *   model.
   */
  public shapes(): IAutoMoviePhysicalShape[] {
    return this.#shapes?.() ?? [];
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
    return readArchetypeMoment(this, this.#rest.properties, through, direction);
  }

  /**
   * What a hit leaves of this archetype at rest: its remainder and its
   * fragments, each an archetype, or null when it does not break.
   *
   * @param hit The hit's energy and momentum.
   * @returns The remainder, null when every part breaks off, and each fragment
   *   with its velocity; null when no fracture sets or no calibrated
   *   `contact.fracture` threshold are declared, or the hit is below that
   *   threshold. An invalid hit or fragment carries its findings and a null value.
   */
  public broken(
    hit: AutoMovieArchetypeFracture.IHit,
  ): AutoMovieArchetype.IAdmission<AutoMovieArchetypeFracture.IPieces<Id, Dimension> | null> {
    return breakArchetypeModel(this.#rest, hit);
  }
}

/** Companion types of {@link AutoMovieArchetype}. */
export namespace AutoMovieArchetype {
  /** An admitted construction state or a null value with input findings. */
  export type IAdmission<Value> = IAutoMovieResult<Value, IAutoMovieArchetypeError, null>;

  /** The outputs an archetype can supply in its own coordinate system. */
  export interface IOutputs<Id extends string, Dimension extends string> {
    /** Contact and its local extent. */
    affordance: IAutoMovieAffordance<Id>;
    /** One admitted travel state for repeated model-space contact reads. */
    projection: AutoMovieArchetypeArticulation.IProjection;
    /** Site frame in model metres. */
    site: IAutoMovieTransform;
    /** Total mass in kilograms. */
    totalMass: number;
    /** Selected solid's mass in kilograms. */
    partMass: number;
    /** Common centre in model metres. */
    centerOfMass: IAutoMovieVector3;
    /** Total, common centre and complete inertia tensor. */
    properties: AutoMovieArchetypeMass.IProperties;
    /** Complete independently owned publication. */
    model: AutoMovieArchetype<Id, Dimension>;
  }

  /** Select one output and provide only its operands. */
  export type IRequest<
    Id extends string,
    K extends keyof IOutputs<Id, string> = keyof IOutputs<Id, string>,
  > = {
    [P in K]: { type: P } & (
      P extends "affordance" ? { id: Id } :
      P extends "projection" ? {
        /** Absolute travels, with absent independent drives at rest. */
        state: Partial<Record<Id, number>>;
      } :
      P extends "site" ? {
        /** Contact whose extent supplies the local axes. */
        id: Id;
        /**
         * First normalized coordinate. Defaults to 0.5.
         *
         * @minimum 0
         * @maximum 1
         */
        u?: number;
        /**
         * Second normalized coordinate. Defaults to 0.5.
         *
         * @minimum 0
         * @maximum 1
         */
        v?: number;
      } :
      P extends "partMass" ? { part: string } : Record<never, never>
    );
  }[K];

  /** One immutable input snapshot, valid across later edits. */
  export interface IView<Id extends string, Dimension extends string> {
    /**
     * Admit all parameters before computing the requested result. The first
     * accepted request makes this edit available for reuse. Failed requests
     * preserve previous successes. A selected fact certifies only its own work.
     *
     * @param request The output and its selection. A site defaults to its middle.
     * @returns A detached result or the ordered findings with a null value.
     * @throws {Error} For invalid producer data or unrepresentable mass arithmetic.
     */
    read<K extends keyof IOutputs<Id, Dimension>>(
      request: IRequest<Id, K>,
    ): IAdmission<IOutputs<Id, Dimension>[K]>;
  }

  /** A reader for a single live instance. */
  export interface IReader<
    Params,
    Id extends string,
    Dimension extends string,
  > {
    /**
     * Capture a complete replacement by reading each field in the producer's
     * declared order once. Missing values follow the factory defaults.
     *
     * @param params Complete parameters for this edit.
     * @param seed Seed for omitted dimensions and size, or omit for midpoints
     *   and the first size.
     * @returns A view that cannot overwrite a later accepted edit.
     * @throws {Error} Propagates exceptions from input accessors.
     */
    edit(params: Params, seed?: number): IView<Id, Dimension>;
  }

  /** A generated model or recoverable findings on its authored inputs. */
  export type IConstruction<Id extends string, Dimension extends string> =
    IAdmission<AutoMovieArchetype<Id, Dimension>>;

  /**
   * What a producer built: the archetype at rest, as
   * {@link IAutoMovieArchetypeProps} records it.
   */
  export type IProps<
    Id extends string,
    Dimension extends string,
    Physical extends AutoMovieArchetypeMass.IProperties | null =
      AutoMovieArchetypeMass.IProperties,
  > = IAutoMovieArchetypeProps<Id, Dimension, Physical>;
}
