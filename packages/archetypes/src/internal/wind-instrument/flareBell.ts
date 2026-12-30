import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeWindInstrument } from "../../models/music/AutoMovieArchetypeWindInstrument";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import type { IWindBuild } from "./IWindBuild";

/**
 * An instrument's bell along its own `+Y`, a wall of one thickness from its foot
 * to its rim.
 */
export function flareBell(bell: {
  flare: readonly IWindBuild.IFlare[];

  /** The diameters of its foot and its rim. */
  foot: Size;
  rim: Size;
  length: Size;

  /** The foot's bore, as a share of its diameter. */
  bore: number;
  color: string;
}): IAutoMovieModelDeclaration.INode<IAutoMovieModelElement, Dimension> {
  const wall = scaled(scaled<never>(0.5, difference<never>(1, bell.bore)), bell.foot);
  return {
    id: "bell",
    shape: {
      type: "tube",
      stations: [{ along: 0, open: 0 }, ...bell.flare, { along: 1, open: 1 }].map(
        ({ along, open }) => {
          const outer = sum(
            scaled(scaled<never>(0.5, difference<never>(1, open)), bell.foot),
            scaled(scaled<never>(0.5, open), bell.rim),
          );
          return {
            y: scaled(along, bell.length),
            outer,
            inner: difference(outer, wall),
          };
        },
      ),
    },
    color: bell.color,
  };
}
type Dimension = AutoMovieArchetypeWindInstrument.Dimension;

type Size = IAutoMovieModelDeclaration.IBind<number, Dimension>;
