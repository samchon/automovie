import type { IMotionScope } from "./IMotionScope";

/** Follow the declared fields. Iteration ordinals belong to the occurrence. */
export function motionInputPath(scope: IMotionScope, slot: number): string {
  const path: string[] = [`.commands[${slot}]`];
  for (
    let node: IMotionScope | undefined = scope;
    node !== undefined;
    node = node.parent
  ) {
    if (node.slot === undefined) continue;
    path.push(".definition");
    if (node.iteration !== undefined) path.push(".body");
    if (node.branch !== undefined) path.push(`.cases[${node.branch}].call`);
    path.push(`.commands[${node.slot}]`);
  }
  return `roots[${scope.root}]${path.reverse().join("")}`;
}
