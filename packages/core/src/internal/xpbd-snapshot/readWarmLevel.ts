import type { AutoMovieCoreXpbdSupportRows } from "../../physics/contact/AutoMovieCoreXpbdSupportRows";

/** Read each snapshot key into the matching solver place once. */
export function readWarmLevel(
  keys: readonly string[],
): AutoMovieCoreXpbdSupportRows.WarmPlace[] {
  const active: AutoMovieCoreXpbdSupportRows.WarmPlace[] = [];
  for (const key of keys) {
    const patch = /^([npt])(\d+)\.(\d+):(-?\d+(?:-\d+)?)$/.exec(key);
    if (patch !== null) {
      const [kind, owner, group, row] = patch.slice(1);
      if (kind === "n")
        active.push([0, Number(owner), Number(group), Number(row)]);
      else if (kind === "p") {
        const place = ["-1-1", "-11", "1-1", "11"].indexOf(row!);
        if (place >= 0) active.push([1, Number(owner), Number(group), place]);
      } else if (row === "-1" || row === "1")
        active.push([2, Number(owner), Number(group), row === "-1" ? 0 : 1]);
      continue;
    }
    const cap = /^c(\d+):(\d+)([-+])$/.exec(key);
    if (cap !== null)
      active.push([3, Number(cap[1]), Number(cap[2]), cap[3] === "-" ? 0 : 1]);
    const bound = /^b(\d+)$/.exec(key);
    if (bound !== null) active.push([4, Number(bound[1]), 0, 0]);
  }
  return active;
}
