import { AutoMovieArchetypeArmour, AutoMovieArchetypeFrame } from "@automovie/archetypes";
import { AutoMovieEngineQuaternion, AutoMovieEngineRigidTransform, AutoMovieEngineVector3 } from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieBodyMeasure,
  IAutoMovieError,
  IAutoMovieResult,
  IAutoMovieMotionHumanAidWalk,
  IAutoMovieMotionHumanBody,
  IAutoMovieMotionHumanObject,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSheath,
  IAutoMovieMotionObstacleAperture,
} from "@automovie/interface";
import * as motions from "@automovie/motions";
import { SceneArchetype } from "../../scenes/package/SceneArchetype";
import type { IPlaygroundComposition } from "../structures/IPlaygroundComposition";
import { PlaygroundConstraintRefusal } from "./PlaygroundConstraintRefusal";
import { PlaygroundBodies } from "./PlaygroundBodies";
import { playgroundAidWalkAction } from "./playgroundAidWalkAction";
import { playgroundVehicleTrajectory } from "./playgroundVehicleTrajectory";
import type { playgroundWaterLaw } from "./playgroundWaterLaw";

/**
 * The archetypes a composition places, as the props and seats its actions read,
 * through `AutoMovieMotionHumanObject` of `@automovie/motions`.
 *
 * A composition is plain data, so an action names a seat or an opening by the
 * object that carries it: a parameter value `{ "$seat": "<object subject>" }`
 * or `{ "$aperture": "<object subject>" }`, with an optional `"id"` for the
 * affordance, is replaced by that object's seat or opening before the chain is
 * built. A seat names its object as its carrier whenever the sit reads anything
 * of that object: an object that travels a `trajectory`, so a sit on it moves with
 * it, or a seat that declares the rests and holds its sitter takes
 * (`IAutoMovieAffordance.footrests`, `handholds`), so what bears on them bears
 * on the object (`IAutoMovieMotionHumanSeated.ISeat.carrier`).
 */
export namespace PlaygroundObjects {
  type IPlacement = IAutoMovieMotionHumanObject.IPlacement;

  /** Staged props and the source models used by their action references. */
  export interface IPrepared {
    props: IAutoMovieMotionHumanProp[] | undefined;
    models: ReadonlyMap<string, SceneArchetype.Model>;
  }

  /** One placed object and its fitted appearance. */
  interface IStaged {
    object: IPlaygroundComposition.IObject;
    fitting: AutoMovieArchetypeArmour.IAssemblyPiece | undefined;
    rest: SceneArchetype.Model;
  }

