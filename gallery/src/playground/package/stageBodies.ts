import type { AutoMovieCompiler } from "@automovie/compiler";
import { AutoMovieGeometryRigidTransform } from "@automovie/geometry";
import type {
  IAutoMovieBodyMeasure,
  IAutoMovieCompilerLocation,
  IAutoMovieDeclaration,
  IAutoMovieError,
  IAutoMovieHumanInput,
  IAutoMovieModelDeclaration,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieStagingBody,
} from "@automovie/interface";

import { SceneArchetype } from "../../scenes/package/SceneArchetype";
import { fittedBone } from "../../scenes/package/fittedBone";
import { wornSurface } from "../../scenes/package/wornSurface";
import type { IPlaygroundStaging } from "../structures/IPlaygroundStaging";
import type { IStagedComposition } from "../structures/IStagedComposition";
import { PlaygroundConstraintRefusal } from "./PlaygroundConstraintRefusal";
import { performerModel } from "./performerModel";
import { playgroundEntityPlan } from "./playgroundEntityPlan";

/**
 * Place the performers and the objects of a composition as bodies of a staging.
 *
 * A person stands with the lowest of its ends on its point of the floor. The origin of every
 * other model stands where the composition puts it. A body for which there is no model is left
 * out with a finding, and one with a faulty model is placed all the same.
 */
export function stageBodies(
  { performers, objects }: Pick<IPlaygroundStaging, "performers" | "objects">,
  compiler: AutoMovieCompiler,
  location: IAutoMovieCompilerLocation,
): stageBodies.IBodies {
  const bodies: IAutoMovieStagingBody[] = [];
  const declarations: IAutoMovieDeclaration[] = [];
  const findings: IAutoMovieError[] = [];
  const omitted: string[] = [];
  /** The outside of what each wearer has on a bone so far. */
  const surfaces = new Map<string, IAutoMovieBodyMeasure>();

  for (const performer of performers) {
    const { subject, body } = performer;
    const declaration = performerModel(body, subject);
    if (declaration === null) {
      omitted.push(subject);
      findings.push(PlaygroundConstraintRefusal.finding(
        subject, "body", body, `Nobody is known by the name ${performerModel.bodyName(body)}.`,
        "Name a known person or declare the body.",
      ));
    } else place(declaration, declaration.type === "human" ? standing(declaration) : rootOf(declaration), performer);
  }
  for (const object of objects) {
    const { subject, worn } = object;
    const layer = worn === undefined ? null : layerOf(object, worn);
    const model = read(subject, SceneArchetype.prepare(object, layer?.measure, compiler));
    if (model === null) {
      omitted.push(subject);
      continue;
    }
    if (layer !== null) surfaces.set(layer.id, wornSurface(layer.measure, model.dimensions));
    place(model.declaration, rootOf(model.declaration), object);
  }
  return { bodies, declarations, findings, omitted };

  /** Keep what is wrong with a subject and go on with the best that there is of it. */
  function read<Value, Fallback>(subject: string, result: IAutoMovieResult<Value, IAutoMovieError, Fallback>): Value | Fallback {
    const located = PlaygroundConstraintRefusal.located(result, subject);
    if (!located.success) findings.push(...located.errors);
    findings.push(...(located.warnings ?? []));
    return located.value;
  }

  function place(
    declaration: IAutoMovieHumanInput | IAutoMovieModelDeclaration,
    root: IAutoMovieRigidTransform,
    { subject: id, on = { type: "world" }, values, fixed, ...at }: IPlaced,
  ): void {
    declarations.push(declaration);
    bodies.push({
      id, location, rig: { type: "reference", target: declaration.type, id: declaration.id, location },
      start: {
        in: on,
        place: AutoMovieGeometryRigidTransform.prepareCompose(playgroundEntityPlan.placement(at))(root),
        ...(values === undefined ? {} : { values }),
      },
      ...(fixed === undefined ? {} : { fixed }),
    });
  }

  /** The root of a person over the ground below it. */
  function standing(person: IAutoMovieHumanInput): IAutoMovieRigidTransform {
    const ends = read(person.id, compiler.model.product(person, { type: "rig" }))?.ends ?? [];
    return { ...LEVEL, position: { x: 0, y: Math.max(0, ...ends.map(({ rest }) => -rest.position.y)), z: 0 } };
  }

  /** The root of a model in the frame of the model. One without joints is its own root. */
  function rootOf(model: IAutoMovieModelDeclaration): IAutoMovieRigidTransform {
    const entity = read(model.id, compiler.model.product(model, { type: "entity" }));
    const rest = entity?.rig.bones.find(({ parent }) => parent === null)?.rest;
    return rest === undefined ? LEVEL : { position: rest.translation, rotation: rest.rotation };
  }

  /** The surface to which a worn piece is built, or null when nobody has it. */
  function layerOf(
    object: IPlaygroundStaging.IObject,
    worn: NonNullable<IPlaygroundStaging.IObject["worn"]>,
  ): { readonly id: string; readonly measure: IAutoMovieBodyMeasure } | null {
    const wearer = performers.find(({ subject }) => subject === worn.subject);
    const person = wearer === undefined ? null : performerModel.human(wearer.body, worn.subject);
    const bone = read(object.subject, fittedBone(object, worn));
    if (person === null || bone === null) return null;
    const id: string = `${worn.subject}:${bone}`;
    const measure = surfaces.get(id) ?? read(worn.subject, compiler.model.product(person, { type: "measure" }));
    return measure === null ? null : { id, measure };
  }
}
export namespace stageBodies {
  /** The bodies, the models that they name and what is wrong with them. */
  export interface IBodies extends Pick<IStagedComposition, "declarations" | "findings" | "omitted"> {
    readonly bodies: readonly IAutoMovieStagingBody[];
  }
}

/** What performers and objects state alike. */
type IPlaced = Pick<IPlaygroundStaging.IObject, "subject" | "on" | "values" | "fixed" | "x" | "y" | "z" | "yaw" | "rotation">;

const LEVEL: IAutoMovieRigidTransform = { position: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 } };
