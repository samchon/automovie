export function start(chest: number, underbust: number): number {
  return Math.max(0, chest - underbust) / Math.PI;
}
