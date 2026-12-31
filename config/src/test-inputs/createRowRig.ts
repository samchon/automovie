import { origin } from "./origin.ts";

/**
 * Hinges in a row, each on the link of the one before, with one coordinate `turn` that rests at 0.
 *
 * @param hinges Ids of the joints, from the root on.
 * @param limits Greatest rates of each. Absent, it has none.
 */
export function createRowRig(
  id: string,
  hinges: readonly string[],
  limits: { readonly speed?: number; readonly acceleration?: number } = {},
) {
  const links = [{ id: "root", mass: null, solids: [] }];
  const joints = [];
  let parent = "root";
  for (const hinge of hinges) {
    const child = hinge + "Link";
    links.push({ id: child, mass: null, solids: [] });
    joints.push({
      id: hinge, parent, child, frame: origin(),
      motion: {
        type: "axes" as const,
        axes: [{
          id: "turn", motion: "turn" as const, direction: { x: 1, y: 0, z: 0 },
          range: { least: -170, most: 170 }, rest: 0, ...limits,
        }],
      },
    });
    parent = child;
  }
  return { type: "rig" as const, id, links, joints };
}
