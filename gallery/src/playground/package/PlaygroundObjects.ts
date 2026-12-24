import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieBodyMeasure,
  IAutoMovieConstraintError,
  IAutoMovieError,
  IAutoMovieErrorAlternatives,
  IAutoMovieResult,
  IAutoMovieMotionPerformance,
} from "@automovie/interface";
import * as motions from "@automovie/motions";
import { SceneArchetype } from "../../scenes/package/SceneArchetype";
import { fittedBone } from "../../scenes/package/fittedBone";
import { wornSurface } from "../../scenes/package/wornSurface";
import type { IPlaygroundComposition } from "../structures/IPlaygroundComposition";
import { PlaygroundConstraintRefusal } from "./PlaygroundConstraintRefusal";
import { performerModel } from "./performerModel";
import { playgroundEntityPlan } from "./playgroundEntityPlan";
import { playMovement } from "./playMovement";
import { playgroundVehicleTrajectory } from "./playgroundVehicleTrajectory";
import { playgroundWaterLaw } from "./playgroundWaterLaw";

/**
 * The archetypes a composition places, as the props and seats its actions read,
 * through `AutoMovieMotionHumanObject` of `@automovie/motions`.
 *
 * A composition is plain data, so an action names a seat or an opening by the
 * object that carries it: a parameter value `{ "$seat": "<object subject>" }`
 * or `{ "$aperture": "<object subject>" }`, with an optional `"id"` for the
 * affordance, is replaced by that object's seat or opening before the chain is
 * built. A seat names its object as its carrier
 * (`IAutoMovieMotionHumanSeated.ISeat.carrier`), so the sitter moves with it.
 */
export namespace PlaygroundObjects {
  type IPlacement = motions.AutoMovieMotionHumanObject.IPlacement;
  type Prop = IAutoMovieMotionPerformance.IProp;

  interface IReferenceRefusal extends IAutoMovieConstraintError {
    readonly feasible: IAutoMovieErrorAlternatives;
  }

  /** Staged props and the source models used by their action references. */
  export interface IPrepared {
    props: Prop[] | undefined;
    moving: IAutoMovieMotionPerformance.IPerformer[];
    models: ReadonlyMap<string, SceneArchetype.Model>;
    /** The same posed rides that supply the performance's contacts. */
    trajectories: ReadonlyMap<string, playgroundVehicleTrajectory.ITrajectory | undefined>;

    /**
     * The things that stand where they are placed, because something is wrong with their
     * model or with the model of what carries them. They are in `models` and in neither
     * `props` nor `moving`.
     *
     * @todo Hand them to the motion like every other thing once a take is a compiled motion.
     *   The older motion services give no performance at all when one model has an error.
     */
    still: ReadonlySet<string>;
  }

  /** One placed object and its fitted appearance. */
  interface IStaged {
    object: IPlaygroundComposition.IObject;
    fitting: IFitting | undefined;
    rest: SceneArchetype.Model;
    /** Whether nothing is wrong with the model. */
    sound: boolean;
  }

  /** A costume piece built to its wearer and where it is worn. */
  interface IFitting {
    model: SceneArchetype.Model;
    /** Whether nothing is wrong with the model. */
    sound: boolean;
    mate: NonNullable<Prop["mate"]>;
  }

