import type {
  IAutoMovieEffector,
  IAutoMovieEntity,
  IAutoMovieLinkBody,
  IAutoMovieModelEntity,
  IAutoMovieModelPart,
  IAutoMovieRigidTransform,
  IAutoMovieTransform,
} from "@automovie/interface";

import { lowerArticulations } from "../entity-preparation/lowerArticulations";
import type { ILoweredContacts } from "../entity-preparation/ILoweredContacts";
import type { ILoweredJoint } from "../entity-preparation/ILoweredJoint";
import { lowerContacts } from "../entity-preparation/lowerContacts";
import { preparePlacedEntity } from "../entity-preparation/preparePlacedEntity";
import { prepareLocalPoint } from "../rigid-transforms/rigidTransform/prepareLocalPoint";
import { prepareRelative } from "../rigid-transforms/rigidTransform/prepareRelative";
import type { IModelBall } from "./IModelBall";
import type { IModelBody } from "./IModelBody";
import type { IModelContacts } from "./IModelContacts";
import type { IModelContext } from "./IModelContext";
import type { IModelWeight } from "./IModelWeight";
import { MODEL_ORIGIN } from "./MODEL_ORIGIN";
import { ModelTouchError } from "./ModelTouchError";
import { attemptModel } from "./attemptModel";
import { hostModelAnchor } from "./hostModelAnchor";
import { placeModelAnchor } from "./placeModelAnchor";
import { averageModelPoints } from "./properties/averageModelPoints";
import { readModelAnchor } from "./readModelAnchor";
import { readModelPart } from "./readModelPart";

/**
 * A model as the articulated rig motion laws read, or `null` when it declares
 * neither an entity nor a ball joint.
 *
 * Each joint is one link with the parts it carries, whose mass and centre are
 * summed as `mjCBody::InertiaFromGeom` of MuJoCo `da8449a12f`
 * (`src/user/user_objects.cc`) sums a body's geoms. A skin rides no link: its
 * parts deform it.
 *
 * @param parts The published parts.
 * @param weight How the mass divides over them, or `null` for none.
 */
export function describeModelEntity(
  context: IModelContext,
  contacts: IModelContacts,
  parts: readonly IAutoMovieModelPart[],
  weight: IModelWeight | null,
): IAutoMovieEntity | null {
  const { declaration } = context;
  const declared: IAutoMovieModelEntity | undefined = declaration.entity;
  if (declared === undefined && contacts.balls.length === 0) return null;
  let entity: IAutoMovieEntity | null = null;
  attemptModel(context, "articulation", "entity", declared, (): void => {
    const described: IAutoMovieEntity = describe(
      context,
      contacts,
      parts,
      weight,
      declared,
    );
    // Admitted once here, so that every reader finds a valid entity.
    preparePlacedEntity(described);
    entity = described;
  });
  return entity;
}

