import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IBvhChannel } from "./IBvhChannel";
import type { IBvhInput } from "./IBvhInput";
import type { IBvhJoint } from "./IBvhJoint";

/**
 * Read one rooted skeleton in the depth-first order used by each motion row.
 *
 * Channels may come in any order and repeat. An `End Site` closes only itself,
 * so joints and further sites may follow it.
 *
 * Ported from `BVHParseJoints`, `BVHParseJointOffset` and
 * `BVHParseJointChannels` in orangeduck's BVHView, `bvhview.c` at cd7ba3330d.
 * MIT License, Copyright (c) 2021 Daniel Holden.
 */
export function readBvhJoints(
  input: IBvhInput,
  point: (value: IAutoMovieVector3) => IAutoMovieVector3,
): IBvhJoint[] {
  const joints: IBvhJoint[] = [];
  const stack: string[] = [];
  function offset(): IAutoMovieVector3 {
    input.expect("{");
    input.expect("OFFSET");
    return { x: input.number(), y: input.number(), z: input.number() };
  }
  function joint(): void {
    const name: string = input.next();
    if (name === "{" || name === "}")
      throw new Error("BVH joint needs a name.");
    const declared: IAutoMovieVector3 = offset();
    input.expect("CHANNELS");
    const count: number = input.number();
    if (!(Number.isInteger(count) && count >= 0 && count <= 6))
      throw new Error(`Invalid BVH channel count for ${name}.`);
    const channels: IBvhChannel[] = [];
    for (let i: number = 0; i < count; ++i) {
      const channel: string = input.next();
      const match: RegExpExecArray | null = /^([xyz])(position|rotation)$/u.exec(
        channel.toLowerCase(),
      );
      if (match === null)
        throw new Error(`Unsupported BVH channel ${channel} on ${name}.`);
      channels.push({
        kind: match[2] as IBvhChannel["kind"],
        axis: match[1] as IBvhChannel["axis"],
      });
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
          translation: point(declared),
          rotation: { x: 0, y: 0, z: 0, w: 1 },
          scale: { x: 1, y: 1, z: 1 },
        },
      },
      offset: declared,
      channels,
    });
    stack.push(id);
  }
  input.expect("HIERARCHY");
  input.expect("ROOT");
  joint();
  while (stack.length > 0) {
    const word: string = input.next();
    if (word === "}") stack.pop();
    else if (word.toLowerCase() === "joint") joint();
    else if (word.toLowerCase() === "end") {
      input.expect("Site");
      point(offset());
      input.expect("}");
    } else throw new Error(`Unexpected BVH hierarchy token ${word}.`);
  }
  return joints;
}
