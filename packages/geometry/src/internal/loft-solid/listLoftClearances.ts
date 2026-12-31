import type { ILoftArrangement } from "./ILoftArrangement";
import type { ILoftClearance } from "./ILoftClearance";
import type { ILoftSketchBounds } from "./ILoftSketchBounds";
import type { ILoftSolidSketch } from "./ILoftSolidSketch";
import { enterLoftFrame } from "./enterLoftFrame";
import { loftBoxDistance } from "./loftBoxDistance";

/**
 * Share of the coordinates that covers the rounding of a bound and of the reading it is
 * compared with. Each takes some hundreds of operations on these coordinates, and this
 * share, two to the power of -40, is eight thousand units in the last place.
 */
const ROUNDING: number = 9.094947017729282e-13;

/**
 * Tell where each part of one name stands alone, for all of its places that add to the body.
 *
 * `readLoftComposition` hands the reading of a part on unchanged wherever every other
 * operand on its way up is farther than the part by the width of their join and by the
 * gap that facing skins fill. This states how far every other part has to be for that:
 *
 * - A union can bring its children nearer by its round. `lowerRounds` bounds that, and
 *   children that are each half a gap away fill none.
 * - A difference beyond its own round and gap from its first child does not read what it takes
 *   away, so only the first child counts.
 *
 * A place that is taken away draws the inside of a cut and is never listed.
 */
export function listLoftClearances(
  tree: ILoftArrangement,
  name: string,
  boundsOf: (sketch: ILoftSolidSketch) => ILoftSketchBounds,
): ILoftClearance[] {
  const find = (node: ILoftArrangement): { part: ILoftArrangement.IPart; rivals: readonly IRival[] }[] => {
    if (node.type === "part") return node.name === name ? [{ part: node, rivals: [] }] : [];
    const adding: readonly ILoftArrangement[] = node.type === "union" ? node.children : node.children.slice(0, 1);
    // The other children of a union can meet the part joined to each other. Every cut meets it alone.
    const lowered: number = node.type === "union" ? node.radius * lowerRounds(node.children.length - 1) : 0;
    const beyond: number = Math.max(node.radius, node.room) + lowered;
    return adding.flatMap((child) => find(child).map(({ part, rivals }) => ({
      part,
      rivals: [...rivals, ...node.children.flatMap((other) => other === child ? [] : listRivals(other, beyond, 0))],
    })));
  };
  return find(tree).map(({ part, rivals }) => ({
    part,
    allow: (x, y, z, reach) => {
      let most: number = Infinity;
      for (const { part: { sketch, frame }, beyond, least } of rivals) {
        const [px, py, pz] = enterLoftFrame(frame, x, y, z);
        const { spans, rises, whole, rise, extent } = boundsOf(sketch);
        const [ox, oy, oz] = frame?.origin ?? [0, 0, 0];
        const margin: number = reach + ROUNDING *
          (Math.abs(x) + Math.abs(y) + Math.abs(z) + Math.abs(ox) + Math.abs(oy) + Math.abs(oz) + reach + extent);
        let apart: number = Math.sqrt(loftBoxDistance(whole, 0, px, py, pz)) - rise - margin;
        // The rings are only visited where the box of the whole part would decide.
        if (apart < least || apart - beyond < most) {
          apart = Infinity;
          for (let i: number = 0; i < rises.length; ++i)
            apart = Math.min(apart, Math.sqrt(loftBoxDistance(spans, i, px, py, pz)) - rises[i]! - margin);
        }
        if (apart < least) return -1;
        most = Math.min(most, apart - beyond);
        if (most < 0) return -1;
      }
      return most;
    },
  }));
}

/** A part that another one has to stay clear of. */
interface IRival {
  readonly part: ILoftArrangement.IPart;
  /** How much farther than the other part it has to be. */
  readonly beyond: number;
  /** How far it has to be in any case. */
  readonly least: number;
}

/** List how far the parts of a subtree have to be for its reading to stay beyond both limits. */
function listRivals(node: ILoftArrangement, beyond: number, least: number): IRival[] {
  if (node.type === "part") return [{ part: node, beyond, least }];
  if (node.type === "difference")
    return listRivals(node.children[0]!, beyond, Math.max(least, node.radius, node.room));
  const lowered: number = node.radius * lowerRounds(node.children.length);
  return node.children.flatMap((child) =>
    listRivals(child, beyond + lowered, Math.max(least + lowered, node.room / 2)));
}

/**
 * Greatest share of its width by which a union reads nearer than the nearest of its children.
 *
 * One round takes (1 - g / w)^3 w / 6 at a gap g between the two. The result rises with both
 * distances, so it is least where all children are equally near. A result that is already
 * lower by a share x of the width stands that far from the next child.
 */
function lowerRounds(children: number): number {
  let share: number = 0;
  for (let i: number = 1; i < children; ++i) {
    const left: number = 1 - share;
    share += left * left * left / 6;
  }
  return share;
}