  /**
   * The props of a composition's objects.
   *
   * @param objects The placed objects.
   * @param performers The performers whose bodies fit and hang worn objects.
   * @param gaits Receives each ridden animal's own gait changes as the cue
   *   track `<subject>:gaits`, and each trajectory ride's other instants (`depart`,
   *   `stop` and the rest) as the cue track `<subject>:trajectory`.
   * @param oceans The prepared surfaces available to hull trajectories.
   * Keeps placed props available when a route or attachment cannot be realized.
   */
  export function props(
    objects: readonly IPlaygroundComposition.IObject[],
    performers: readonly IPlaygroundComposition.IPerformer[],
    gaits: Record<string, IPlaygroundComposition.ICue[]> = {},
    oceans?: ReadonlyMap<string, playgroundWaterLaw.IPlacedOcean>,
    observe?: PlaygroundConstraintRefusal.ObserveSample,
    compiler?: AutoMovieCompiler,
  ): IAutoMovieResult<IPrepared, IAutoMovieError> {
    const models = new Map<string, SceneArchetype.Model>();
    const trajectories: Map<string, playgroundVehicleTrajectory.ITrajectory | undefined> = new Map();
    if (objects.length === 0)
      return { success: true, value: { props: undefined, moving: [], models, trajectories, still: new Set() } };
    const owned = compiler === undefined;
    const session = compiler ?? new AutoMovieCompiler();
    try {
      const errors: IAutoMovieError[] = [];
      const warnings: IAutoMovieError[] = [];
      const human: typeof motions.AutoMovieMotionHumanObject =
        motions.AutoMovieMotionHumanObject;
      // A costume piece fitted to its wearer is built to that wearer's measure
      // and seated on the part it covers.
      const fitted = fit(objects, performers, session);
      if (!fitted.success) errors.push(...fitted.errors);
      warnings.push(...(fitted.warnings ?? []));
      const staged: IStaged[] = [];
      for (const object of objects) {
        const fitting = fitted.value.get(object.subject);
        if (fitting === undefined && SceneArchetype.fits(object)) continue;
        const built = fitting === undefined
          ? PlaygroundConstraintRefusal.located(SceneArchetype.prepare(object, undefined, session), object.subject)
          : { success: true as const, value: fitting.model, warnings: [] };
        warnings.push(...(built.warnings ?? []));
        if (!built.success) errors.push(...built.errors);
        const rest: SceneArchetype.Model | null = built.value;
        if (rest === null) continue;
        if (oceans?.has(object.subject) && !playgroundWaterLaw.hasSurface(rest))
          errors.push(PlaygroundConstraintRefusal.finding(
            object.subject, "water.footprint", object.producer,
            "The ocean has no visible water surface.",
            "Supply a water surface with width and length.",
          ));
        models.set(object.subject, rest);
        staged.push({ object, fitting, rest, sound: fitting?.sound ?? built.success });
      }
      const still: ReadonlySet<string> = standing(staged);
      const played: IStaged[] = [];
      for (const entry of staged)
        if (!still.has(entry.object.subject)) played.push(entry);
        else errors.push(PlaygroundConstraintRefusal.finding(
          entry.object.subject, "producer", entry.object.producer,
          `${entry.object.subject} stands where it is placed, because the motion takes no thing whose model, or whose carrier's model, has an error.`,
          "Correct what is wrong with the model.",
        ));
      const indexed = new Map(played.map((entry) => [entry.object.subject, entry]));
      const visiting = new Set<string>();
      const refused = new Set<string>();
      function travelOf(subject: string): playgroundVehicleTrajectory.ITrajectory | undefined {
        if (trajectories.has(subject)) return trajectories.get(subject);
        const entry = indexed.get(subject);
        if (visiting.has(subject) || entry === undefined) {
          errors.push(PlaygroundConstraintRefusal.finding(
            subject, "tow.leader", subject,
            entry === undefined ? `The tow leader ${subject} is not placed.` : `A tow returns to ${subject}.`,
            "Choose a placed leader outside the dependent tow chain.",
          ));
          refused.add(subject);
          return undefined;
        }
        visiting.add(subject);
        const leader = entry.object.tow?.leader;
        const following = leader === undefined ? undefined : travelOf(leader);
        const result = leader !== undefined && refused.has(leader)
          ? undefined
          : playgroundVehicleTrajectory(entry.object, entry.rest, oceans, following, observe, session);
        visiting.delete(subject);
        if (result !== undefined) {
          warnings.push(...(result.warnings ?? []));
          if (!result.success) errors.push(...result.errors);
        }
        if (result === undefined || (!result.success && result.value === null)) refused.add(subject);
        const travel = result?.value ?? undefined;
        trajectories.set(subject, travel);
        return travel;
      }

      // An object worn at the start rides the wearer's bone until a hand
      // draws it, as `IAutoMovieMotionHumanProp.worn` says.
      const made: Prop[] = played.map(
        ({ object, fitting, rest }): Prop => {
          if (object.soft !== undefined) {
            const flat = (): Prop => human.prop(placement(object));
            if (
              object.worn !== undefined || object.fixed === true ||
              object.mounted !== undefined || object.sheath !== undefined ||
              object.trajectory !== undefined || object.tow !== undefined ||
              object.joints !== undefined
            ) {
              errors.push(PlaygroundConstraintRefusal.finding(
                object.subject, "soft", object.soft,
                `Textile ${object.subject} moves through its material anchors and grips.`,
                "Remove rigid placement, vehicle motion or articulation from the textile.",
              ));
              return flat();
            }
            if (object.soft.staff !== undefined) {
              const staff = indexed.get(object.soft.staff);
              if (staff === undefined || staff.object.soft !== undefined ||
                  rest.dimensions.staffLength === undefined || rest.dimensions.staffDiameter === undefined ||
                  staff.rest.dimensions.staffLength !== rest.dimensions.staffLength ||
                  staff.rest.dimensions.staffDiameter !== rest.dimensions.staffDiameter ||
                  staff.rest.dimensions.width !== rest.dimensions.width ||
                  !staff.rest.affordances.some((site) =>
                    site.kind === "handle" && site.grip === "power" && site.length !== undefined,
                  )) {
                errors.push(PlaygroundConstraintRefusal.finding(
                  object.subject, "soft.staff", object.soft.staff,
                  `Textile ${object.subject} needs its placed rigid flag staff.`,
                  "Place a rigid copy of this flag as its named staff.",
                ));
                return flat();
              }
            }
            return human.textile(placement(object), object.soft);
          }
          const travel: playgroundVehicleTrajectory.ITrajectory | undefined = travelOf(object.subject);
          if (travel !== undefined && travel.gaits.length > 0)
            gaits[`${object.subject}:gaits`] = travel.gaits;
          if (travel !== undefined && travel.instants.length > 0)
            gaits[`${object.subject}:trajectory`] = travel.instants;
          const initiallyPlaced = human.prop(placement(object));
          if (fitting !== undefined) return { ...initiallyPlaced, mate: fitting.mate };
          if (object.worn === undefined || !("bone" in object.worn)) return initiallyPlaced;
          const { subject, bone, contact, hip, offset } = object.worn;
          if (!performers.some((person) => person.subject === subject && performerModel(person.body, subject) !== null)) {
            errors.push(PlaygroundConstraintRefusal.finding(
              object.subject, "worn.subject", subject,
              `No performer named ${subject} with a known body can wear ${object.subject}.`,
              "Name a placed performer as the wearer.",
            ));
            return initiallyPlaced;
          }
          if (hip && (bone !== "hips" || contact)) {
            errors.push(PlaygroundConstraintRefusal.finding(
              object.subject, "worn.bone", bone,
              "A hip hang requires the hips and cannot also follow a surface contact.",
              "Use one placement on the hips.",
            ));
            return initiallyPlaced;
          }
          if (hip) return {
            ...initiallyPlaced,
            mate: motions.AutoMovieMotionProp.hang(subject, { ...hip, rotation: offset.rotation }).seat,
          };
          if (contact) return {
            ...initiallyPlaced,
            mate: { type: "contact", wearer: subject, bone, region: contact.region, site: contact.site, offset },
          };
          return { ...initiallyPlaced, worn: { subject, bone, offset } };
        },
      );

      // A moving object owns one performer id. A seat on that performer can
      // be referenced directly, including by an independently carried blade.
      const moving: IAutoMovieMotionPerformance.IPerformer[] = [];
      const props: Prop[] = [];
      for (const [index, { object }] of played.entries()) {
        const movement = trajectories.get(object.subject)?.movement;
        if (movement) {
          moving.push(playMovement.performer(object.subject, movement));
          continue;
        }
        const prop = made[index]!;
        const sheath = object.sheath;
        if (!sheath) {
          props.push(prop);
          continue;
        }
        const { carrier, ...socket } = sheath;
        if (!indexed.has(carrier)) {
          errors.push(PlaygroundConstraintRefusal.finding(
            object.subject, "sheath.carrier", carrier,
            `The composition does not place the carrier ${carrier}.`,
            "Name the placed carrier or remove its attachment.",
          ));
          props.push(prop);
          continue;
        }
        props.push({ ...prop, mate: motions.AutoMovieMotionProp.sheathe(carrier, object.subject, socket).seat });
      }
      const value: IPrepared = { props, moving, models, trajectories, still };
      return errors.length === 0
        ? { success: true, value, warnings }
        : { success: false, value, errors, warnings };
    } finally {
      if (owned) session.close();
    }
  }

