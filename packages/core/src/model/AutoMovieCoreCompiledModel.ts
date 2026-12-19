import type {
  AutoMovieModelMaterial,
  IAutoMovieAffordance,
  IAutoMovieArchetypeError,
  IAutoMovieBody,
  IAutoMovieCompiledModel,
  IAutoMovieCompiledModelCavity,
  IAutoMovieCompiledModelReader,
  IAutoMovieCompiledModelSweep,
  IAutoMovieHingeResistance,
  IAutoMovieModelFriction,
  IAutoMovieResult,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { describeModelBody } from "../internal/model-compiler/describeModelBody";
import { prepareCompiledModel } from "../internal/model-compiler/pose/prepareCompiledModel";
import { measureModelAxle } from "../internal/model-compiler/properties/measureModelAxle";
import { prepareModelCavity } from "../internal/model-compiler/properties/prepareModelCavity";
import { prepareModelSweep } from "../internal/model-compiler/properties/prepareModelSweep";
import { readModelJointMoment } from "../internal/model-compiler/properties/readModelJointMoment";
import { readModelJointResistance } from "../internal/model-compiler/properties/readModelJointResistance";
import { readModelMoment } from "../internal/model-compiler/properties/readModelMoment";
import { readModelPartFriction } from "../internal/model-compiler/properties/readModelPartFriction";
import { siteModelContact } from "../internal/model-compiler/properties/siteModelContact";
import { splitModel } from "../internal/model-compiler/properties/splitModel";

/** Reads what `AutoMovieCoreModelCompiler.compile` built. */
export namespace AutoMovieCoreCompiledModel {
  /**
   * Prepare a model for posing.
   *
   * Nothing is computed until a pose, a site or a collider is read, and what
   * several poses share is computed once, so keep the reader with the model.
   *
   * @template Id The model's joint and site ids.
   * @template Dimension The family's dimensions.
   * @param model The compiled model at rest.
   * @returns Its reader.
   */
  export function prepare<
    Id extends string = string,
    Dimension extends string = string,
  >(
    model: IAutoMovieCompiledModel<Id, Dimension>,
  ): IAutoMovieCompiledModelReader<Id, Dimension> {
    return prepareCompiledModel(model);
  }

  /**
   * Prepare a cavity to judge what goes in and out of it.
   *
   * @param model The compiled model.
   * @param cavity The cavity's id.
   * @param reader The model's reader, when one is prepared already.
   * @returns The cavity, or the finding on its name.
   */
  export function prepareCavity(
    model: IAutoMovieCompiledModel,
    cavity: string,
    reader: IAutoMovieCompiledModelReader = prepareCompiledModel(model),
  ): IAutoMovieResult<
    IAutoMovieCompiledModelCavity,
    IAutoMovieArchetypeError,
    null
  > {
    return prepareModelCavity(model, reader, cavity);
  }

  /**
   * Prepare a joint to run among the things that could stop it, such as a lid
   * over what its case holds or a door beside a table.
   *
   * @param model The compiled model.
   * @param joint The joint's id. It follows no other joint and none follows it.
   * @param reader The model's reader, when one is prepared already.
   * @returns The reader of a run, whose value is the first contact or `null` for
   *   a clear one, or the finding on the joint.
   */
  export function prepareSweep(
    model: IAutoMovieCompiledModel,
    joint: string,
    reader: IAutoMovieCompiledModelReader = prepareCompiledModel(model),
  ): IAutoMovieResult<
    (
      run: IAutoMovieCompiledModelSweep,
    ) => IAutoMovieResult<
      IAutoMovieCompiledModelSweep.IBlock | null,
      IAutoMovieArchetypeError,
      null
    >,
    IAutoMovieArchetypeError,
    null
  > {
    return prepareModelSweep(model, reader, joint);
  }

  /**
   * A place on a joint or site by coordinates over its extent.
   *
   * `u` runs along a handle, bar, ledge or rein, across a plate and once around
   * a wheel's rim. `v` runs back over a seat from its front edge, forward over a
   * plate and up an opening.
   *
   * @param archetype The family's name, which refusals carry.
   * @param affordance The joint or site at the pose that is asked about.
   * @param u The first coordinate, 0 to 1; the middle when absent.
   * @param v The second coordinate, 0 to 1; the middle when absent.
   * @returns The place's frame in the model, or the findings on the coordinates.
   */
  export function site(
    archetype: string,
    affordance: IAutoMovieAffordance,
    u?: number,
    v?: number,
  ): IAutoMovieResult<IAutoMovieTransform, IAutoMovieArchetypeError, null> {
    return siteModelContact(archetype, affordance, u, v);
  }

  /**
   * The middle of the axle two wheels share, at the pose they are given in.
   *
   * Each wheel spins on a knob whose local Y lies along the model's X, with its
   * centre above the floor, and the two centres differ in X alone. A steering
   * site, when given, lies on the axle's middle.
   *
   * @param archetype The family's name, which refusals carry.
   * @param left The left wheel's spin.
   * @param right The right wheel's spin, which a skewed pair is reported on.
   * @param pivot The site the axle turns about, when it steers.
   * @returns The axle's middle, or every finding on the sites.
   */
  export function axle(
    archetype: string,
    left: IAutoMovieAffordance,
    right: IAutoMovieAffordance,
    pivot?: IAutoMovieAffordance,
  ): IAutoMovieResult<IAutoMovieVector3, IAutoMovieArchetypeError, null> {
    return measureModelAxle(archetype, left, right, pivot);
  }

  /**
   * What a model at rest gives a body: its mass, centre and contact
   * coefficients.
   *
   * @param model The compiled model, or its mass properties and contact data.
   * @returns The body, or `null` for a drawn-only model. An unknown coefficient
   *   stays absent.
   */
  export function body(
    model: Pick<
      IAutoMovieCompiledModel,
      | "properties"
      | "friction"
      | "kineticFriction"
      | "restitution"
      | "drag"
      | "contact"
    >,
  ): IAutoMovieBody | null {
    return describeModelBody(model);
  }

  /**
   * The measured friction of a part's declared surface against a material.
   *
   * @param model The compiled model.
   * @param part The part's id.
   * @param against The other surface's material.
   * @returns The pair's coefficients and source, or the finding when the part
   *   declares no surface or no source measured the pair.
   */
  export function friction(
    model: IAutoMovieCompiledModel,
    part: string,
    against: AutoMovieModelMaterial,
  ): IAutoMovieResult<IAutoMovieModelFriction, IAutoMovieArchetypeError, null> {
    return readModelPartFriction(model, part, against);
  }

  /**
   * The moment of inertia of a model at rest about a line.
   *
   * @param model The compiled model.
   * @param through A point of the line in the model's space, metres.
   * @param direction The line's direction; any length.
   * @returns The moment, kg m², or the finding on a drawn-only model or on the
   *   line.
   */
  export function moment(
    model: IAutoMovieCompiledModel,
    through: IAutoMovieVector3,
    direction: IAutoMovieVector3,
  ): IAutoMovieResult<number, IAutoMovieArchetypeError, null> {
    return readModelMoment(model, through, direction);
  }

  /**
   * The moment of inertia, about a turning joint's axis, of all it carries at
   * rest, the parts on joints that ride it too.
   *
   * @template Id The model's joint and site ids.
   * @template Dimension The family's dimensions.
   * @param model The compiled model.
   * @param joint The joint's id.
   * @returns The moment, kg m², or the finding on the joint or on its masses.
   */
  export function jointMoment<
    Id extends string = string,
    Dimension extends string = string,
  >(
    model: IAutoMovieCompiledModel<Id, Dimension>,
    joint: Id,
  ): IAutoMovieResult<number, IAutoMovieArchetypeError, null> {
    return readModelJointMoment(model, joint);
  }

  /**
   * What resists a turning joint at rest: the moment of inertia of what it
   * carries, and the friction torque of a force measured at a site.
   *
   * @template Id The model's joint and site ids.
   * @template Dimension The family's dimensions.
   * @param model The compiled model.
   * @param joint The joint's id.
   * @param pull The force that just moves it and the site it was measured at.
   * @returns The resistance, or the findings on the joint, the site or the force.
   */
  export function jointResistance<
    Id extends string = string,
    Dimension extends string = string,
  >(
    model: IAutoMovieCompiledModel<Id, Dimension>,
    joint: Id,
    pull: IAutoMovieCompiledModel.IPull<Id>,
  ): IAutoMovieResult<
    IAutoMovieHingeResistance,
    IAutoMovieArchetypeError,
    null
  > {
    return readModelJointResistance(model, joint, pull);
  }

  /**
   * Break a model at rest into its declared fragments and what is left.
   *
   * @template Id The model's joint and site ids.
   * @template Dimension The family's dimensions.
   * @param model The compiled model.
   * @param hit What strikes it.
   * @returns The pieces, each a model with its own mass, `null` when the model
   *   does not break, or the findings on the hit.
   */
  export function split<
    Id extends string = string,
    Dimension extends string = string,
  >(
    model: IAutoMovieCompiledModel<Id, Dimension>,
    hit: IAutoMovieCompiledModel.IHit,
  ): IAutoMovieResult<
    IAutoMovieCompiledModel.ISplit<Id, Dimension> | null,
    IAutoMovieArchetypeError,
    null
  > {
    // The pieces keep the names the model gives.
    return splitModel(model, hit) as IAutoMovieResult<
      IAutoMovieCompiledModel.ISplit<Id, Dimension> | null,
      IAutoMovieArchetypeError,
      null
    >;
  }
}
