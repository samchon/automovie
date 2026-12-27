import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelFit,
  IAutoMovieModelJoint,
} from "@automovie/interface";

import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IRadialLimbs } from "./IRadialLimbs";

/**
 * Soft limbs as chains of round links, each on a ball joint at its root.
 *
 * @param limbs Where they grow and what they are made to.
 * @returns The parts, fits and joints to put into the model.
 */
export function declareRadialLimbs<D extends string, Id extends string>(
  limbs: IRadialLimbs<D, Id>,
): {
  parts: Node<IAutoMovieModelElement, D>[];
  fits: Node<IAutoMovieModelFit, D>[];
  joints: Node<IAutoMovieModelJoint<Id>, D>[];
} {
  const { count, links, root, tip } = limbs;
  const parts: Node<IAutoMovieModelElement, D>[] = [];
  const fits: Node<IAutoMovieModelFit, D>[] = [];
  const joints: Node<IAutoMovieModelJoint, D>[] = [];
  /** The end of the link before `index`, on the straight way to the tip. */
  const place = (turn: number, index: number) => {
    const share = index / links;
    return {
      part: null,
      offset: {
        z: sum<D>(scaled(1 - share, root.along), scaled(share, tip.along)),
      },
      turn: { z: turn },
      reach: {
        x: sum<D>(scaled(1 - share, root.out), scaled(share, tip.out)),
      },
    };
  };
  for (let index = 0; index < count; index++) {
    const turn = (360 / count) * index;
    // The limb runs to -Z. One shared direction turns each link outward.
    const lateral = {
      x: { function: "sin", of: turn },
      y: scaled<D>(-1, { function: "cos", of: turn }),
      z: 0,
    } as const;
    for (let link = 1; link <= links; link++) {
      const nameOf = (base: string, number: number) =>
        number === 1 ? base : `${base}Link${number}`;
      const part = nameOf(limbs.part(index), link);
      parts.push({
        id: part,
        roughness: 0.8,
        color: limbs.color,
        shape: {
          type: "strut",
          radius: limbs.radius,
          round: true,
          from: place(turn, link - 1),
          to: place(turn, link),
        },
      });
      if (link > 1)
        fits.push({
          parts: [nameOf(limbs.part(index), link - 1), part],
          depth: scaled(2, limbs.radius),
        });
      joints.push({
        ...limbs.limits,
        id: nameOf(limbs.joint(index), link),
        kind: "ball",
        at: { part, align: { y: "min" } },
        lateral,
        carries: [part],
        rides:
          link === 1
            ? (limbs.rides?.(index) ?? null)
            : nameOf(limbs.joint(index), link - 1),
      });
    }
  }
  return {
    parts,
    fits,
    // The caller's own type says which joints its limbs have.
    joints: joints as Node<IAutoMovieModelJoint<Id>, D>[],
  };
}

type Node<Value, D extends string> = IAutoMovieModelDeclaration.INode<Value, D>;
