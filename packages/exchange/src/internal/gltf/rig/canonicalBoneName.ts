/**
 * Splits a joint name into lowercase words joined by periods, with a lone `l` or
 * `r` read as a side: `UpperArm_L`, `upper_arm.L` and `Upper Arm Left` agree,
 * following standard VRM humanoid bone naming conventions.
 */
export function canonicalBoneName(name: string): string {
  return name
    .replace(/[\uFF01-\uFF5D]/gu, (c: string): string =>
      String.fromCharCode(c.charCodeAt(0) - 0xfee0),
    )
    .replace(/([a-z])([A-Z])/gu, "$1.$2")
    .toLowerCase()
    .replace(/\s/gu, " ")
    .replace(/(\d+)/gu, ".$1.")
    .replace(/^\.+|\.+$/gu, "")
    .split(/[-._: (){}[\]<>]+/u)
    .map((word: string): string =>
      word === "l" || word === "左"
        ? "left"
        : word === "r" || word === "右"
          ? "right"
          : word,
    )
    .join(".");
}
