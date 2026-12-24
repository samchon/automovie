import type { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieError,
  IAutoMovieBodyMeasure,
  IAutoMovieResult,
} from "@automovie/interface";

import { ArchetypeRegistry } from "../../archetypes/ArchetypeRegistry";

import type { IPlaygroundComposition } from "../../playground/structures/IPlaygroundComposition";
import { fittedBone } from "./fittedBone";
import { wornSurface } from "./wornSurface";

/**
 * Builds the archetype a composition places, from `@automovie/archetypes`
 * alone, so a page that only draws a scene never loads the motion package.
 */
export namespace SceneArchetype {
  /** A scene prop, including the native articulation of its generated model. */
  export type Model = ArchetypeRegistry.Model;

  /** Whether a model has the mass and contacts that physical laws consume. */
  export function physical(model: Model): model is Model & { properties: NonNullable<Model["properties"]>; body: NonNullable<Model["body"]> } {
    return model.body !== null && model.properties !== null;
  }

  /**
   * The model of a placed object, as far as its producer and the compiler can build it.
   *
   * @param object The placed object.
   * @param measure The wearer's body measure, which a costume piece fitted to
   *   its wearer (`IPlaygroundComposition.IWornFitted`) is built to, its
   *   subject its model id; read only for such a piece.
   * @returns The model its producer builds.
   * @throws The construction findings when nothing of the model can be drawn.
   */
  export function model(
    object: IPlaygroundComposition.IObject,
    measure?: Readonly<IAutoMovieBodyMeasure>,
    compiler?: AutoMovieCompiler,
  ): Model {
    return ArchetypeRegistry.drawable(prepare(object, measure, compiler));
  }

  /** Prepare the placed model and hand on its construction findings. */
  export function prepare(
    object: IPlaygroundComposition.IObject,
    measure?: Readonly<IAutoMovieBodyMeasure>,
    compiler?: AutoMovieCompiler,
  ): IAutoMovieResult<Model, IAutoMovieError, Model | null> {
    const producer: ArchetypeRegistry.IFactory | undefined =
      ArchetypeRegistry.get(object.producer);
    if (producer === undefined) return ArchetypeRegistry.missingProducer(object.producer, object.subject);
    const fitted = fits(object);
    if (fitted && measure === undefined)
      return { success: false, value: null, errors: [{
        domain: "archetype", kind: "parameter", severity: "error",
        archetype: object.producer, axis: "worn.subject", path: "worn.subject", value: object.worn.subject,
        expected: "a placed wearer with a body measure",
        reason: `${object.subject} is fitted to ${object.worn.subject}, whose body measure was not given`,
        fix: "Supply the placed wearer's body measure.",
        feasible: null, location: { subject: object.subject },
      }] };

    // Saved compositions store the selector under `kind`.
    const key: string = producer.variant.key || "kind";
    return ArchetypeRegistry.construct(
      producer,
      {
        ...(object.params ?? {}),
        id: object.subject,
        ...(object.kind === undefined ? {} : { [key]: object.kind }),
        // Each fitted piece is its own model in its wearer's fitting.
        ...(fitted ? { measure } : {}),
      },
      object.seed,
      compiler,
    );
  }

  /**
   * Whether an object is a costume piece fitted to its wearer
   * (`IPlaygroundComposition.IWornFitted`).
   *
   * @param object The placed object.
   * @returns Whether its wear leaves the bone to the piece.
   */
  export function fits(
    object: IPlaygroundComposition.IObject,
  ): object is IPlaygroundComposition.IObject & IFittedCostume {
    return object.worn !== undefined && !("bone" in object.worn);
  }

  /**
   * The archetype of a placed object as a take draws it: a fitted piece built
   * to the measure the take records for its wearer (`ITake.IFigure.measure`),
   * over the pieces listed before it on the same bone.
   *
   * @param object The placed object.
   * @param figures The take's figures.
   * @param objects Every placed object, in the composition's order.
   * @returns The model its producer builds.
   * @throws {Error} When the model cannot be built, or the take records no
   *   measure for a fitted piece's wearer.
   */
  export function drawn(
    object: IPlaygroundComposition.IObject,
    figures: readonly IMeasuredArchetype[],
    objects: readonly IPlaygroundComposition.IObject[],
    compiler?: AutoMovieCompiler,
  ): Model {
    if (!fits(object)) return model(object, undefined, compiler);
    const { subject } = object.worn;
    const bone = fittedBone(object, object.worn).value;
    let measure: Readonly<IAutoMovieBodyMeasure> | undefined =
      figures.find((figure): boolean => figure.subject === subject)?.measure;
    for (const beneath of objects) {
      if (beneath.subject === object.subject || measure === undefined) break;
      if (!fits(beneath) || beneath.worn.subject !== subject || fittedBone(beneath, beneath.worn).value !== bone) continue;
      measure = wornSurface(measure, model(beneath, measure, compiler).dimensions);
    }
    return model(object, measure, compiler);
  }

  interface IFittedCostume {
    worn: IPlaygroundComposition.IWornFitted;
  }

  interface IMeasuredArchetype {
    subject: string;
    measure?: Readonly<IAutoMovieBodyMeasure>;
  }
}
