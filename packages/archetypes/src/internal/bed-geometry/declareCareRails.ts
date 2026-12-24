import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeBed } from "../../models/furniture/AutoMovieArchetypeBed";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { releaseChannel } from "../rig-ties/releaseChannel";
import { shutUntilAny } from "../rig-ties/shutUntilAny";
import type { ICareRails } from "./ICareRails";

type Dimension = AutoMovieArchetypeBed.Dimension;
type Node<T> = IAutoMovieModelDeclaration.INode<T, Dimension>;
type Value = IAutoMovieModelDeclaration.IBind<number, Dimension>;

/** Each siderail, its side and the edge of it that meets the litter. */
const RAILS = [
  ["left", 1, "min"],
  ["right", -1, "max"],
] as const;

/**
 * Two raised siderails along the litter. Each drops by its rise, until its top
 * is level with the mattress, once its release lets go.
 *
 * @param props `rise` is the height over the mattress and `thickness` the panel's,
 *   metres, both in `color`.
 */
export function declareCareRails(props: {
  rise: Value;
  thickness: Value;
  color: string;
}): ICareRails {
  const { rise, thickness, color } = props;
  const length = quantity<Dimension>("length");
  return {
    parts: RAILS.map(
      ([side]): Node<IAutoMovieModelElement> => ({
        id: `rail-${side}`,
        shape: {
          type: "box",
          width: thickness,
          height: sum(quantity<Dimension>("thickness"), rise),
          depth: length,
        },
        color,
      }),
    ),
    connections: RAILS.map(
      ([side, sign, inner]): Node<IAutoMovieModelConnection> => ({
        parent: {
          part: null,
          offset: {
            x: scaled(0.5 * sign, quantity<Dimension>("width")),
            y: quantity<Dimension>("litter"),
          },
        },
        child: { part: `rail-${side}`, align: { x: inner, y: "min" } },
      }),
    ),
    joints: RAILS.map(([side, sign]): ICareRails["joints"][number] => ({
      id: `${side}RailDrop`,
      kind: "slider",
      at: {
        part: null,
        facing: {
          out: { x: sign, y: 0, z: 0 },
          along: { x: 0, y: -1, z: 0 },
        },
      },
      travel: rise,
      carries: [`rail-${side}`],
      rides: "lift",
    })),
    sites: RAILS.map(
      ([side, sign]): Node<
        IAutoMovieModelSite<AutoMovieArchetypeBed.CareRail>
      > => ({
        id: `${side}RailGrip`,
        symmetry: "half",
        at: {
          part: `rail-${side}`,
          align: { y: "max" },
          facing: {
            out: { x: sign, y: 0, z: 0 },
            along: { x: 0, y: 0, z: 1 },
          },
        },
        aperture: thickness,
        length,
      }),
    ),
    pairs: [
      ["leftRailGrip", "rightRailGrip"],
      ["leftRailDrop", "rightRailDrop"],
    ],
    channels: RAILS.map(([side]) => releaseChannel(`${side}RailRelease`)),
    couplings: RAILS.map(([side]) =>
      shutUntilAny<Dimension>(`${side}RailDrop`, [{ by: `${side}RailRelease` }]),
    ),
  };
}
