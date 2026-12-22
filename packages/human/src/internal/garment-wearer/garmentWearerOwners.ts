/** A wrist can cross a waist tape. Retain the trunk and continuous seat and leg charts. */
export function garmentWearerOwners(owners: readonly string[]): boolean[] {
  return owners.map((name) =>
    /^(?:trunk(?:\.crotch)?|(?:band\.)?(?:leg|breast)|root\.arm)(?:\.mirror)?$/u.test(name) ||
    /^(?:leg|gluteal|breast)\.(?:left|right)$/u.test(name) ||
    /^blend\.(?:leg|gluteal|breast)\.(?:left|right)\.(?:trunk|leg\.(?:left|right))$/u.test(name));
}
