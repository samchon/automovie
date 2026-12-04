/*
 * Include the actual query coordinate while retaining the original diagnostic
 * text.
 */
export function fault(station: number, error: unknown): string {
  return `View source at station ${station} mm: ${error instanceof Error ? error.message : String(error)}`;
}
