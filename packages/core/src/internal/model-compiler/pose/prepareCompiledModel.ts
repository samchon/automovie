import type {
  IAutoMovieAffordance,
  IAutoMovieArchetypeError,
  IAutoMovieArticulationSite,
  IAutoMovieCompiledModel,
  IAutoMovieCompiledModelPose,
  IAutoMovieCompiledModelReader,
  IAutoMovieModelPart,
  IAutoMoviePhysicalShape,
  IAutoMovieResult,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
} from "@automovie/interface";

import { prepareCompose } from "../../rigid-transforms/rigidTransform/prepareCompose";
import { prepareRelative } from "../../rigid-transforms/rigidTransform/prepareRelative";
import { compose as composeTransform } from "../../rigid-transforms/transform/compose";
import { createModelError } from "../createModelError";
import { prepareModelShapes } from "../properties/prepareModelShapes";
import { frameOfPart } from "./frameOfPart";
import type { IModelJoints } from "./IModelJoints";
import { prepareModelJoints } from "./prepareModelJoints";
import type { ModelLineLayer } from "./ModelLineLayer";
import { prepareModelLines } from "./prepareModelLines";
import { readModelVehicle } from "./readModelVehicle";

/** A part, joint or site as it stands on the link that moves it. */
interface IHung {
  /** The link's place. */
  readonly link: number;

  /** Its frame in that link's, or `null` when it is the link's own. */
  readonly local: IAutoMovieRigidTransform | null;
}

type Admission<T> = IAutoMovieResult<T, IAutoMovieArchetypeError, null>;

/**
 * Prepare the reading of a compiled model at any joint values.
 *
 * Its joints, lines and colliders are each prepared at the first pose that needs
 * them, so a model nobody poses costs nothing.
 */
export function prepareCompiledModel<
  Id extends string,
  Dimension extends string,
