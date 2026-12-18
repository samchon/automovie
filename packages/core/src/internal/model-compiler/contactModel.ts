import type {
  IAutoMovieAffordance,
  IAutoMovieConstraintViolation,
  IAutoMovieModelJoint,
  IAutoMovieModelSite,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { ARTICULATION_KINDS } from "../affordance-admission/ARTICULATION_KINDS";
import { validateAffordance } from "../affordance-admission/validateAffordance";
import { prepareCompose } from "../rigid-transforms/rigidTransform/prepareCompose";
import { AutoMovieCoreViolationCollector } from "../validation-diagnostics/AutoMovieCoreViolationCollector";
import type { IModelBall } from "./IModelBall";
import type { IModelContacts } from "./IModelContacts";
import type { IModelContext } from "./IModelContext";
import type { IModelMember } from "./IModelMember";
import { attemptModel } from "./attemptModel";
import { checkModelReferences } from "./checkModelReferences";
import { coupleModelJoints } from "./couplings/coupleModelJoints";
import { createModelBall } from "./createModelBall";
import { findModelMember } from "./findModelMember";
import { hostModelAnchor } from "./hostModelAnchor";
import { limitModelJoint } from "./limitModelJoint";
import { nestModelAffordances } from "./nestModelAffordances";
import { placeModelAnchor } from "./placeModelAnchor";
import { completeModelSite } from "./properties/completeModelSite";
import { measureModelBeam } from "./properties/measureModelBeam";
import type { IModelSitePlace } from "./properties/IModelSitePlace";
import { placeModelSite } from "./properties/placeModelSite";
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
  const { declaration, members } = context;
  const carriers: Map<string, string> = new Map();
  const groups: Map<string, string> = new Map();
  const hosts: Map<string, string | null> = new Map();
  const siteHosts: Map<string, string | null> = new Map();
  const standing = { carriers, groups, hosts, siteHosts };
  const parts: Map<string, string[]> = new Map();
  for (const member of members.values())
    for (const [part, joint] of member.form!.nested?.contacts.carriers ?? [])
      carriers.set(`${member.id}/${part}`, `${member.id}/${joint}`);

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

  for (const member of members.values())
    for (const table of ["hosts", "siteHosts"] as const)
      for (const [id, host] of member.form!.nested?.contacts[table] ?? [])
        standing[table].set(
          `${member.id}/${id}`,
          host === null
            ? (groups.get(member.id) ?? null)
            : `${member.id}/${host}`,
        );
  const spheres: ReadonlyMap<string, IAutoMovieModelJoint> = new Map(
    (declaration.joints ?? [])
      .filter(({ kind }: IAutoMovieModelJoint): boolean => kind === "ball")
      .map((joint: IAutoMovieModelJoint) => [joint.id, joint]),
  );
  const balls: IModelBall[] = [];
  const own: IAutoMovieAffordance[] = [];
  for (const joint of declaration.joints ?? [])
    attemptModel(context, "articulation", joint.id, joint.at, (): void => {
      stand(hosts, joint, joint.id);
      const frame: IAutoMovieRigidTransform = placeModelAnchor(
        context,
        joint.at,
      );
      const carried: string[] = parts.get(joint.id) ?? [];
      if (joint.kind === "ball") {
        const above: IAutoMovieModelJoint | undefined = spheres.get(
          hosts.get(joint.id) ?? "",
        );
        balls.push({
          id: joint.id,
          frame,
          joint: createModelBall(
            joint,
            frame.rotation,
            above === undefined
              ? null
              : placeModelAnchor(context, above.at).rotation,
          ),
          parts: carried,
        });
        return;
      }
      const {
        at: _,
        carries: __,
        rides: ___,
        follows: ____,
        travel: _____,
        beam,
        ...rest
      } = joint;
      const travel: number | undefined = limitModelJoint(
        context,
        standing,
        joint,
        frame,
      );
      own.push(
        publish(
          {
            ...rest,
            ...(travel === undefined ? {} : { travel }),
            ...(beam === undefined
              ? {}
              : { beam: measureModelBeam(context, joint) }),
            extent: null,
            ...(carried.length === 0 ? {} : { parts: carried }),
          },
          frame,
        ),
      );
    });
  const sites: IAutoMovieAffordance[] = [];
  for (const site of declaration.sites ?? [])
    attemptModel(context, "site", site.id, site.at, (): void => {
      stand(siteHosts, site, null);
      if (site.to !== undefined)
        readModelAnchor(context, site.to, new Set(), [site.id]);
      const { frame, span }: IModelSitePlace = placeModelSite(context, site);
      sites.push(publish(completeModelSite(context, site, frame, span), frame));
    });

  for (const member of members.values()) {
    const inner: readonly IModelBall[] =
      member.form!.nested?.contacts.balls ?? [];
    if (inner.length === 0) continue;
    const place: (frame: IAutoMovieRigidTransform) => IAutoMovieRigidTransform =
      prepareCompose(member.frame!);
    for (const ball of inner)
      balls.push({
        id: `${member.id}/${ball.id}`,
        frame: place(ball.frame),
        joint: ball.joint,
        parts: ball.parts.map((id: string): string => `${member.id}/${id}`),
      });
  }
  const spherical: ReadonlySet<string> = new Set(
    balls.map(({ id }: IModelBall): string => id),
  );
  const nested: IAutoMovieAffordance[] = [...members.values()].flatMap(
    (member: IModelMember): IAutoMovieAffordance[] =>
      member.form!.nested === null
        ? []
        : nestModelAffordances(
            member,
            articulation(groups.get(member.id)) ?? undefined,
          ),
  );
  const affordances: IAutoMovieAffordance[] = [...own, ...nested, ...sites];
  coupleModelJoints(context, standing, [...own, ...nested]);
  const joints: ReadonlySet<string> = new Set([
    ...spherical,
    ...affordances
      .filter(({ kind }: IAutoMovieAffordance): boolean =>
        ARTICULATION_KINDS.includes(kind),
      )
      .map(({ id }: IAutoMovieAffordance): string => id),
  ]);
  for (const ball of balls)
    attemptModel(context, "articulation", ball.id, null, (): void => {
      const host: string | null = hosts.get(ball.id)!;
      if (host !== null && !joints.has(host))
        throw new Error(`it rides "${host}", which is no joint of the model`);
      // At the balls' rest, what they carry moves with the joint above them.
      const mover: string | null | undefined = articulation(ball.id);
      if (mover === undefined)
        throw new Error("it rides itself through the joints above it");
      if (mover === null || !joints.has(mover) || ball.parts.length === 0)
        return;
      const joint: IAutoMovieAffordance = affordances.find(
        ({ id }: IAutoMovieAffordance): boolean => id === mover,
      )!;
      joint.parts = [...(joint.parts ?? []), ...ball.parts];
    });
  for (const [table, entries] of [
    [hosts, own],
    [siteHosts, sites],
  ] as const)
    for (const affordance of entries) {
      const mover: string | null | undefined = articulation(
        table.get(affordance.id),
      );
      if (mover !== null && mover !== undefined) affordance.rides = mover;
    }
  if (context.errors.length === 0)
    checkModelReferences(context, affordances, published);
  return { affordances, balls, ...standing };

  /** Record what a joint or site rides and check what its anchor names. */
  function stand(
    table: Map<string, string | null>,
    { id, at, rides }: IAutoMovieModelJoint | IAutoMovieModelSite,
    self: string | null,
  ): void {
    table.set(
      id,
      rides === undefined ? hostModelAnchor(context, standing, at, self) : rides,
    );
    // Joints and sites that stand on one another in a circle are refused here.
    readModelAnchor(context, at, new Set(), [id]);
  }

  /**
   * The joint itself, or the first above it that is no ball joint: `null` at the
   * root, `undefined` for ball joints that ride one another in a circle.
   */
  function articulation(
    id: string | null | undefined,
  ): string | null | undefined {
    let host: string | null = id ?? null;
    for (let i: number = 0; i <= spherical.size; ++i) {
      if (host === null || !spherical.has(host)) return host;
      host = hosts.get(host) ?? null;
    }
    return undefined;
  }

  function publish(
    fields: Omit<IAutoMovieAffordance, "frame" | "rides">,
    frame: IAutoMovieRigidTransform,
  ): IAutoMovieAffordance {
    const affordance: IAutoMovieAffordance = {
      ...fields,
      frame: {
        translation: { ...frame.position },
        rotation: { ...frame.rotation },
        scale: { x: 1, y: 1, z: 1 },
      },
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
    return affordance;
  }
}
