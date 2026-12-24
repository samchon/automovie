import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeSwing } from "../../models/architecture/structure/AutoMovieArchetypeSwing";
import { FREE_AXLE } from "../authored-measures/FREE_AXLE";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sitting } from "../contact-surfaces/sitting";
import { touching } from "../contact-surfaces/touching";

type Dimension = AutoMovieArchetypeSwing.Dimension;
type Affordance = AutoMovieArchetypeSwing.Affordance;

const CHAINS = [
  { id: "rightChain", link: "rightChainLink", side: "min", x: -0.5 },
  { id: "leftChain", link: "leftChainLink", side: "max", x: 0.5 },
] as const;

/** How far the seat swings to either side: beyond level its chains go slack, degrees. */
const LEVEL: number = 90;

/** A seat that hangs on a chain at each side and swings about the pivot axis. */
export function declareSwingSeat(
  colors: Readonly<Record<"seat" | "chain", string>>,
): Required<
  Pick<
    IAutoMovieModelDeclaration<Affordance, Dimension>,
    "relations" | "parts" | "connections" | "joints" | "sites"
  >
> {
  const pivot = quantity<Dimension>("pivot");
  const across = quantity<Dimension>("seatWidth");
  const deep = quantity<Dimension>("seatDepth");
  const chain = quantity<Dimension>("chainDiameter");
  return {
    // A hand's whole hold lies on its chain, over the seat and under the pivot.
    relations: CHAINS.map(({ id, link }) => ({
      type: "inside" as const,
      things: [{ site: id }],
      of: link,
    })),
    parts: [
      {
        id: "seat",
        color: colors.seat,
        shape: {
          type: "box",
          width: across,
          height: quantity<Dimension>("thickness"),
          depth: deep,
        },
      },
      ...CHAINS.map(
        ({
          link,
          side,
          x,
        }): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelElement,
          Dimension
        > => ({
          id: link,
          color: colors.chain,
          // A chain under a rider's weight is straight, so it is a stiff rod.
          shape: {
            type: "strut",
            radius: scaled(0.5, chain),
            from: { part: null, offset: { x: scaled(x, across), y: pivot } },
            to: { part: "seat", align: { x: side, y: "max" } },
          },
        }),
      ),
    ],
    connections: [
      {
        parent: {
          part: null,
          offset: { y: quantity<Dimension>("clearance") },
        },
        child: { part: "seat", align: { y: "max" } },
      },
    ],
    joints: [
      {
        id: "swing",
        kind: "hinge",
        at: {
          part: null,
          offset: { y: pivot },
          facing: { out: { x: 1, y: 0, z: 0 }, along: { x: 0, y: 0, z: 1 } },
        },
        travel: LEVEL,
        reverse: LEVEL,
        strength: FREE_AXLE,
        carries: ["seat", ...CHAINS.map(({ link }) => link)],
        rides: null,
      },
    ],
    sites: touching([
      ...CHAINS.map(
        ({
          id,
          side,
        }): IAutoMovieModelDeclaration.INode<
          IAutoMovieModelSite<Affordance>,
          Dimension
        > => ({
          id,
          symmetry: "round",
          grip: "power",
          at: {
            part: "seat",
            align: { x: side, y: "max" },
            offset: { y: quantity<Dimension>("grip") },
            facing: {
              out: { x: 0, y: 0, z: -1 },
              along: { x: 0, y: 1, z: 0 },
            },
          },
          length: quantity<Dimension>("gripLength"),
          aperture: chain,
        }),
      ),
      sitting({
        id: "seat",
        at: { part: "seat", align: { y: "max", z: "max" } },
        width: across,
        depth: deep,
      }),
    ]),
  };
}