>(
  model: IAutoMovieCompiledModel<Id, Dimension>,
): IAutoMovieCompiledModelReader<Id, Dimension> {
  type Contact = IAutoMovieAffordance & { id: Id };
  const joints: () => IModelJoints = once(() =>
    prepareModelJoints(model.archetype, model.affordances),
  );
  const lines: () => ModelLineLayer = once(() => prepareModelLines(model));
  const shapes = once(() => prepareModelShapes(model));
  const partHangs: () => (IHung | null)[] = once(() =>
    model.parts.map((part): IHung | null => {
      const carrier: string | undefined = joints().carriers.get(part.id);
      return carrier === undefined ? null : hang(carrier, frameOfPart(part));
    }),
  );
  const contactHangs: () => (IHung | null)[] = once(() =>
    model.affordances.map((contact): IHung | null => {
      if (joints().links.has(contact.id))
        return { link: joints().links.get(contact.id)!, local: null };
      // A material site stays on its part, whatever else it rides.
      const carrier: string | undefined =
        (contact.materialPart === undefined
          ? undefined
          : joints().carriers.get(contact.materialPart)) ?? contact.rides;
      return carrier === undefined
        ? null
        : hang(carrier, {
            position: contact.frame.translation,
            rotation: contact.frame.rotation,
          });
    }),
  );
  const slots: () => ReadonlyMap<string, number> = once(
    () => new Map(model.affordances.map(({ id }, i) => [id as string, i])),
  );

  function hang(carrier: string, frame: IAutoMovieRigidTransform): IHung {
    const { translation, rotation } =
      model.affordances[slots().get(carrier)!]!.frame;
    return {
      link: joints().links.get(carrier)!,
      local: prepareRelative({ position: translation, rotation })(frame),
    };
  }

  function rest(): IAutoMovieCompiledModelPose<Id> {
    return publish(
      {},
      [...model.parts],
      model.affordances.map(
        (contact): Contact => own(contact, copy(contact.frame)),
      ),
      once(() => lines()([...model.parts], [...model.affordances])),
    );
  }

  function publish(
    state: Readonly<Partial<Record<string, number>>>,
    parts: IAutoMovieModelPart[],
    affordances: Contact[],
    states: () => ReadonlyMap<string, IAutoMovieCompiledModelPose.ILine>,
  ): IAutoMovieCompiledModelPose<Id> {
    const travels: () => ReadonlyMap<string, number> = once(() =>
      joints().travels(state),
    );
    const affordance = (id: string): Admission<Contact> => {
      const slot: number | undefined = slots().get(id);
      if (slot !== undefined) return { success: true, value: affordances[slot]! };
      return refuse({
        kind: "affordance",
        archetype: model.archetype,
        axis: "affordance",
        value: id,
        feasible: {
          kind: "alternatives",
          values: affordances.map(({ id }): string => id),
        },
        reason: `${model.name} has no affordance "${id}"`,
        fix: "name one of the affordances this archetype declares",
      });
    };
    return {
      get travels(): ReadonlyMap<string, number> {
        return travels();
      },
      parts,
      affordances,
      shapes: (): IAutoMoviePhysicalShape[] => shapes()(parts),
      travel: (id: string): Admission<number> => {
        const travel: number | undefined = travels().get(id);
        if (travel !== undefined) return { success: true, value: travel };
        return refuse({
          kind: "articulation",
          archetype: model.archetype,
          axis: "articulation",
          value: id,
          feasible: { kind: "alternatives", values: [...travels().keys()] },
          reason: `"${id}" is not an articulation of this model`,
          fix: "name one of the model's articulations",
        });
      },
      affordance,
      placed: (id, placement): Admission<IAutoMovieTransform> => {
        const contact: Admission<Contact> = affordance(id);
        return contact.success
          ? { success: true, value: composeTransform(placement, contact.value.frame) }
          : contact;
      },
      vehicle: (command) =>
        readModelVehicle<Id>(
          {
            archetype: model.archetype,
            dimensions: model.dimensions,
            affordance,
            has: (id: string): boolean => slots().has(id),
          },
          command,
        ),
      line: (id: string): Admission<IAutoMovieCompiledModelPose.ILine> => {
        if (model.spans.some((span): boolean => span.id === id))
          return { success: true, value: { ...states().get(id)! } };
        return refuse({
          kind: "parameter",
          archetype: model.archetype,
          axis: "line",
          value: id,
          feasible: {
            kind: "alternatives",
            values: model.spans.map((span): string => span.id),
          },
          reason: `the model has no line "${id}"`,
          fix: "name one of its lines",
        });
      },
    };
  }

  return {
    pose: (state): Admission<IAutoMovieCompiledModelPose<Id>> => {
      if (Object.keys(state).length === 0)
        return { success: true, value: rest() };
      const placed = joints().read(state);
      if (!placed.success) return placed;
      const parts: IAutoMovieModelPart[] = model.parts.map((part, i) => {
        const hung: IHung | null = partHangs()[i]!;
        return hung === null
          ? part
          : { ...part, transform: place(placed.value, hung) };
      });
      const affordances: Contact[] = model.affordances.map(
        (contact, i): Contact => {
          const hung: IHung | null = contactHangs()[i]!;
          return own(
            contact,
            hung === null ? copy(contact.frame) : place(placed.value, hung),
          );
        },
      );
      if (model.spans.length === 0)
        return {
          success: true,
          value: publish(state, parts, affordances, () => new Map()),
        };
      try {
        const states = lines()(parts, affordances);
        return {
          success: true,
          value: publish(state, parts, affordances, () => states),
        };
      } catch (error) {
        if (!(error instanceof Error)) throw error;
        return refuse({
          kind: "articulation",
          archetype: model.archetype,
          axis: "line",
          value: { ...state },
          reason: `a line cannot be laid at these joint values: ${error.message}`,
          fix: "set the joints where each line's ends stay apart",
        });
      }
    },

    site: (pose) => {
      if (model.spans.length !== 0) return undefined;
      type State = Readonly<Partial<Record<string, number>>>;
      const select = (id: string) => {
        const slot: number | undefined = slots().get(id);
        const hung: IHung | null =
          slot === undefined ? null : contactHangs()[slot]!;
        const read = once(() =>
          joints().demand(hung === null ? [] : [hung.link]),
        );
        return (state: State) => {
          const placed = read()(state);
          if (!placed.success)
            return {
              ...placed,
              value: slot === undefined ? null : pose.affordances[slot]!,
            };
          if (slot === undefined)
            return { success: true, value: null } as const;
          const contact: Contact = model.affordances[slot]!;
          return {
            success: true,
            value: own(
              contact,
              hung === null ? copy(contact.frame) : place(placed.value, hung),
            ),
          } as const;
        };
      };
      const site: IAutoMovieArticulationSite<State> = Object.assign(
        (id: string, state: State): IAutoMovieAffordance | undefined => {
          const result = select(id)(state);
          return result.success ? (result.value ?? undefined) : undefined;
        },
        { select },
      );
      return site;
    },

    carry: (parts, frames) => carryCompiledModel(model, lines, parts, frames),
  };
}

