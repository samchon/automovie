export function partName(index: number): string {
  return index === 0 ? "base" : `parts[${index - 1}]`;
}
