import * as archetypes from "@automovie/archetypes";
import type { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieArchetypeError,
  IAutoMovieError,
  IAutoMovieModelDeclaration,
  IAutoMovieMotionMovement,
  IAutoMovieTransform,
  IAutoMovieResult,
} from "@automovie/interface";

import { prepareGalleryModel } from "./prepareGalleryModel";

/** What every public archetype owner's name starts with. */
const OWNER_PREFIX: string = "AutoMovieArchetype";

/**
 * Stable authored IDs of producers an owner publishes beside `.create`, by
 * owner and member, so saved scenes keep their pre-namespace IDs.
 */
const STABLE_MEMBER_IDS: Readonly<
  Record<string, Readonly<Record<string, string>>>
> = {
  AutoMovieArchetypeInstrument: {
    createCymbal: "createCymbal",
    createDrumstick: "createDrumstick",
    createViolinBow: "createViolinBow",
  },
  AutoMovieArchetypeRailCarriage: { createPlatform: "createRailPlatform" },
  AutoMovieArchetypeWheelService: {
    createHub: "createWheelHub",
    createWheel: "createServiceWheel",
    createFastener: "createWheelFastener",
    createWrench: "createLugWrench",
    createJack: "createServiceJack",
  },
};

/** The website's local resolver for the installed archetype package. */
export namespace ArchetypeRegistry {
  /** A model the website can display or place. */
  export type Model = prepareGalleryModel.IModel;

  /** Pose a compiled model's joints in their authored units. */
  export const pose = prepareGalleryModel.pose;

  /** A factory and only the metadata website consumers use. */
  export interface IFactory {
    /** Stable authored producer ID, or its parent ID plus a variant. */
    id: string;
    /** Source expression used in generated scene code. */
    expression: string;
    /** The installed producer with its declared construction outcome. */
    call: InstalledFactory;
    /** The selector parameter and supported variant IDs. */
    variant: IVariant;
    /** Parameters stated by the package for a gallery reference. */
    reference?: Record<string, unknown> | (() => Record<string, unknown>);
    /** Concrete factories exposed by a dispatcher. */
    producers: Readonly<Record<string, IFactory>>;
    /** Selector translation for legacy dispatcher variants. */
    producerVariants?: Readonly<Record<string, string>>;
  }

  /** A producer's selector. */
  export interface IVariant {
    /** `kind`, `frame`, `format`, `model`, or empty for one form. */
    key: string;
    /** Supported values, in package order. */
    values: readonly string[];
  }

  /** Metadata a producer or its owning namespace publishes for dispatch. */
  interface IFactoryMetadata {
    KINDS?: readonly string[];
    FRAMES?: readonly string[];
    FORMATS?: readonly string[];
    MODELS?: readonly string[];
    REFERENCE?: IFactory["reference"];
    PRODUCERS?: Readonly<Record<string, unknown>>;
    PRODUCER_VARIANTS?: Readonly<Record<string, string>>;
  }

  /** One family of actual package factories. */
  export interface IFamily {
    /** Stable group ID. */
    id: string;
    /** Factories in the order the family lists their owners. */
    factories: readonly IFactory[];
  }

  /** A factory's original installed return contract. */
  type InstalledFactory = (
    params: Record<string, unknown>,
    seed?: number,
  ) => IAutoMovieModelDeclaration;

  /** A package export associated with a stable authored root ID. */
  interface IRoot extends Pick<IFactory, "id" | "expression"> {
    call: InstalledFactory;
  }

  /** Installed roots under one family ID. */
  interface IFamilyRoots {
    id: string;
    roots: IRoot[];
  }

  /** Registration order and direct lookup of the same installed producers. */
  interface IRegistration {
    families: IFamilyRoots[];
    byId: ReadonlyMap<string, IRoot>;
    ids: readonly string[];
    /** Each owner's public name by its `create`, which dispatcher tables cite. */
    owners: ReadonlyMap<InstalledFactory, string>;
  }

  let registration: IRegistration | undefined;

