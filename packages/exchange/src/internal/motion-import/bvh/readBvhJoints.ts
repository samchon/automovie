import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IBvhChannel } from "./IBvhChannel";
import type { IBvhInput } from "./IBvhInput";
import type { IBvhJoint } from "./IBvhJoint";

/**
 * Read every figure up to `MOTION`, in the depth-first order of each motion row.
 *
 * A file may hold any number of figures, and a joint any number of channels in any
 * order, repeated ones included. An `End Site` closes only itself, so joints and
 * further sites may follow it.
 *
 * Ported from `BVHParseJoints`, `BVHParseJointOffset` and
 * `BVHParseJointChannels` in orangeduck's BVHView, `bvhview.c` at cd7ba3330d.
 * MIT License, Copyright (c) 2021 Daniel Holden.
 *
 * @reference The description of the format by the University of Wisconsin,
 *   https://research.cs.wisc.edu/graphics/Courses/cs-838-1999/Jeff/BVH.html, for
 *   several figures and free channel counts.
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
    // Each channel takes at least a letter and a space.
    if (!Number.isInteger(count) || count < 0 || count * 2 > input.remaining())
      throw new Error(`Invalid BVH channel count for ${name}.`);
    const channels: IBvhChannel[] = [];
    for (let i: number = 0; i < count; ++i) {
      const channel: string = input.next();
      const match: RegExpExecArray | null = /^([xyz])(position|rotation|scale)$/u.exec(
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
  for (;;) {
    const word: string = input.next();
    if (stack.length === 0) {
      if (word.toLowerCase() === "motion") return joints;
      if (word.toLowerCase() !== "root")
        throw new Error(`BVH expected ROOT or MOTION instead of ${word}.`);
      joint();
      continue;
    }
    if (word === "}") stack.pop();
    else if (word.toLowerCase() === "joint") joint();
    else if (word.toLowerCase() === "end") {
      input.expect("Site");
      point(offset());
      input.expect("}");
    } else throw new Error(`Unexpected BVH hierarchy token ${word}.`);
  }
}