/** The model with its rest parts where a rig put them. */
function carryCompiledModel<Id extends string, Dimension extends string>(
  model: IAutoMovieCompiledModel<Id, Dimension>,
  lines: () => ModelLineLayer,
  posed: readonly IAutoMovieModelPart[],
  frames: readonly IAutoMovieTransform[] | undefined,
): IAutoMovieCompiledModel<Id, Dimension> {
  if (frames !== undefined && frames.length !== model.affordances.length)
    throw new Error(
      `${frames.length} frames were given for ${model.affordances.length} joints and sites`,
    );
  if (
    posed.length !== model.parts.length ||
    posed.some(({ id }, i): boolean => id !== model.parts[i]!.id)
  )
    throw new Error("the parts given are not the model's, in its order");
  const parts: IAutoMovieModelPart[] = [...posed];
  const affordances: (IAutoMovieAffordance & { id: Id })[] =
    model.affordances.map((contact, i) => {
      if (frames !== undefined) return own(contact, frames[i]!);
      const owner: number = model.parts.findIndex(
        ({ id }): boolean => id === contact.materialPart,
      );
      if (owner === -1) return own(contact, copy(contact.frame));
      const { translation, rotation } = contact.frame;
      const frame: IAutoMovieRigidTransform = prepareCompose(
        frameOfPart(posed[owner]!),
      )(
        prepareRelative(frameOfPart(model.parts[owner]!))({
          position: translation,
          rotation,
        }),
      );
      return own(contact, transform(frame));
    });
  if (model.spans.length !== 0) lines()(parts, affordances);
  // The links stand at the old rest, so they do not describe these parts.
  return { ...model, parts, affordances, entity: null };
}

function place(
  links: readonly (IAutoMovieTransform | undefined)[],
  { link, local }: IHung,
): IAutoMovieTransform {
  const { translation, rotation }: IAutoMovieTransform = links[link]!;
  return local === null
    ? copy(links[link]!)
    : transform(prepareCompose({ position: translation, rotation })(local));
}

function transform({
  position,
  rotation,
}: IAutoMovieRigidTransform): IAutoMovieTransform {
  return { translation: position, rotation, scale: { x: 1, y: 1, z: 1 } };
}

/**
 * A contact at a frame whose lists and tables are its own, so that a caller's
 * change to one pose's steering table or part list reaches no other pose.
 */
function own<Contact extends IAutoMovieAffordance>(
  contact: Contact,
  frame: IAutoMovieTransform,
): Contact {
  const { frame: _, ...rest } = contact;
  return { ...structuredClone(rest), frame } as Contact;
}

function copy({
  translation,
  rotation,
  scale,
}: IAutoMovieTransform): IAutoMovieTransform {
  return {
    translation: { ...translation },
    rotation: { ...rotation },
    scale: { ...scale },
  };
}

function refuse(
  input: Parameters<typeof createModelError>[0],
): IAutoMovieResult.IFailure<null, IAutoMovieArchetypeError> {
  return { success: false, value: null, errors: [createModelError(input)] };
}

/** Run an operation at its first read and keep what it gives. */
function once<T extends object>(run: () => T): () => T {
  let value: T | undefined;
  return (): T => (value ??= run());
}
