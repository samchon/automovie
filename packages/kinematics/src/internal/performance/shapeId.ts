/** Format an injective physical shape identifier from entity, part and local shape names. */
export function shapeId(entity: string, part: string, shape: string): string {
  return `${entity.length}:${entity}:${part.length}:${part}:${shape}`;
}
