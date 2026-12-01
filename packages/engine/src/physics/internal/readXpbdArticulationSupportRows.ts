import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { AutoMovieEngineXpbdArticulation } from "../AutoMovieEngineXpbdArticulation";
import type { AutoMovieEngineXpbdBody } from "../AutoMovieEngineXpbdBody";
import { AutoMovieEngineXpbdWorld } from "../AutoMovieEngineXpbdWorld";
import { AutoMovieEngineXpbdSupportRows } from "../AutoMovieEngineXpbdSupportRows";

export namespace readXpbdArticulationSupportRows {
  export function prepareCollect(
    h: number,
    torsion: boolean = false,
  ): (
    tree: AutoMovieEngineXpbdArticulation.ITree,
    contacts: readonly AutoMovieEngineXpbdWorld.IContact[],
  ) => AutoMovieEngineXpbdArticulation.ISet {
    const perSecond: number = 1 / h;
    return (tree, contacts) => {
      function stateOf(body: AutoMovieEngineXpbdBody): number | undefined {
        return body.dynamic ? tree.places[body.handle] : undefined;
      }
      const set: AutoMovieEngineXpbdArticulation.ISet = { rows: [], patches: [] };
      for (const patch of AutoMovieEngineXpbdWorld.manifolds(contacts)) {
        const head: AutoMovieEngineXpbdWorld.IContact = patch[0]!;
        const first: number | undefined = stateOf(head.a.body);
        const second: number | undefined = stateOf(head.b.body);
        const onFirst: boolean = first !== undefined && !head.b.body.dynamic;
        const onSecond: boolean = second !== undefined && !head.a.body.dynamic;
        if (!onFirst && !onSecond) continue;
        const pressed: AutoMovieEngineXpbdWorld.IContact[] = patch.filter(
          (contact: AutoMovieEngineXpbdWorld.IContact): boolean =>
            contact.normalLambda > 0 || contact.separation <= 0,
        );
        if (pressed.length === 0) continue;
        const state: number = onFirst ? first! : second!;
        const body: AutoMovieEngineXpbdBody = tree.states[state]!.body;
        const other: AutoMovieEngineXpbdBody = onFirst
          ? head.b.body
          : head.a.body;
        // The normal points from the first collider toward the second.
        const push: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
          head.normal,
          onFirst ? -1 : 1,
        );
        // The contact passes' friction on the first body: the positional
        // multiplier over the substep and the velocity passes' impulse.
        const prior: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
          AutoMovieEngineVector3.add(
            AutoMovieEngineVector3.scale(head.tangentLambda, perSecond),
            head.frictionImpulse,
          ),
          onFirst ? 1 : -1,
        );
        // The tree body's present velocity at a point, relative to the other
        // side's, along a direction: what a hold must bring to rest.
        function relative(
          point: IAutoMovieVector3,
          direction: IAutoMovieVector3,
        ): number {
          const at: IAutoMovieVector3 = AutoMovieEngineVector3.add(
            point,
            tree.origin,
          );
          return AutoMovieEngineVector3.dot(
            direction,
            AutoMovieEngineVector3.subtract(
              body.velocityAtPoint(at),
              other.velocityAtPoint(at),
            ),
          );
        }
        const basis: IAutoMovieVector3[] = tangents(push);
        const points: IAutoMovieVector3[] = pressed.map(
          (contact: AutoMovieEngineXpbdWorld.IContact): IAutoMovieVector3 =>
            AutoMovieEngineVector3.subtract(
              AutoMovieEngineVector3.add(
                body.center,
                AutoMovieEngineQuaternion.rotateVector(
                  body.orientation,
                  onFirst ? contact.localA : contact.localB,
                ),
              ),
              tree.origin,
            ),
        );
        const centroid: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
          points.reduce(
            (
              sum: IAutoMovieVector3,
              point: IAutoMovieVector3,
            ): IAutoMovieVector3 => AutoMovieEngineVector3.add(sum, point),
            { x: 0, y: 0, z: 0 },
          ),
          1 / points.length,
        );
        const entry: AutoMovieEngineXpbdArticulation.IPatch = {
          friction: head.friction,
          normal: pressed.reduce(
            (sum: number, contact: AutoMovieEngineXpbdWorld.IContact): number =>
              sum + contact.normalLambda / h + contact.velocityImpulse,
            0,
          ),
          prior: {
            first: AutoMovieEngineVector3.dot(prior, basis[0]!),
            second: AutoMovieEngineVector3.dot(prior, basis[1]!),
          },
          normals: [],
          tangents: [],
        };
        pressed.forEach(
          (contact: AutoMovieEngineXpbdWorld.IContact, i: number): void => {
            const point: IAutoMovieVector3 = points[i]!;
            entry.normals.push(set.rows.length);
            set.rows.push({
              state,
              point,
              direction: push,
              lower: -(contact.normalLambda / h + contact.velocityImpulse),
              velocity: relative(point, push),
              contact,
            });
          },
        );
        for (const tangent of basis) {
          entry.tangents.push(set.rows.length);
          set.rows.push({
            state,
            point: centroid,
            direction: tangent,
            velocity: relative(centroid, tangent),
            contact: head,
          });
        }
        // Only a patch whose cone is open has torsional friction to give: its
        // moment comes from the levers between its pressed points (TSID
        // `contact-6d.cpp`, `updateForceGeneratorMatrix`, each point's
        // `skew(p_i)`), so the capacity mu sum_i (|r_i . t1| + |r_i . t2|) N_i
        // of the contact passes' normal impulses must be positive. A patch
        // pressed at one point, or loaded only where it has no lever, has a
        // cone that is the single point zero, its two bounds and its normals'
        // lower bounds all active and linearly dependent, which the dual
        // active-set method cannot take; TSID's contact keeps a least normal
        // force for the same reason (`updateForceInequalityConstraints`,
        // `m_fMin`).
        if (
          torsion &&
          head.friction *
            AutoMovieEngineXpbdSupportRows.capacity(
              points.map(
                (point: IAutoMovieVector3): IAutoMovieVector3 =>
                  AutoMovieEngineVector3.subtract(point, centroid),
              ),
              basis,
              pressed.map(
                (contact: AutoMovieEngineXpbdWorld.IContact): number =>
                  contact.normalLambda / h + contact.velocityImpulse,
              ),
            ) >
            0
        ) {
          entry.torsion = set.rows.length;
          set.rows.push({
            state,
            point: centroid,
            direction: push,
            moment: true,
            velocity: AutoMovieEngineVector3.dot(
              push,
              AutoMovieEngineVector3.subtract(body.angvel(), other.angvel()),
            ),
            contact: head,
          });
        }
        set.patches.push(entry);
      }
      return set;
    };
  }

  /*
   * Two unit tangents completing a unit normal to a right-handed basis.
   */
  function tangents(n: IAutoMovieVector3): IAutoMovieVector3[] {
    const seed: IAutoMovieVector3 =
      Math.abs(n.x) < Math.SQRT1_2
        ? { x: 1, y: 0, z: 0 }
        : { x: 0, y: 1, z: 0 };
    const t1: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
      AutoMovieEngineVector3.cross(n, seed),
    );
    return [t1, AutoMovieEngineVector3.cross(n, t1)];
  }
}