function describe(
  context: IModelContext,
  contacts: IModelContacts,
  parts: readonly IAutoMovieModelPart[],
  weight: IModelWeight | null,
  declared: IAutoMovieModelEntity | undefined,
): IAutoMovieEntity {
  const { declaration } = context;
  const link: string = declared?.root ?? "root";
  let frame: IAutoMovieRigidTransform = MODEL_ORIGIN;
  if (declared?.root !== undefined) {
    const carrier: string | undefined = contacts.carriers.get(
      readModelPart(context, declared.root).ids[0]!,
    );
    if (carrier !== undefined)
      throw new Error(
        `its root "${declared.root}" is carried by the joint "${carrier}"`,
      );
    frame = placeModelAnchor(context, { part: declared.root });
  }
  const joints: ILoweredJoint[] = [
    ...lowerArticulations(contacts.affordances),
    ...contacts.balls.map(
      (ball: IModelBall): ILoweredJoint => ({
        id: ball.id,
        kind: "ball",
        frame: transform(ball.frame),
        joint: ball.joint,
      }),
    ),
  ].map(
    (joint: ILoweredJoint): ILoweredJoint => ({
      ...joint,
      rides: contacts.hosts.get(joint.id) ?? undefined,
    }),
  );
  const lowered: ILoweredContacts = lowerContacts(
    { link, frame: transform(frame) },
    joints,
    contacts.affordances.map((affordance) => [
      affordance,
      contacts.siteHosts.get(affordance.id) ?? undefined,
    ]),
  );
  const frames: Map<string, IAutoMovieRigidTransform> = new Map(
    joints.map(
      (joint: ILoweredJoint): [string, IAutoMovieRigidTransform] => [
        joint.id,
        {
          position: joint.frame.translation,
          rotation: joint.frame.rotation,
        },
      ],
    ),
  );
  frames.set(link, frame);
  const id: string = declaration.id ?? declaration.dimensions.family;
  return {
    id,
    profile: declared?.profile ?? null,
    rig: {
      id,
      bones: [
        {
          bone: link,
          parent: null,
          rest: transform(frame),
          joint: { type: "fixed" },
        },
        ...lowered.bones,
      ],
    },
    bodies: embody(contacts, parts, weight, link, frames),
    sites: lowered.sites,
    slots: lowered.slots,
    effectors: (declared?.effectors ?? []).flatMap(
      (effector: IAutoMovieModelEntity.IEffector): IAutoMovieEffector[] => {
        const { at, chain, swingFold, optional, ...rest } = effector;
        readModelAnchor(context, at, new Set());
        const carrier: string =
          hostModelAnchor(context, contacts, at, null) ?? link;
        const contact: IAutoMovieRigidTransform | null = touch(
          () => placeModelAnchor(context, at),
          optional,
        );
        if (contact === null) return [];
        return [
          {
            ...rest,
            link: carrier,
            contact: prepareRelative(frames.get(carrier)!)(contact),
            chain: [...chain],
            ...(swingFold === undefined ? {} : { swingFold: { ...swingFold } }),
          },
        ];
      },
    ),
  };
}

/** A contact's frame, or `null` for an optional one that nothing touches. */
function touch(
  place: () => IAutoMovieRigidTransform,
  optional: true | undefined,
): IAutoMovieRigidTransform | null {
  try {
    return place();
  } catch (error) {
    if (optional === true && error instanceof ModelTouchError) return null;
    throw error;
  }
}

/** One body for each link that carries a part. */
function embody(
  { carriers }: IModelContacts,
  parts: readonly IAutoMovieModelPart[],
  weight: IModelWeight | null,
  root: string,
  frames: ReadonlyMap<string, IAutoMovieRigidTransform>,
): IAutoMovieLinkBody[] {
  const solids: ReadonlyMap<string, IModelBody> = new Map(
    (weight?.bodies ?? []).map((body: IModelBody): [string, IModelBody] => [
      body.id,
      body,
    ]),
  );
  const carried: Map<string, string[]> = new Map([[root, []]]);
  for (const { id, geometry } of parts) {
    if (geometry.type === "mesh" && geometry.mesh.partSkin !== undefined)
      continue;
    const link: string = carriers.get(id) ?? root;
    const own: string[] | undefined = carried.get(link);
    if (own === undefined) carried.set(link, [id]);
    else own.push(id);
  }
  return [...carried]
    .filter(([, own]: [string, string[]]): boolean => own.length !== 0)
    .map(([link, own]: [string, string[]]): IAutoMovieLinkBody => {
      const bodies: IModelBody[] = own.flatMap((id: string): IModelBody[] => {
        const body: IModelBody | undefined = solids.get(id);
        return body === undefined ? [] : [body];
      });
      let mass: number = 0;
      for (const body of bodies) mass += body.mass;
      return {
        link,
        body: {
          mass,
          centerOfMass:
            mass === 0
              ? null
              : prepareLocalPoint(frames.get(link)!)(
                  averageModelPoints(
                    bodies.map((body: IModelBody) => [
                      body.centerOfMass,
                      body.mass,
                    ]),
                    mass,
                  ),
                ),
        },
        shapes: [],
        parts: own,
      };
    });
}

function transform({
  position,
  rotation,
}: IAutoMovieRigidTransform): IAutoMovieTransform {
  return {
    translation: { ...position },
    rotation: { ...rotation },
    scale: { x: 1, y: 1, z: 1 },
  };
}