  /**
   * The props of a composition's objects.
   *
   * @param objects The placed objects.
   * @param performers The performers: those who author floor-aid routes, and
   *   the wearers whose bodies fit and hang worn objects.
   * @param gaits Receives each ridden animal's own gait changes as the cue
   *   track `<subject>:gaits`, and each trajectory ride's other instants (`depart`,
   *   `stop` and the rest) as the cue track `<subject>:trajectory`.
   * @param oceans The prepared surfaces available to hull trajectories.
   * @returns One prop per object; undefined when there are none.
   * @throws {Error} When objects are placed but the installed package cannot
   *   place them, or a producer is not exported.
   */
  export function props(
    objects: readonly IPlaygroundComposition.IObject[],
    performers: readonly IPlaygroundComposition.IPerformer[],
    gaits: Record<string, IPlaygroundComposition.ICue[]> = {},
    oceans?: ReadonlyMap<string, playgroundWaterLaw.IPlacedOcean>,
  ): IAutoMovieResult<IPrepared, IAutoMovieError, IPrepared | null> {
    const models = new Map<string, SceneArchetype.Model>();
    if (objects.length === 0) return { success: true, value: { props: undefined, models } };
    const errors: IAutoMovieError[] = [];
    const warnings: IAutoMovieError[] = [];
    const human: typeof motions.AutoMovieMotionHumanObject =
      motions.AutoMovieMotionHumanObject;
    // A costume piece fitted to its wearer is built and worn where the
    // wearer's whole fitting binds it, read once for all of that wearer's
    // pieces.
    const fitted = fit(objects, performers);
    if (!fitted.success) return fitted;
    warnings.push(...(fitted.warnings ?? []));
    const staged: IStaged[] = [];
    for (const object of objects) {
      const fitting = fitted.value.get(object.subject);
      const built = fitting === undefined
        ? PlaygroundConstraintRefusal.located(SceneArchetype.prepare(object), object.subject)
        : { success: true as const, value: fitting.model };
      if (!built.success) {
        errors.push(...built.errors);
        warnings.push(...(built.warnings ?? []));
        continue;
      }
      if ("warnings" in built) warnings.push(...(built.warnings ?? []));
      models.set(object.subject, built.value);
      staged.push({ object, fitting, rest: built.value });
    }
    if (errors.length > 0) return { success: false, value: null, errors, warnings };
    const indexed = new Map(staged.map((entry) => [entry.object.subject, entry]));
    const trajectories = new Map<string, playgroundVehicleTrajectory.ITrajectory | undefined>();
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
        : playgroundVehicleTrajectory(entry.object, entry.rest, oceans, following);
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
    const made: IAutoMovieMotionHumanProp[] = staged.map(
      ({ object, fitting, rest }): IAutoMovieMotionHumanProp => {
        if (object.soft !== undefined) {
          if (
            object.worn !== undefined || object.fixed === true ||
            object.mounted !== undefined || object.sheath !== undefined ||
            object.trajectory !== undefined || object.tow !== undefined ||
            object.joints !== undefined || object.aidWalk !== undefined
          )
            throw new Error(`Textile ${object.subject} moves through its material anchors and grips.`);
          if (object.soft.staff !== undefined) {
            const staff = indexed.get(object.soft.staff);
            if (staff === undefined || staff.object.soft !== undefined ||
                staff.object.producer !== object.producer || staff.object.kind !== object.kind)
              throw new Error(`Textile ${object.subject} needs its placed rigid flag staff.`);
          }
          return human.textile(object.subject, rest, placement(object), object.soft);
        }
        const travel: playgroundVehicleTrajectory.ITrajectory | undefined = travelOf(object.subject);
        if (travel !== undefined && travel.gaits.length > 0)
          gaits[`${object.subject}:gaits`] = travel.gaits;
        if (travel !== undefined && travel.instants.length > 0)
          gaits[`${object.subject}:trajectory`] = travel.instants;
        const placed: IPlacement = placement(object);
        const aid: IAutoMovieMotionHumanAidWalk | undefined =
          playgroundAidWalkAction(object, performers);
        if (
          aid !== undefined &&
          (travel !== undefined || object.fixed || object.worn)
        )
          throw new Error(
            "A floor aid must be a movable placed prop with one route.",
          );
        const prop: IAutoMovieMotionHumanProp = human.prop(
          object.subject,
          rest,
          placed,
          aid === undefined
            ? travel?.placement
            : motions.AutoMovieMotionHumanLocomotion.prepareAidTrack(human.prepareFrame()(placed), aid),
          travel?.contact,
          travel?.tracks,
          travel?.model,
        );
        const initiallyPlaced: IAutoMovieMotionHumanProp = object.mounted === undefined
          ? prop
          : { ...prop, mounted: object.mounted };
        if (fitting !== undefined) return { ...initiallyPlaced, worn: fitting.worn };
        return object.worn === undefined
          ? initiallyPlaced
          : {
              ...initiallyPlaced,
              worn: wear(
                object.worn as IPlaygroundComposition.IWornPlaced,
                performers,
                rest,
              ),
            };
      },
    );

    // A blade seated in a carrier object is staged with it by `HumanSheath`,
    // which adds the carrier's seat and entry and mounts the blade.
    objects.forEach(
      (object: IPlaygroundComposition.IObject, index: number): void => {
        if (object.sheath === undefined) return;
        const carrier: number = objects.findIndex(
          (o: IPlaygroundComposition.IObject): boolean =>
            o.subject === object.sheath!.carrier,
        );
        if (carrier < 0)
          throw new Error(
            `The blade ${object.subject} is sheathed in ${object.sheath.carrier}, which the composition does not place`,
          );
        const staged: IAutoMovieMotionHumanSheath.IStaging =
          motions.AutoMovieMotionProp.sheathe(
            made[carrier]!,
            made[index]!,
            {
              mouth: object.sheath.mouth,
              tip: object.sheath.tip,
              handle: object.sheath.handle,
              clearance: object.sheath.clearance,
            },
          );
        made[carrier] = staged.carrier;
        made[index] = staged.blade;
      },
    );
    const value: IPrepared = { props: made, models };
    return errors.length === 0
      ? { success: true, value, warnings }
      : { success: false, value, errors, warnings };
  }

