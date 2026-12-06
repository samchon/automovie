import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieEngineXpbdArticulation } from "../../physics/AutoMovieEngineXpbdArticulation";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import type { AutoMovieEngineXpbdWorld } from "../../physics/AutoMovieEngineXpbdWorld";
import { readXpbdSupportTwistCapacity } from "./readXpbdSupportTwistCapacity";
import { add as addVector3 } from "../vectors/vector3/add";
import { dot as dotVector3 } from "../vectors/vector3/dot";
import { scale as scaleVector3 } from "../vectors/vector3/scale";
import { subtract as subtractVector3 } from "../vectors/vector3/subtract";
import { rotateVector as rotateVectorQuaternion } from "../rotation/quaternion/rotateVector";
import type { IXpbdSupportTree } from "./IXpbdSupportTree";
import { tangentsCollectXpbdSupportRows } from "./tangentsCollectXpbdSupportRows";

/** Read the contact rows and their support patches on one articulation. */
export function prepareCollectXpbdSupportRows(
  h: number,
  torsion: boolean = false,
): (
  tree: IXpbdSupportTree,
  patches: AutoMovieEngineXpbdWorld.IPatches,
) => AutoMovieEngineXpbdArticulation.ISet {
  const perSecond: number = 1 / h;
  return (tree, patches) => {
    function stateOf(body: AutoMovieEngineXpbdBody): number | undefined {
      return body.dynamic ? tree.places[body.handle] : undefined;
    }
    const set: AutoMovieEngineXpbdArticulation.ISet = {
      rows: [],
      patches: [],
    };
    for (const patch of patches) {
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
      const push: IAutoMovieVector3 = scaleVector3(
        head.normal,
        onFirst ? -1 : 1,
      );
      // The contact passes' friction on the first body: the positional
      // multiplier over the substep and the velocity passes' impulse.
      const prior: IAutoMovieVector3 = scaleVector3(
        addVector3(
          scaleVector3(head.tangentLambda, perSecond),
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
        const at: IAutoMovieVector3 = addVector3(
          point,
          tree.origin,
        );
        return dotVector3(
          direction,
          subtractVector3(
            body.velocityAtPoint(at),
            other.velocityAtPoint(at),
          ),
        );
      }
      const basis: IAutoMovieVector3[] = tangentsCollectXpbdSupportRows(push);
      const points = pressed.map((contact) => {
        const point: IAutoMovieVector3 = subtractVector3(
          addVector3(
            body.center,
            rotateVectorQuaternion(
              body.orientation,
              onFirst ? contact.localA : contact.localB,
            ),
          ),
          tree.origin,
        );
        const positional: number = contact.normalLambda / h;
        return {
          contact,
          point,
          positional,
          impulse: positional + contact.velocityImpulse,
        };
      });
      const centroid: IAutoMovieVector3 = scaleVector3(
        points.reduce(
          (sum: IAutoMovieVector3, { point }): IAutoMovieVector3 =>
            addVector3(sum, point),
          { x: 0, y: 0, z: 0 },
        ),
        1 / points.length,
      );
      const entry: AutoMovieEngineXpbdArticulation.IPatch = {
        friction: head.friction,
        normal: points.reduce(
          (sum: number, { contact, positional }): number =>
            sum + positional + contact.velocityImpulse,
          0,
        ),
        prior: {
          first: dotVector3(prior, basis[0]!),
          second: dotVector3(prior, basis[1]!),
        },
        normals: [],
        tangents: [],
      };
      for (const { contact, point, impulse } of points) {
        entry.normals.push(set.rows.length);
        set.rows.push({
          state,
          point,
          direction: push,
          lower: -impulse,
          velocity: relative(point, push),
          contact,
        });
      }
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
          readXpbdSupportTwistCapacity(
            points.map(
              ({ point }): IAutoMovieVector3 =>
                subtractVector3(point, centroid),
            ),
            basis,
            points.map(({ impulse }): number => impulse),
          ) >
          0
      ) {
        entry.torsion = set.rows.length;
        set.rows.push({
          state,
          point: centroid,
          direction: push,
          moment: true,
          velocity: dotVector3(
            push,
            subtractVector3(body.angvel(), other.angvel()),
          ),
          contact: head,
        });
      }
      set.patches.push(entry);
    }
    return set;
  };
}