  /** The things with a faulty model, and all that is mounted on, sheathed in or towed by one. */
  function standing(staged: readonly IStaged[]): ReadonlySet<string> {
    const still: Set<string> = new Set(
      staged.filter(({ sound }) => !sound).map(({ object }) => object.subject),
    );
    let known: number;
    do {
      known = still.size;
      for (const { object } of staged)
        for (const carrier of [object.mounted?.prop, object.sheath?.carrier, object.tow?.leader])
          if (carrier !== undefined && still.has(carrier)) still.add(object.subject);
    } while (still.size !== known);
    return still;
  }

  /** Resolve placed seat and aperture references before binding an action. */
  export function resolve(
    params: Record<string, unknown>,
    objects: readonly IPlaygroundComposition.IObject[],
    models?: ReadonlyMap<string, SceneArchetype.Model>,
    compiler?: AutoMovieCompiler,
  ): IAutoMovieResult<Record<string, unknown>, IAutoMovieError, null> {
    const errors: IAutoMovieError[] = [];
    const warnings: IAutoMovieError[] = [];
    function reference(
      subject: string,
      kind: "seat" | "aperture",
      id: string | undefined,
      path: string,
    ): unknown {
      const object = objects.find((candidate) => candidate.subject === subject);
      if (object === undefined) {
        errors.push(PlaygroundConstraintRefusal.finding(
          subject, path, subject,
          `No placed object named ${subject} supplies this ${kind}.`,
          `Place the object or name a placed ${kind} provider.`,
        ));
        return undefined;
      }
      let rest = models?.get(subject);
      if (rest === undefined) {
        if (models !== undefined) {
          errors.push(PlaygroundConstraintRefusal.finding(
            subject, path, subject,
            `The placed object ${subject} did not produce a usable ${kind}.`,
            `Fix the construction finding on ${subject} or name a different ${kind} provider.`,
          ));
          return undefined;
        }
        const built = PlaygroundConstraintRefusal.located(SceneArchetype.prepare(object, undefined, compiler), subject);
        warnings.push(...(built.warnings ?? []));
        if (built.value === null) {
          if (!built.success) errors.push(...built.errors);
          return undefined;
        }
        // Whoever places the object tells what is wrong with its model.
        rest = built.value;
      }
      const named = (rest.affordances ?? []).filter(
        (one) => one.kind === kind && (id === undefined || one.id === id),
      );
      if (named.length === 1)
        return kind === "aperture"
          ? motions.AutoMovieMotionHumanObject.aperture(subject, id)
          : motions.AutoMovieMotionHumanObject.prepareSeat(subject, id);
      const finding: IAutoMovieConstraintError = PlaygroundConstraintRefusal.finding(
        subject, path, id,
        `The object ${subject} does not resolve the authored ${kind}.`,
        `Name an existing ${kind} on the placed object.`,
      );
      const refused: IReferenceRefusal = {
        ...finding,
        feasible: {
          kind: "alternatives",
          values: (rest.affordances ?? []).filter((one) => one.kind === kind).map((one) => one.id),
        },
      };
      errors.push(refused);
      return undefined;
    }
    function walk(value: unknown, path: string): unknown {
      if (Array.isArray(value)) return value.map((item, index) => walk(item, `${path}[${index}]`));
      if (typeof value !== "object" || value === null) return value;
      const record: Record<string, unknown> = value as Record<string, unknown>;
      const id = typeof record.id === "string" ? record.id : undefined;
      if (typeof record.$seat === "string")
        return reference(record.$seat, "seat", id, path);
      if (typeof record.$aperture === "string") return reference(record.$aperture, "aperture", id, path);
      return Object.fromEntries(
        Object.entries(record).map(([key, inner]) => [key, walk(inner, `${path}.${key}`)]),
      );
    }
    const value = walk(params, "params") as Record<string, unknown>;
    return errors.length === 0
      ? { success: true, value, warnings }
      : { success: false, value: null, errors, warnings };
  }