  /** Register the installed function bindings when a factory is first requested. */
  function registered(): IRegistration {
    if (registration !== undefined) return registration;
    const byId: Map<string, IRoot> = new Map();
    const owners: Map<InstalledFactory, string> = new Map();
    const ids: string[] = [];
    const families: IFamilyRoots[] = Object.entries(
      archetypes.AutoMovieArchetypeFamilies,
    ).map(([family, exports]): IFamilyRoots => {
      const roots: IRoot[] = [];
      for (const [name, owner] of Object.entries<unknown>(exports)) {
        if (!isRecord(owner)) continue;
        // The public name states the ID, so publishing an owner registers it.
        const members: [string, string][] = [
          ["create", `create${name.slice(OWNER_PREFIX.length)}`],
          ...Object.entries<string>(STABLE_MEMBER_IDS[name] ?? {}),
        ];
        for (const [member, id] of members) {
          const factory: unknown = owner[member];
          if (!isFactory(factory)) continue;
          const root: IRoot = {
            id,
            expression: `archetypes.${name}.${member}`,
            call: factory,
          };
          roots.push(root);
          ids.push(id);
          if (!byId.has(id)) byId.set(id, root);
          if (member === "create") owners.set(factory, name);
        }
      }
      return { id: family, roots };
    });
    return (registration = { families, byId, ids, owners });
  }

  /** Resolves the package's model-producing exports by their source family. */
  export function families(): readonly IFamily[] {
    return registered().families.map(
      ({ id, roots }): IFamily => ({
        id,
        factories: roots.map(({ id, expression, call }): IFactory =>
          record(id, expression, call),
        ),
      }),
    );
  }

  /** Resolves a saved producer ID against the installed package and aliases. */
  export function get(id: string): IFactory | undefined {
    const separator: number = id.indexOf(".");
    if (separator !== -1) {
      let found: IFactory | undefined = get(id.slice(0, separator));
      for (const part of id.slice(separator + 1).split(".")) {
        if (found === undefined || !Object.hasOwn(found.producers, part))
          return undefined;
        found = found.producers[part];
      }
      return found;
    }
    const root: IRoot | undefined = registered().byId.get(id);
    return root === undefined
      ? undefined
      : record(root.id, root.expression, root.call);
  }

  /** Every stable root and nested factory ID in the family table. */
  export function factoryIds(): string[] {
    function collect(factory: IFactory): string[] {
      return [factory.id, ...Object.values(factory.producers).flatMap(collect)];
    }
    return families().flatMap((family: IFamily) =>
      family.factories.flatMap(collect),
    );
  }

  /** Stable top-level producer IDs available through the installed package. */
  export function rootIds(): string[] {
    return [...registered().ids];
  }

  /** Builds through the same lookup used for readiness and gallery rendering. */
  export function build(
    id: string,
    params: Record<string, unknown>,
    seed?: number,
    compiler?: AutoMovieCompiler,
  ): Model {
    return drawable(prepare(id, params, seed, compiler));
  }

  /** Build as {@link build} does and hand on what is wrong with the model. */
  export function prepare(
    id: string,
    params: Record<string, unknown>,
    seed?: number,
    compiler?: AutoMovieCompiler,
  ): IAutoMovieResult<Model, IAutoMovieError, Model | null> {
    const found: IFactory | undefined = get(id);
    return found === undefined ? missingProducer(id) : construct(found, params, seed, compiler);
  }

  /**
   * Build only the validated model declaration without running a compiler
   * session, for callers that hand the declaration directly to another compiler
   * service (such as `compiler.motion.author.prepare`).
   */
  export function declare(
    id: string,
    params: Record<string, unknown>,
    seed?: number,
  ): IAutoMovieModelDeclaration {
    const found: IFactory | undefined = get(id);
    return requireValue(found === undefined ? missingProducer(id) : declareFrom(found, params, seed));
  }

  /** Preserve an unpublished producer and its placed subject for authored readers. */
  export function missingProducer(
    producer: string,
    subject: string = producer,
  ): IAutoMovieResult.IFailure<null, IAutoMovieArchetypeError> {
    return { success: false, value: null, errors: [{
      domain: "archetype", kind: "parameter", severity: "error",
      archetype: producer, axis: "producer", path: "producer", value: producer,
      expected: "a published archetype producer",
      reason: `The installed @automovie/archetypes has no producer named ${producer}`,
      fix: "Choose a producer from the installed gallery.",
      feasible: null, location: { subject },
    }] };
  }

  /** Identify an archetype finding from a producer. */
  export function isArchetypeError(error: unknown): error is IAutoMovieArchetypeError {
    return typeof error === "object" && error !== null &&
      "domain" in error && error.domain === "archetype";
  }

  /** Name the producer, failed axis, and authored correction. */
  export function describeError(error: IAutoMovieArchetypeError): string {
    return `${error.archetype} ${error.axis}: ${error.reason}. ${error.fix}`;
  }

