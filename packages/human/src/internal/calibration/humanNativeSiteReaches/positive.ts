export function positive(what: string, x: number): void {
  if (x <= 0) throw new Error("site reaches: " + what + " must be positive");
}
