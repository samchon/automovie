import { AutoMovieEngineLoftPoint } from "@automovie/engine";
import type { IAutoMovieHumanConicLoft, IAutoMovieHumanF1, IAutoMovieViewAxis, IAutoMovieViewLoft } from "@automovie/interface";
import { humanConicLoftAxis } from "../../conic/conic-loft/humanConicLoftAxis";
import { humanConicLoftCreate } from "../../conic/conic-loft/humanConicLoftCreate";
import { humanConicLoftReader } from "../../conic/conic-loft/humanConicLoftReader";
import { humanConicSectionResolve } from "../../conic/conic-section/humanConicSectionResolve";

/**
 * A child's root section: its own family's skin, carried back along its
 * fields' end tangents where the plane lies before its first knot, cut by the
 * plane its parent declares for its end, the parent's path frame at its
 * last knot. A branch node's parent end is the composition of its children's
 * root sections in one declared plane, each published through the frame map
 * from the child's own frame to the parent's
 * (`packages/human/docs/techniques/joint-logic.md`, Metacarpophalangeal row
 * and finger webs, steps 1 and 2), so the section is a function of the two
 * families' paths and fields and follows a pose that moves either. Nothing
 * reads a mesh.
 *
 * Each point is the root of the child's station line at one phase against the
 * plane, bracketed about the station where the child's path pierces it. A
 * child whose path does not pierce the plane within its own length either
 * side of its first centre, or runs along it, publishes none.
 *
 * @param parent The parent family, ending open at its last knot.
 * @param child The child family, whose path leaves the parent's end.
 * @param phases Points round the loop.
 */
export function humanF1RootSection(
  parent: IAutoMovieHumanConicLoft.IFamily,
  child: IAutoMovieHumanConicLoft.IFamily,
  phases: number = 64,
): IAutoMovieHumanF1.IRootSection {
  const end = humanConicLoftAxis(parent).at(parent.knots.at(-1)!);
  const origin: [number, number, number] = [
    end.origin[0],
    end.origin[1],
    end.origin[2],
  ];
  const u: [number, number, number] = [end.u[0], end.u[1], end.u[2]];
  const v: [number, number, number] = [end.v[0], end.v[1], end.v[2]];
  // The path's direction: `u` and `v` chart the plane square to it, counter-clockwise seen against it.
  const normal: [number, number, number] = [
    v[1] * u[2] - v[2] * u[1],
    v[2] * u[0] - v[0] * u[2],
    v[0] * u[1] - v[1] * u[0],
  ];
  function off(p: readonly number[]): number {
    return (
      (p[0]! - origin[0]) * normal[0] +
      (p[1]! - origin[1]) * normal[1] +
      (p[2]! - origin[2]) * normal[2]
    );
  }
  function charted(p: readonly number[]): [number, number] {
    return [
      (p[0]! - origin[0]) * u[0] +
        (p[1]! - origin[1]) * u[1] +
        (p[2]! - origin[2]) * u[2],
      (p[0]! - origin[0]) * v[0] +
        (p[1]! - origin[1]) * v[1] +
        (p[2]! - origin[2]) * v[2],
    ];
  }
  // The root of a function that changes sign once over a bracket, by bisection to a micrometre of station.
  function root(f: (s: number) => number, low: number, high: number): number {
    let [a, b]: [number, number] = [low, high];
    const rising: boolean = f(a) < 0;
    for (let k: number = 0; k < 60 && b - a > 1e-6; ++k) {
      const m: number = (a + b) / 2;
      if (f(m) < 0 === rising) a = m;
      else b = m;
    }
    return (a + b) / 2;
  }

  const path: IAutoMovieViewAxis.IAxis = humanConicLoftAxis(child);
  const first: number = child.knots[0]!;
  const last: number = child.knots.at(-1)!;
  const back: number = -last;
  if (off(path.at(back).origin) * off(path.at(last).origin) >= 0)
    throw new Error(
      "rootSection: the path of " +
        child.name +
        " does not pierce the end plane of " +
        parent.name,
    );
  const pierced: number = root(
    (s: number): number => off(path.at(s).origin),
    back,
    last,
  );
  // The section's farthest reach at its first knot bounds how far along the station a station line can meet an oblique plane.
  const read: (s: number) => number[] = humanConicLoftReader(child);
  const reach: number = Math.max(
    ...humanConicSectionResolve(
      read(first),
      child.layout,
    ).input.points.map((p: readonly number[]): number =>
      Math.hypot(p[0]!, p[1]!),
    ),
  );
  const [from, to]: [number, number] = [
    pierced - 2 * reach,
    pierced + 2 * reach,
  ];
  const stations: number[] = [
    ...new Set([
      ...Array.from(
        { length: 17 },
        (_: unknown, i: number): number => from + ((to - from) * i) / 16,
      ),
      ...child.knots.filter((s: number): boolean => s > to),
    ]),
  ].sort((a: number, b: number): number => a - b);
  const loft: IAutoMovieViewLoft.IResult = humanConicLoftCreate(
    { ...child, tips: undefined, reliefs: undefined },
    stations,
  );
  if (loft.chain === null)
    throw new Error(
      "rootSection: " + child.name + " does not loft at its root",
    );
  const chain: NonNullable<IAutoMovieViewLoft.IResult["chain"]> = loft.chain;
  const loop: [number, number][] = Array.from(
    { length: phases },
    (_: unknown, k: number): [number, number] => {
      const phase: number = (2 * Math.PI * k) / phases;
      function line(s: number): number {
        return off(AutoMovieEngineLoftPoint.point(chain, s, phase));
      }
      if (line(from) * line(to) >= 0)
        throw new Error(
          "rootSection: the station line of " +
            child.name +
            " at phase " +
            phase.toFixed(3) +
            " does not cross the end plane of " +
            parent.name,
        );
      return charted(
        AutoMovieEngineLoftPoint.point(chain, root(line, from, to), phase),
      );
    },
  );
  return {
    plane: { origin, u, v, normal },
    centre: charted(path.at(pierced).origin),
    loop,
  };
}