  /**
   * Replace every seat reference in an action's parameters by the seat of the
   * object it names, and every aperture reference (`{ "$aperture": "<object
   * subject>", "id"?: "<opening id>" }`) by that object's opening.
   *
   * @param params The action's parameters.
   * @param objects The composition's objects.
   * @returns The parameters with each `{ "$seat": ... }` and `{ "$aperture":
   *   ... }` resolved; the same object when it holds none.
   * @throws {Error} When a reference names no placed object, or an object no
   *   such opening.
   */
  export function resolve(
    params: Record<string, unknown>,
    objects: readonly IPlaygroundComposition.IObject[],
    models?: ReadonlyMap<string, SceneArchetype.Model>,
  ): Record<string, unknown> {
    function walk(value: unknown): unknown {
      if (Array.isArray(value)) return value.map(walk);
      if (typeof value !== "object" || value === null) return value;
      const record: Record<string, unknown> = value as Record<string, unknown>;
      if (typeof record["$seat"] === "string") {
        const subject: string = record["$seat"];
        const object: IPlaygroundComposition.IObject | undefined = objects.find(
          (o: IPlaygroundComposition.IObject): boolean => o.subject === subject,
        );
        if (object === undefined)
          throw new Error(
            `A seat names the object ${subject}, which the composition does not place; it places ${objects.map((o: IPlaygroundComposition.IObject): string => o.subject).join(", ") || "none"}`,
          );
        // A seat names its object whenever the sit reads anything of it: a
        // trajectory the sit moves with, or rests and holds the seat declares.
        const id: string | undefined =
          typeof record["id"] === "string" ? record["id"] : undefined;
        const rest: SceneArchetype.Model = models?.get(subject) ?? model(object);
        const declared: IAutoMovieAffordance | undefined = (
          rest.affordances ?? []
        ).find(
          (affordance: IAutoMovieAffordance): boolean =>
            affordance.kind === "seat" &&
            (id === undefined || affordance.id === id),
        );
        return motions.AutoMovieMotionHumanObject.prepareSeat(
          rest,
          id,
          object.trajectory !== undefined ||
            declared?.footrests !== undefined ||
            declared?.handholds !== undefined
            ? object.subject
            : undefined,
        )(placement(object));
      }
      if (typeof record["$aperture"] === "string")
        return aperture(
          record["$aperture"],
          typeof record["id"] === "string" ? record["id"] : undefined,
          objects,
          models,
        );
      return Object.fromEntries(
        Object.entries(record).map(
          ([key, inner]: [string, unknown]): [string, unknown] => [
            key,
            walk(inner),
          ],
        ),
      );
    }
    return walk(params) as Record<string, unknown>;
  }

