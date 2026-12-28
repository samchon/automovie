/** Refer to the world without sharing an editable object across trials. */
export function world() {
  return { type: "world" as const };
}