  /** Read the model from its installed producer, retaining what is wrong with it. */
  export function construct(
    producer: IFactory,
    params: Record<string, unknown>,
    seed?: number,
    compiler?: AutoMovieCompiler,
  ): IAutoMovieResult<Model, IAutoMovieError, Model | null> {
    const declared = declareFrom(producer, params, seed);
    if (!declared.success) return declared;
    return prepareGalleryModel(declared.value, compiler);
  }

  /** Build the declaration for one installed producer without compiling it. */
  function declareFrom(
    producer: IFactory,
    params: Record<string, unknown>,
    seed?: number,
  ): IAutoMovieResult<IAutoMovieModelDeclaration, IAutoMovieError, null> {
    const { key, values } = producer.variant;
    const variant: unknown = params[key];
    if (key !== "" && variant !== undefined) {
      if (typeof variant !== "string" || !values.includes(variant))
        return { success: false, value: null, errors: [{
          domain: "archetype",
          kind: "parameter",
          severity: "error",
          archetype: producer.id,
          axis: key,
          path: key,
          value: variant,
          feasible: { kind: "alternatives", values },
          expected: `a published ${key}`,
          reason: `the ${key} does not name one of this producer's forms`,
          fix: `choose a published ${key}`,
        }] };
    }
    try {
      const declaration: IAutoMovieModelDeclaration = producer.call({
        ...params,
        location: { file: "gallery/src/archetypes/ArchetypeRegistry.ts", line: 291, column: 55 },
      }, seed);
      return {
        success: true,
        value: {
          ...declaration,
          draw: { ...declaration.draw, unseeded: "midpoint" },
        },
      };
    } catch (error) {
      if (!isArchetypeError(error)) throw error;
      return { success: false, value: null, errors: [error] };
    }
  }

  /** Read a successful authored archetype result, keeping its full findings on failure. */
  export function requireValue<Value, Fallback>(
    result: IAutoMovieResult<Value, IAutoMovieError, Fallback>,
  ): Value {
    if (!result.success) throw refused(result.errors);
    return result.value;
  }

  /**
   * Take what the compiler could make of a model or a body for staging and checks.
   *
   * What is wrong with it is told by the take, which compiles the same declaration.
   *
   * @throws {Error} The findings, when nothing of it can be drawn.
   */
  export function drawable<Value>(
    result: IAutoMovieResult<Value, IAutoMovieError, Value | null>,
  ): Value {
    if (result.success) return result.value;
    if (result.value === null) throw refused(result.errors);
    return result.value;
  }

  function refused(errors: readonly IAutoMovieError[]): Error {
    return new Error(errors.map((error) => error.domain === "archetype" ? describeError(error) : error.reason).join("\n"));
  }

  export type TrajectoryCapability = "vehicle" | "legged" | "rigid" | "rowing";

  /** Select a driver from the model's gear or rig. The compiler admits its geometry. */
  export function trajectoryCapability(model: Model): TrajectoryCapability | null {
    const gear = model.runningGear;
    if (gear?.type === "hull") return gear.rowers?.length ? "rowing" : null;
    if (gear?.type === "towed" && gear.front !== undefined) return "rigid";
    if (gear !== undefined) return "vehicle";
    if (model.entity?.profile === "quadruped") return "legged";
    return model.declaration.rigidCarrier ? "rigid" : null;
  }

  /** Expression for a scene excerpt or profile, never an execution key. */
  export function findTrajectoryExpression(model: Model): string | undefined {
    switch (trajectoryCapability(model)) {
      case "vehicle": return "AutoMovieMotionVehicle.drive";
      case "legged": return "AutoMovieMotionLegged.move";
      case "rowing": return "AutoMovieMotionRowing.scull";
      case "rigid": return "compiler.motion.program";
      case null: return undefined;
    }
  }

  /**
   * A ride on the film clock, read the same whatever movement carries it.
   */
  export interface IRide {
    /** Parts carried by rig links independently of scalar articulation tracks. */
    linkParts?: readonly string[];

    /** The ride at a film second. */
    at: (seconds: number) => ISample;

    /** The ride's named instants: the trajectory's and any its support adds. */
    instants: readonly IInstant[];

    /** The declared movement when something follows the ride's moving sites. */
    movement?: IAutoMovieMotionMovement;

    /** All model declarations the movement references, including its leaders. */
    models: readonly IAutoMovieModelDeclaration[];
  }

  /** One film second of a ride. */
  export interface ISample {
    /** The vehicle's world frame. */
    placement: IAutoMovieTransform;

