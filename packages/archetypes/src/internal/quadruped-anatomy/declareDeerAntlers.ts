import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeDeer } from "../../models/animals/wildlife/AutoMovieArchetypeDeer";
import { MEASURE } from "../authored-measures/MEASURE";
import { MOST_COPIES } from "../authored-measures/MOST_COPIES";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import type { IQuadrupedFragment } from "./IQuadrupedFragment";

/**
 * A stag's antlers: each a straight beam of the stated curve length from the
 * skull to half the stated tip-to-tip width, with its tines leaning forward.
 *
 * Each beam is rooted its own radius inside the skull, whose radius is the
 * `headRadius` of the animal's draw.
 */
export function declareDeerAntlers(
  antlers: IAutoMovieModelDeclaration.IBind<Omit<AutoMovieArchetypeDeer.IAntlerForm, "tines">, string> & { readonly tines: number },
  color: string,
): IQuadrupedFragment<never> {
  const { curve, tipWidth, baseLong, baseShort, rootLean, tines, tineLength, tineRadius, tineLean } = antlers;
  const headRadius = quantity("headRadius");
  const radius = MEASURE.times(0.25, MEASURE.plus(baseLong, baseShort));
  const beams = [
    ["leftAntler", 1],
    ["rightAntler", -1],
  ] as const;
  const poll: IAutoMovieModelAnchor = {
    part: "head",
    align: { y: "min" },
    axes: "model",
  };
  const parts: Part[] = beams.map(
    ([id, side]): Part => {
      const root: Anchor = {
        ...poll,
        turn: { z: MEASURE.times(-side, rootLean) },
        reach: { y: difference(headRadius, radius) },
      };
      return {
        id,
        color,
        shape: {
          type: "strut",
          radius,
          from: root,
          to: {
            part: "head",
            cast: {
              from: { ...poll, offset: { x: MEASURE.times(side, MEASURE.times(0.5, tipWidth)) } },
              toward: { x: 0, y: 1, z: 0 },
              stop: { distance: curve, from: root },
            },
          },
        },
      };
    },
  );
  const branches = beams.map(([id]): Part => {
    const from: Anchor = {
      part: id,
      align: { y: { share: MEASURE.over({ dimension: "{tine}" }, MEASURE.plus(quantity("tines"), 1)) } },
    };
    return {
      id: id + "Tine{tine}",
      color,
      roughness: 0.8,
      shape: {
        type: "strut",
        radius: MEASURE.times(radius, tineRadius),
        from,
        to: {
          ...from,
          axes: "model",
          turn: { x: tineLean },
          reach: { y: MEASURE.times(curve, tineLength) },
        },
      },
    };
  });
  return {
    parts,
    fits: [{ parts: ["head", "leftAntler", "rightAntler"], depth: MEASURE.times(2, radius) }],
    carried: { head: parts.map(({ id }) => id) },
    groups: [{
      index: "tine", first: 1,
      count: { name: "tines", value: tines, least: 0, most: MOST_COPIES, reason: "Whole branches on each antler." },
      each: {
        parts: branches,
        fits: beams.map(([id]) => ({ parts: [id, id + "Tine{tine}"], depth: radius })),
        carries: { head: branches.map(({ id }) => id) },
      },
    }],
  };
}
type Anchor = IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, string>;

type Part = IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, string>;
