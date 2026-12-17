import type {
  IAutoMovieAffordance,
  IAutoMovieConstraintViolation,
  IAutoMovieModelAnchor,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { validateAffordance } from "../affordance-admission/validateAffordance";
import { AutoMovieCoreViolationCollector } from "../validation-diagnostics/AutoMovieCoreViolationCollector";
import type { IModelContacts } from "./IModelContacts";
import type { IModelContext } from "./IModelContext";
import type { IModelMember } from "./IModelMember";
import { attemptModel } from "./attemptModel";
import { checkModelReferences } from "./checkModelReferences";
import { findModelMember } from "./findModelMember";
import { locateModelAnchor } from "./locateModelAnchor";
import { nestModelAffordances } from "./nestModelAffordances";
import { placeModelAnchor } from "./placeModelAnchor";
import { outlineModelSite } from "./properties/outlineModelSite";
import { readModelAnchor } from "./readModelAnchor";
import { readModelPart } from "./readModelPart";

/**
 * Compute every joint's and site's frame, the parts each joint carries and what
 * each one rides.
 *
 * A joint carries its parts rigidly, as one Drake link carries the links welded
 * to it. A part has at most one joint and every joint one parent, as
 * `BuildForest` of Drake `a09e1934c7`
 * (`multibody/topology/spanning_forest.cc`) gives each link one inboard joint.
 *
 * A joint on a part it carries itself must state what it rides, as every joint
 * there and in MuJoCo states its parent; a silent root could detach it.
 *
 * @param published The published part ids.
 */
export function contactModel(
  context: IModelContext,
  published: ReadonlySet<string>,
): IModelContacts {
  const { declaration, members, contacts } = context;
  /** The joint of each published part. */
  const carriers: Map<string, string> = new Map();
  /** The joint of each whole assembly. */
  const groups: Map<string, string> = new Map();
  const parts: Map<string, string[]> = new Map();
  for (const member of members.values())
    for (const affordance of member.form!.nested?.model.affordances ?? [])
      for (const id of affordance.parts ?? [])
        carriers.set(`${member.id}/${id}`, `${member.id}/${affordance.id}`);

  for (const joint of declaration.joints ?? [])
    attemptModel(context, "articulation", joint.id, joint.carries, (): void => {
      const own: string[] = [];
      for (const name of joint.carries) {
        const { member, cell, inner } = findModelMember(context, name);
        const whole: boolean =
          member.form!.nested !== null && cell === null && inner === null;
        if (whole) {
          if (groups.has(name))
            throw new Error(`"${groups.get(name)}" already carries "${name}"`);
          groups.set(name, joint.id);
        }
        for (const id of readModelPart(context, name).ids) {
          const carrier: string | undefined = carriers.get(id);
          if (carrier !== undefined) {
            // A nested joint keeps its parts and rides this one.
            if (whole && carrier.startsWith(`${name}/`)) continue;
            throw new Error(`"${carrier}" already carries "${id}"`);
          }
          carriers.set(id, joint.id);
          own.push(id);
        }
      }
      parts.set(joint.id, own);
    });

  const nested: IAutoMovieAffordance[] = [...members.values()].flatMap(
    (member: IModelMember): IAutoMovieAffordance[] =>
      member.form!.nested === null
        ? []
        : nestModelAffordances(member, groups.get(member.id)),
  );
  const affordances: IAutoMovieAffordance[] = [];
  for (const joint of declaration.joints ?? [])
    attemptModel(context, "articulation", joint.id, joint.at, (): void => {
      const { at, carries: _, rides, ...rest } = joint;
      const own: string[] = parts.get(joint.id) ?? [];
      publish(
        { ...rest, extent: null, ...(own.length === 0 ? {} : { parts: own }) },
        at,
        rides === undefined ? carrierOf(at, joint.id) : rides,
      );
    });
  affordances.push(...nested);
  for (const site of declaration.sites ?? [])
    attemptModel(context, "site", site.id, site.at, (): void => {
      const { at, rides, extent, ...rest } = site;
      publish(
        {
          ...rest,
          extent:
            extent !== undefined
              ? extent.map(
                  (point: IAutoMovieVector3): IAutoMovieVector3 => ({
                    ...point,
                  }),
                )
              : site.kind === "stack-top"
                ? outline(site)
                : null,
        },
        at,
        rides === undefined ? carrierOf(at, null) : rides,
      );
    });
  if (context.errors.length === 0)
    checkModelReferences(context, affordances, published);
  return { affordances, carriers, groups };

  function publish(
    fields: Omit<IAutoMovieAffordance, "frame" | "rides">,
    at: IAutoMovieModelAnchor,
    rides: string | null,
  ): void {
    // Joints and sites that stand on one another in a circle are refused here.
    readModelAnchor(context, at, new Set(), [fields.id]);
    const frame: IAutoMovieRigidTransform = placeModelAnchor(context, at);
    const affordance: IAutoMovieAffordance = {
      ...fields,
      frame: {
        translation: { ...frame.position },
        rotation: { ...frame.rotation },
        scale: { x: 1, y: 1, z: 1 },
      },
      ...(rides === null ? {} : { rides }),
    };
    const collector: AutoMovieCoreViolationCollector =
      new AutoMovieCoreViolationCollector();
    validateAffordance(affordance, fields.id, collector);
    if (collector.items.length !== 0)
      throw new Error(
        collector.items
          .map((item: IAutoMovieConstraintViolation): string => item.expected)
          .join("; "),
      );
    affordances.push(affordance);
  }

  /** The face of its own part a site without an extent lies on. */
  function outline(site: IAutoMovieModelSite): IAutoMovieVector3[] {
    if (site.at.part === null)
      throw new Error("only a site on a part takes its extent from a face");
    return outlineModelSite(
      readModelPart(context, site.at.part),
      locateModelAnchor(context, site.at).frame,
    );
  }

  /** The joint that carries the part an anchor stands on. */
  function carrierOf(
    at: IAutoMovieModelAnchor,
    self: string | null,
    trail: readonly string[] = [],
  ): string | null {
    let carrier: string | null | undefined;
    if (at.part !== null)
      carrier =
        groups.get(at.part) ??
        carriers.get(readModelPart(context, at.part).ids[0]!);
    else if (at.contact !== undefined && !trail.includes(at.contact)) {
      const own: IAutoMovieModelJoint | IAutoMovieModelSite | undefined =
        contacts.get(at.contact);
      if (own === undefined)
        carrier = nested.find(
          (affordance: IAutoMovieAffordance): boolean =>
            affordance.id === at.contact,
        )?.rides;
      else
        carrier =
          own.rides === undefined
            ? carrierOf(own.at, own.id, [...trail, at.contact])
            : own.rides;
    }
    if (carrier === undefined) return null;
    if (carrier === self)
      throw new Error(
        `"${self}" stands on ${at.part === null ? `"${at.contact}"` : `"${at.part}"`}, which it carries itself, so state the joint it rides, or null for the model's root`,
      );
    return carrier;
  }
}