  /**
   * The opening an object declares, placed where the composition puts it, as
   * `AutoMovieMotionHumanObject.prepareApertures` reads it from the archetype's own
   * `aperture` affordances.
   */
  function aperture(
    subject: string,
    id: string | undefined,
    objects: readonly IPlaygroundComposition.IObject[],
    models?: ReadonlyMap<string, SceneArchetype.Model>,
  ): unknown {
    const object: IPlaygroundComposition.IObject | undefined = objects.find(
      (o: IPlaygroundComposition.IObject): boolean => o.subject === subject,
    );
    if (object === undefined)
      throw new Error(
        `An aperture names the object ${subject}, which the composition does not place; it places ${objects.map((o: IPlaygroundComposition.IObject): string => o.subject).join(", ") || "none"}`,
      );
    const openings: IAutoMovieMotionObstacleAperture[] =
      motions.AutoMovieMotionHumanObject.prepareApertures(models?.get(subject) ?? model(object))(
        placement(object),
      );
    const found: IAutoMovieMotionObstacleAperture | undefined =
      id === undefined
        ? openings[0]
        : openings.find(
            (opening: IAutoMovieMotionObstacleAperture): boolean =>
              opening.id === id,
          );
    if (found === undefined)
      throw new Error(
        `The object ${subject} declares ${id === undefined ? "no opening" : `no opening ${id}`}; it declares ${openings.map((o: IAutoMovieMotionObstacleAperture): string => o.id).join(", ") || "none"}`,
      );
    return found;
  }

  /**
   * The body measure an object is built to: its wearer's, for a costume piece
   * fitted to its wearer (`IPlaygroundComposition.IWornFitted`); none for any
   * other object.
   *
   * @param object The placed object.
   * @param performers The composition's performers.
   * @returns The wearer's measure, or undefined.
   * @throws {Error} When the composition does not perform the wearer.
   */
  export function measure(
    object: IPlaygroundComposition.IObject,
    performers: readonly IPlaygroundComposition.IPerformer[],
  ): IAutoMovieBodyMeasure | undefined {
    return SceneArchetype.fits(object)
      ? PlaygroundBodies.get(wearer(object.worn.subject, performers).body).body
          .measure
      : undefined;
  }

  /**
   * Each costume piece fitted to its wearer, built and worn, by its subject:
   * every fitted piece of one wearer bound together on that wearer's body
   * (`AutoMovieArchetypeArmour.assembleCostumeArmour`), each built to that
   * body's measure with its subject as its model id (`SceneArchetype.model`).
   */
  function fit(
    objects: readonly IPlaygroundComposition.IObject[],
    performers: readonly IPlaygroundComposition.IPerformer[],
  ): IAutoMovieResult<Map<string, AutoMovieArchetypeArmour.IAssemblyPiece>, IAutoMovieError, null> {
    const fitted: Map<string, AutoMovieArchetypeArmour.IAssemblyPiece> =
      new Map();
    const warnings: IAutoMovieError[] = [];
    const wearers: Set<string> = new Set(
      objects
        .filter(SceneArchetype.fits)
        .map((object: IPlaygroundComposition.IObject): string => object.worn!.subject),
    );
    for (const subject of wearers) {
      const body: IAutoMovieMotionHumanBody = PlaygroundBodies.get(
        wearer(subject, performers).body,
      ).body;
      const pieces: Partial<
        Record<
          AutoMovieArchetypeArmour.IAssemblySlot,
          AutoMovieArchetypeArmour.IAssemblyModel
        >
      > = {};
      for (const object of objects) {
        if (!SceneArchetype.fits(object) || object.worn.subject !== subject)
          continue;
        if (pieces[object.worn.slot] !== undefined)
          throw new Error(
            `${subject} wears two fitted pieces on ${object.worn.slot}; a fitting takes one a slot`,
          );
        const built = PlaygroundConstraintRefusal.located(
          SceneArchetype.prepare(object, body.measure), object.subject,
        );
        if (!built.success) return built;
        warnings.push(...(built.warnings ?? []));
        pieces[object.worn.slot] = built.value as AutoMovieArchetypeArmour.IAssemblyModel;
      }
      const assembled = PlaygroundConstraintRefusal.located(
        AutoMovieArchetypeArmour.assembleCostumeArmour({ subject, body, pieces }),
        subject,
      );
      if (!assembled.success) return assembled;
      warnings.push(...(assembled.warnings ?? []));
      for (const piece of assembled.value) {
        // A piece split by bones comes back as segment models, not itself.
        if (!Object.values(pieces).includes(piece.model))
          throw new Error(
            `The fitted piece ${piece.model.id} is split over several bones, which one placed object cannot ride`,
          );
        fitted.set(piece.model.id, piece);
      }
    }
    return { success: true, value: fitted, warnings };
  }

