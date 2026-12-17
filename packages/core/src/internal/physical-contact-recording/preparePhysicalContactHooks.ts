import type {
  IAutoMovieContactReceipt,
  IAutoMoviePhysicalSimulationInput,
} from "@automovie/interface";

import type {
  AutoMovieCoreXpbdCollider,
} from "../../physics/collision/AutoMovieCoreXpbdCollider";
import type {
  IAutoMovieCorePhysicalBinding,
} from "../../physics/constraint/IAutoMovieCorePhysicalBinding";
import type {
  AutoMovieCoreXpbdWorld,
} from "../../physics/solver/AutoMovieCoreXpbdWorld";
import {
  prepareIsPhysicalPairExcluded,
} from "../physical-profile/prepareIsPhysicalPairExcluded";
import type { ISegment } from "./ISegment";

export function preparePhysicalContactHooks(
  input: IAutoMoviePhysicalSimulationInput.IInput,
  bound: IAutoMovieCorePhysicalBinding,
): AutoMovieCoreXpbdWorld.Filter {
  /*
   * Build the world's collider-pair filter for one bound run: two colliders of
   * the same segment, of a joint's two segments, or of a pair the profile
   * declares in `collisionExclusions` never touch; colliders of different scene
   * bodies, and a body's undeclared non-adjacent segments, always may. The world
   * consults the filter for contact response and for sensor overlaps alike, so
   * the compliant layer sees the same pairs as the rigid solve. Every collider of
   * a segment shares its record, including a compliant surface's rigid core. A
   * collider the binding does not identify is resolved by
   * `isPhysicalPairExcluded` on the live input, which the floor and unknown
   * colliders pass.
   * @param input The admitted simulation input: profiles, joints and exclusions.
   * @param bound The world's binding: collider identities by handle.
   * @returns The filter `AutoMovieCoreXpbdWorld.step` takes; true admits the pair.
   */
  // By body, then by two of its segments: whether they never touch.
  const apart: boolean[][][] = input.bodies.map(
    ({ profile }, body): boolean[][] => {
      const bones: readonly string[] = bound.bones[body]!;
      const links: readonly [number, number][] = [
        ...profile.joints.map((joint): [number, number] => [
          bones.indexOf(joint.parent),
          bones.indexOf(joint.child),
        ]),
        ...(profile.collisionExclusions ?? []).map(
          (pair): [number, number] => [
            bones.indexOf(pair.a),
            bones.indexOf(pair.b),
          ],
        ),
      ];
      const apart: boolean[][] = profile.segments.map(() => profile.segments.map(() => false));
      for (const [first, second] of links) {
        const a = apart[first];
        const b = apart[second];
        if (a === undefined || b === undefined) continue;
        a[second] = true;
        b[first] = true;
      }
      return apart;
    },
  );
  const pairExcluded: (first: number, second: number) => boolean =
    prepareIsPhysicalPairExcluded(input, bound);

  // The body and segment of each collider, by its handle.
  const owners: (ISegment | undefined)[] = bound.colliders.map(
    (identity: IAutoMovieContactReceipt["a"]): ISegment | undefined => {
      const body: number = bound.ids.indexOf(identity.body);
      const segment: number =
        bound.bones[body]?.indexOf(identity.bone) ?? -1;
      return segment < 0 ? undefined : { body, segment };
    },
  );

  return (
    first: AutoMovieCoreXpbdCollider,
    second: AutoMovieCoreXpbdCollider,
  ): boolean => !excluded(first.handle, second.handle);

  /*
   * Resolve the same-owner pairs once, keeping the profile lookup for unmapped
   * handles.
   */
  function excluded(first: number, second: number): boolean {
    const left: ISegment | undefined = owners[first];
    const right: ISegment | undefined = owners[second];
    if (left === undefined || right === undefined)
      return pairExcluded(first, second);
    if (left.body !== right.body) return false;
    if (left.segment === right.segment) return true;
    return apart[left.body]![left.segment]![right.segment]!;
  }
}