    /** Its articulations' travels, by articulation id. */
    state: Partial<Record<string, number>>;

    /**
     * The moved archetype a ride poses beyond its articulations, such as an
     * animal's stride drawn at its legged plan's pose; absent for a vehicle
     * law's ride, whose state alone moves the archetype at rest.
     */
    archetype?: Model;
  }

  /** A ride's named instant. */
  export interface IInstant {
    /** What happens then. */
    label: string;

    /** Its film second. */
    seconds: number;
  }

  /** Reads exact producer metadata and child factory references. */
  function record(
    id: string,
    expression: string,
    factory: InstalledFactory,
  ): IFactory {
    const owner: string | undefined = registered().owners.get(factory);
    const table: string =
      owner === undefined ? expression : `archetypes.${owner}`;
    const metadata: IFactoryMetadata = factoryMetadata(
      owner === undefined ? factory : Reflect.get(archetypes, owner),
    );
    const variant: IVariant =
      metadata.KINDS !== undefined
        ? { key: "kind", values: metadata.KINDS }
        : metadata.FRAMES !== undefined
          ? { key: "frame", values: metadata.FRAMES }
          : metadata.FORMATS !== undefined
            ? { key: "format", values: metadata.FORMATS }
            : metadata.MODELS !== undefined
              ? { key: "model", values: metadata.MODELS }
              : { key: "", values: [] };
    const producers: Record<string, IFactory> = {};
    for (const [name, child] of Object.entries(metadata.PRODUCERS ?? {}))
      if (isFactory(child))
        producers[name] = record(
          `${id}.${name}`,
          `${table}.PRODUCERS[${JSON.stringify(name)}]`,
          child,
        );
    return {
      id,
      expression: owner === undefined ? expression : `${table}.create`,
      call: factory,
      variant,
      ...(metadata.REFERENCE === undefined
        ? {}
        : { reference: metadata.REFERENCE }),
      producers,
      ...(metadata.PRODUCER_VARIANTS === undefined
        ? {}
        : { producerVariants: metadata.PRODUCER_VARIANTS }),
    };
  }

  /** A producer the registry can call. */
  function isFactory(value: unknown): value is InstalledFactory {
    return typeof value === "function";
  }

  /** Reads recognized metadata safely from a producer or producer namespace. */
  function factoryMetadata(value: unknown): IFactoryMetadata {
    if (
      (typeof value !== "function" && typeof value !== "object") ||
      value === null
    )
      return {};
    const owner: object = value;
    const kinds: unknown = Reflect.get(owner, "KINDS");
    const frames: unknown = Reflect.get(owner, "FRAMES");
    const formats: unknown = Reflect.get(owner, "FORMATS");
    const models: unknown = Reflect.get(owner, "MODELS");
    const reference: unknown = Reflect.get(owner, "REFERENCE");
    const producers: unknown = Reflect.get(owner, "PRODUCERS");
    const producerVariants: unknown = Reflect.get(owner, "PRODUCER_VARIANTS");
    return {
      ...(isStringArray(kinds) ? { KINDS: kinds } : {}),
      ...(isStringArray(frames) ? { FRAMES: frames } : {}),
      ...(isStringArray(formats) ? { FORMATS: formats } : {}),
      ...(isStringArray(models) ? { MODELS: models } : {}),
      ...(isReference(reference) ? { REFERENCE: reference } : {}),
      ...(isRecord(producers) ? { PRODUCERS: producers } : {}),
      ...(isStringRecord(producerVariants)
        ? { PRODUCER_VARIANTS: producerVariants }
        : {}),
    };
  }

  /** Whether a value is a non-array object with string-keyed properties. */
  function isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === "object" && value !== null && !Array.isArray(value);
  }

  /** Whether a value contains only string values. */
  function isStringArray(value: unknown): value is readonly string[] {
    return (
      Array.isArray(value) &&
      value.every((item: unknown) => typeof item === "string")
    );
  }

  /** Whether a value maps string keys to string values. */
  function isStringRecord(
    value: unknown,
  ): value is Readonly<Record<string, string>> {
    return (
      isRecord(value) &&
      Object.values(value).every((item: unknown) => typeof item === "string")
    );
  }

  /** Whether a value can be used as a producer's gallery reference. */
  function isReference(
    value: unknown,
  ): value is NonNullable<IFactory["reference"]> {
    return typeof value === "function" || isRecord(value);
  }
}
