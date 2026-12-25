/** Whether a contact ends at another position than it begins. One that lasts no time is none. */
export function spansTime({ from, to }: { readonly from: string; readonly to: string | null }): boolean {
  return from !== to;
}
