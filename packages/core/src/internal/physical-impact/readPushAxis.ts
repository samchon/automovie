export function readPushAxis(value: number | undefined): number | null {
  return value === undefined || value === 0 ? null : value;
}
