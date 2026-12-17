import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IBvhInput } from "./IBvhInput";
import type { IBvhJoint } from "./IBvhJoint";

/** Read one rooted skeleton in the depth-first order used by each motion row. */
export function readBvhJoints(
  input: IBvhInput,
  point: (value: IAutoMovieVector3) => IAutoMovieVector3,
): IBvhJoint[] {
  const joints: IBvhJoint[] = [];
  const stack: string[] = [];
  function offset(): IAutoMovieVector3 {
    input.expect("{");
    input.expect("OFFSET");
    return point({ x: input.number(), y: input.number(), z: input.number() });
  }
  function joint(): void {
    const name: string = input.next();
    if (name === "{" || name === "}")
      throw new Error("BVH joint needs a name.");
    const translation: IAutoMovieVector3 = offset();
    input.expect("CHANNELS");
    const count: number = input.number();
    if (!(Number.isInteger(count) && count >= 0 && count <= 6))
      throw new Error(`Invalid BVH channel count for ${name}.`);
    const position: IBvhJoint["position"] = [];
    const rotation: IBvhJoint["rotation"] = [];
    for (let i: number = 0; i < count; ++i) {
      const channel: string = input.next();
      const axis: string = channel.charAt(0).toLowerCase();
      if (!/^[XYZ](?:position|rotation)$/u.test(channel) ||
          (axis !== "x" && axis !== "y" && axis !== "z"))
        throw new Error(`Unsupported BVH channel ${channel} on ${name}.`);
      const axes: IBvhJoint["position"] = channel.endsWith("position")
        ? position
        : rotation;
      if (axes === position && rotation.length > 0)
        throw new Error(`BVH position follows rotation on ${name}.`);
      if (axes.includes(axis))
        throw new Error(`Duplicate BVH channel ${channel} on ${name}.`);
      axes.push(axis);
    }
    const index: number = joints.length;
    const id: string = `node_${index}`;
    joints.push({
      node: {
        id,
        index,
        name,
        parent: stack[stack.length - 1] ?? null,
        transform: {
          translation,
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        },
      },
      position,
      rotation,
    });
    stack.push(id);
  }
  input.expect("HIERARCHY");
  input.expect("ROOT");
  joint();
  while (stack.length > 0) {
    const word: string = input.next();
    if (word === "}") stack.pop();
    else if (word === "JOINT") joint();
    else if (word === "End") {
      input.expect("Site");
      offset();
      input.expect("}");
      input.expect("}");
      stack.pop();
    } else throw new Error(`Unexpected BVH hierarchy token ${word}.`);
  }
  return joints;
}