  /** The performer a worn object names. */
  function wearer(
    subject: string,
    performers: readonly IPlaygroundComposition.IPerformer[],
  ): IPlaygroundComposition.IPerformer {
    const found: IPlaygroundComposition.IPerformer | undefined =
      performers.find(
        (performer: IPlaygroundComposition.IPerformer): boolean =>
          performer.subject === subject,
      );
    if (found === undefined)
      throw new Error(
        `An object is worn by ${subject}, whom the composition does not perform`,
      );
    return found;
  }

  /**
   * An object's wear at an offset as the performance takes it: a carrier that
   * hangs at its wearer's hip (`IWornPlaced.hip`) placed on that performer's
   * own body (`AutoMovieMotionProp.hang`), any other wear as given.
   */
  function wear(
    worn: IPlaygroundComposition.IWornPlaced,
    performers: readonly IPlaygroundComposition.IPerformer[],
    model: SceneArchetype.Model,
  ): NonNullable<IAutoMovieMotionHumanProp["worn"]> {
    const bone: NonNullable<IAutoMovieMotionHumanProp["worn"]>["bone"] =
      worn.bone as NonNullable<IAutoMovieMotionHumanProp["worn"]>["bone"];
    if (worn.contact !== undefined) {
      const body = PlaygroundBodies.get(wearer(worn.subject, performers).body).body;
      const region = body.surfaces.regions[worn.contact.region];
      if (region.bone !== bone)
        throw new Error(`${worn.contact.region} is attached to ${region.bone} and cannot fit a prop on ${bone}`);
      const { frame: site } = model.affordance(worn.contact.site);
      const facing = AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.add(region.point, worn.offset.position),
        AutoMovieEngineVector3.scale(region.normal, -1),
        AutoMovieEngineQuaternion.rotateVector(worn.offset.rotation, AutoMovieArchetypeFrame.axis(site, "x")),
      );
      return { subject: worn.subject, bone, offset: AutoMovieEngineRigidTransform.prepareCompose({
        position: facing.translation, rotation: facing.rotation,
      })(AutoMovieEngineRigidTransform.inverse({ position: site.translation, rotation: site.rotation })) };
    }
    if (worn.hip === undefined)
      return { subject: worn.subject, bone, offset: worn.offset };
    return {
      subject: worn.subject,
      bone,
      offset: motions.AutoMovieMotionProp.hang(
        PlaygroundBodies.get(wearer(worn.subject, performers).body).body,
        { ...worn.hip, rotation: worn.offset.rotation },
      ),
    };
  }

  /** The archetype of a placed object. */
  function model(object: IPlaygroundComposition.IObject): SceneArchetype.Model {
    return SceneArchetype.model(object);
  }

  /**
   * Where an object rests: a heading on its floor point, or its whole rotation
   * as a world frame, the two forms `AutoMovieMotionHumanObject.Placement`
   * takes, and whether it is a fixture.
   */
  function placement(object: IPlaygroundComposition.IObject): IPlacement {
    const fixed: { fixed?: boolean } =
      object.fixed === true ? { fixed: true } : {};
    return object.rotation === undefined
      ? {
          at: { x: object.x, y: object.y ?? 0, z: object.z },
          yaw: object.yaw,
          ...fixed,
        }
      : {
          position: { x: object.x, y: object.y ?? 0, z: object.z },
          rotation: object.rotation,
          ...fixed,
        };
  }
}
