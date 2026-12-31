import { sum } from "../authored-measures/sum";
import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelConnection,
  IAutoMovieModelCoupling,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import { MATERIAL_DENSITIES } from "../authored-measures/MATERIAL_DENSITIES";
import { difference } from "../authored-measures/difference";
import { scaled } from "../authored-measures/scaled";
import { geared } from "../rig-ties/geared";
import type { IFoldingHoodJoint } from "./IFoldingHoodJoint";

type Node<T, D extends string> = IAutoMovieModelDeclaration.INode<T, D>;
type Bind<T, D extends string> = IAutoMovieModelDeclaration.IBind<T, D>;

/** Estimated thickness of a hood's cloth over its hoop where its author states none, metres. */
const CLOTH: number = 0.004;

/** The hood's gores from its foot to its lip. */
const GORES = [
  { id: "hoodFoot", joint: null },
  { id: "hoodMiddle", joint: "hoodFold" },
  { id: "hoodLip", joint: "hood" },
] as const;

/**
 * A folding hood of three gores that turn about one line. Each gore lies inside
 * the one before it, so that the lip draws them back over one another.
 *
 * @param hood Its reach from the line and its cloth's thickness, metres, and the
 *   angle it covers, degrees; none when absent.
 * @param line The line's middle: `+Y` along it, `+X` up and `-Z` toward the
 *   hood's foot, where it folds.
 * @param across The hood's width along the line.
 * @param color The cloth's colour.
 */
export function declareFoldingHood<D extends string>(
  hood: { radius: number; cover: number; cloth?: number } | undefined,
  line: Bind<IAutoMovieModelAnchor, D>,
  across: Bind<number, D>,
  color: string,
): {
  parts: Node<IAutoMovieModelElement, D>[];
  connections: Node<IAutoMovieModelConnection, D>[];
  joints: Node<IFoldingHoodJoint, D>[];
  couplings: Node<IAutoMovieModelCoupling, D>[];
} {
  if (hood === undefined)
    return { parts: [], connections: [], joints: [], couplings: [] };
  const gore = { operator: "/" as const, left: hood.cover, right: GORES.length };
  const cloth: number = hood.cloth ?? CLOTH;
  return {
    parts: GORES.map(({ id }, k) => ({
      id,
      color,
      density: MATERIAL_DENSITIES.polyester,
      shape: {
        type: "dome" as const,
        radii: {
          x: difference<never>(hood.radius, scaled<never>(scaled<never>(2, k), cloth)),
          y: difference<D>(scaled<D>(0.5, across), scaled<never>(scaled<never>(2, k), cloth)),
          z: difference<never>(hood.radius, scaled<never>(scaled<never>(2, k), cloth)),
        },
        wall: cloth,
        latitude: { from: -90, to: 90 },
        // From level at its foot, up and over.
        arc: { from: difference<never>(scaled<never>(k, gore), 90), to: difference<never>(scaled<never>(sum<never>(k, 1), gore), 90) },
      },
    })),
    connections: GORES.map(({ id }) => ({ parent: line, child: { part: id } })),
    joints: [
      { id: "hood", kind: "hinge", at: line, carries: ["hoodLip"], rides: null, travel: scaled<never>(2, gore) },
      {
        id: "hoodFold",
        kind: "hinge",
        at: line,
        carries: ["hoodMiddle"],
        rides: null,
        travel: gore,
      },
    ],
    couplings: [geared<D>("hoodFold", "hood", 0.5)],
  };
}
