import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelEntity,
  IAutoMovieModelJoint,
} from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";
import type { IJointedLeg } from "./IJointedLeg";

type Node<Value, D extends string> = IAutoMovieModelDeclaration.INode<Value, D>;
type Bind<D extends string> = IAutoMovieModelDeclaration.IBind<number, D>;

/**
 * Round bones from joint to joint of each leg, a ball joint at the head of each
 * bone and a foot at the lowest point of the last one, all as authored shares of
 * one size.
 *
 * Bone `k` of leg `leftLeg1` is the part `leftLeg1Bone<k>` on the joint
 * `leftLeg1Joint<k>`, from 1 at the body. The foot takes the leg's own id.
 *
 * @param legs The legs.
 * @param size What the shares are of.
 * @param radius A bone's radius.
 * @param color The bones' colour.
 * @returns The parts, joints and feet to put into the model.
 */
export function declareJointedLegs<D extends string>(
  legs: readonly IJointedLeg[],
  size: Bind<D>,
  radius: Bind<D>,
  color: string,
): {
  parts: Node<IAutoMovieModelElement, D>[];
  joints: Node<IAutoMovieModelJoint<`${string}Joint${number}`>, D>[];
  effectors: Node<IAutoMovieModelEntity.IEffector, D>[];
} {
  const bones = legs.map(({ id, side, rides, points }) => ({
    id,
    side,
    rides,
    bones: points.slice(1).map((to, index) => ({
      part: `${id}Bone${index + 1}`,
      joint: `${id}Joint${index + 1}` as const,
      parent: index === 0 ? undefined : (`${id}Joint${index}` as const),
      from: points[index]!,
      to,
      last: index === points.length - 2,
    })),
  }));
  const place = ([x, y, z]: IJointedLeg.Point) => ({
    part: null,
    offset: { x: scaled(x, size), y: scaled(y, size), z: scaled(z, size) },
  });
  return {
    parts: bones.flatMap((leg) =>
      leg.bones.map(({ part, from, to, last }) => ({
        id: part,
        color,
        shape: {
          type: "strut" as const,
          radius,
          from: place(from),
          to: place(to),
          // The foot's flat end meets the floor by its rim.
          ...(last ? { rim: "to" as const } : { round: true }),
        },
      })),
    ),
    joints: bones.flatMap((leg) =>
      leg.bones.map(({ part, joint, parent }) => ({
        id: joint,
        kind: "ball" as const,
        at: { part, align: { y: "min" as const } },
        lateral: { x: 0, y: 0, z: 1 },
        carries: [part],
        rides: (parent ?? leg.rides) as `${string}Joint${number}` | null,
      })),
    ),
    effectors: bones.map((leg) => ({
      id: leg.id,
      kind: "foot" as const,
      side: leg.side,
      at: {
        part: leg.bones.at(-1)!.part,
        farthest: { x: 0, y: -1, z: 0 },
        axes: "model" as const,
        facing: { out: { x: 0, y: -1, z: 0 }, along: { x: -1, y: 0, z: 0 } },
      },
      chain: leg.bones.map(({ joint }) => joint),
    })),
  };
}
