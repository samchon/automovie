/** A name's place in a subject list, appending a name not yet listed. */
export function admitSoftWearablePlace(names: string[], name: string): number {
  const at: number = names.indexOf(name);
  return at === -1 ? names.push(name) - 1 : at;
}
