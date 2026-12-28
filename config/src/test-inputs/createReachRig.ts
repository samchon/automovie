import { identityRotation } from "./identityRotation.ts";
import { origin } from "./origin.ts";

/**
 * An arm of hinges at equal distances along Z, each with one coordinate `turn`, and the point `tip`
 * at its end. The hinges are named `h0`, `h1` and so on, from the root on.
 *
 * @param axes The axis about which each hinge turns.
 * @param length Metres from one hinge to the next, and from the last one to the tip.
 * @param rest Degrees at which each hinge rests.
 */
export function createReachRig(
  id: string,
  axes: readonly ("x" | "y")[],
  length: number,
  rest: number,
) {
  const links = [{ id: "root", mass: null, solids: [] }];
  const joints = [];
  let parent = "root";
  const along = () => ({ position: { x: 0, y: 0, z: length }, rotation: identityRotation() });
  for (const [index, axis] of axes.entries()) {
    const hinge = "h" + index;
    const child = hinge + "Link";
    links.push({ id: child, mass: null, solids: [] });
    joints.push({
      id: hinge, parent, child,
      frame: index === 0 ? origin() : along(),
      motion: {
        type: "axes" as const,
        axes: [{
          id: "turn", motion: "turn" as const,
          direction: { x: axis === "x" ? 1 : 0, y: axis === "y" ? 1 : 0, z: 0 },
          range: { least: -170, most: 170 }, rest,
        }],
      },
    });
    parent = child;
  }
  return {
    type: "rig" as const, id,
    materials: [{ id: "steel", friction: 0.5, restitution: 0, compliance: 0, damping: 0 }],
    links, joints,
    sites: [{
      id: "tip", material: "steel", surface: { type: "point" as const },
      on: { type: "link" as const, id: `h${axes.length - 1}Link`, frame: along() },
    }],
  };
}
