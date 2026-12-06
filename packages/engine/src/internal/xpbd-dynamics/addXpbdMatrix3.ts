export function addXpbdMatrix3(a: number[], b: number[]): number[] {
  return a.map((value: number, index: number): number => value + b[index]!);
}