  /**
   * Each costume piece fitted to its wearer, by its subject: built to that
   * wearer's measure (`SceneArchetype.prepare`) and seated on the bone its
   * model covers (`AutoMovieMotionProp.wear`). Pieces on one bone are layers
   * from the body outward in the order they are listed, each built to the
   * outside of the one before it.
   */
  function fit(
    objects: readonly IPlaygroundComposition.IObject[],
    performers: readonly IPlaygroundComposition.IPerformer[],
    compiler?: AutoMovieCompiler,
  ): IAutoMovieResult<ReadonlyMap<string, IFitting>, IAutoMovieError> {
    const fitted: Map<string, IFitting> = new Map();
    const errors: IAutoMovieError[] = [];
    const warnings: IAutoMovieError[] = [];
    // The outside of what each wearer has on a bone so far.
    const surfaces: Map<string, IAutoMovieBodyMeasure> = new Map();
    if (!objects.some(SceneArchetype.fits)) return { success: true, value: fitted };
    const owned = compiler === undefined;
    const session = compiler ?? new AutoMovieCompiler();
    try {
      for (const object of objects) {
        if (!SceneArchetype.fits(object)) continue;
        const { subject } = object.worn;
        const person: IPlaygroundComposition.IPerformer | undefined = performers.find(
          (candidate: IPlaygroundComposition.IPerformer): boolean => candidate.subject === subject,
        );
        // @todo Fit a piece to any wearer once the engine measures the links of every rig.
        const wearer = person === undefined ? null : performerModel.human(person.body, subject);
        if (wearer === null) {
          errors.push(PlaygroundConstraintRefusal.finding(
            object.subject, "worn.subject", subject,
            `${object.subject} is fitted to the measures of a person, and no person named ${subject} is placed.`,
            "Name a placed person as the wearer.",
          ));
          continue;
        }
        const measured = session.model.product(wearer, { type: "measure" });
        warnings.push(...(measured.warnings ?? []));
        if (!measured.success) errors.push(...measured.errors);
        const body: IAutoMovieBodyMeasure | null = measured.value;
        if (body === null) continue;
        const bone = fittedBone(object, object.worn);
        const layer: string = `${subject}:${bone.value}`;
        const surface: IAutoMovieBodyMeasure = surfaces.get(layer) ?? body;
        const built = PlaygroundConstraintRefusal.located(
          SceneArchetype.prepare(object, surface, session), object.subject,
        );
        warnings.push(...(built.warnings ?? []));
        if (!built.success) errors.push(...built.errors);
        const model: SceneArchetype.Model | null = built.value;
        if (model === null) continue;
        if (!bone.success) {
          errors.push(...bone.errors);
          continue;
        }
        const { height } = model.dimensions;
        surfaces.set(layer, wornSurface(surface, model.dimensions));
        fitted.set(object.subject, {
          model,
          sound: built.success,
          mate: motions.AutoMovieMotionProp.wear({
            wearer: subject, bone: bone.value,
            ...(height === undefined ? {} : { height }),
          }).seat,
        });
      }
    } finally {
      if (owned) session.close();
    }
    return errors.length === 0
      ? { success: true, value: fitted, warnings }
      : { success: false, value: fitted, errors, warnings };
  }

  /** Preserve an authored world placement and resolve named model sites at playback. */
  function placement(object: IPlaygroundComposition.IObject): IPlacement {
    return {
      id: object.subject, location: playMovement.location,
      subject: playMovement.reference(object.subject),
      frame: playgroundEntityPlan.placement(object),
      ...(object.fixed === true ? { fixed: true } : {}),
      ...(object.mounted ? { mounted: object.mounted } : {}),
    };
  }
}
