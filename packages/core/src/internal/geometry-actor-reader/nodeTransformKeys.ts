/** The translation, rotation and scale channel keys of one scene node. */
export function nodeTransformKeys(node: string): readonly string[] {
  return [
    `node:${node}:translation`,
    `node:${node}:rotation`,
    `node:${node}:scale`,
  ];
}
