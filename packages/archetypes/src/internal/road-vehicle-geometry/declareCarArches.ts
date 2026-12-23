import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelOutlinePoint,
} from "@automovie/interface";

import { difference } from "../authored-measures/difference";
import { sum } from "../authored-measures/sum";
import { CAR_LOOKS } from "./CAR_LOOKS";
import { CAR_SHEETS } from "./CAR_SHEETS";
import type { CarDimension } from "./CarDimension";
import type { ICarGroup } from "./ICarGroup";
import type { ICarLayout } from "./ICarLayout";
import { declareCarPanel } from "./declareCarPanel";
import { outlineCarArch } from "./outlineCarArch";
import { thickenCarFlank } from "./thickenCarFlank";

type Bind<T> = IAutoMovieModelDeclaration.IBind<T, CarDimension>;

/**
 * The four wheelhouses: a lining bent over each wheel, from the side panel in to
 * its inner wall. A load bed and a cargo bay have theirs boxed on the outside.
 *
 * @todo A wheel that steers and bounces must keep off its wheelhouse at every
 * pair of travels. The compiler reads a clearance at one state and has no
 * admission over the ranges of several joints; that admission takes the place
 * of the ends of travel the cases read.
 */
export function declareCarArches(l: ICarLayout): ICarGroup {
  const { liner } = CAR_SHEETS;
  const boxed: boolean = l.kind === "van" || l.kind === "pickup";
  const lined = sum(l.arch.radius, liner);
  const { crown } = l.arch;
  const sheets = (["front", "rear"] as const).flatMap((end) => {
    const inner = outlineCarArch(l, end);
    const fore = sum(l.arch[end], lined);
    const aft = difference(l.arch[end], lined);
    // A bed's wheelhouse also closes the cab's back beside it.
    const nose: Bind<number> =
      l.kind === "pickup" ? { operator: "max", left: fore, right: l.z.doorEnd } : fore;
    const outside: readonly Bind<IAutoMovieModelOutlinePoint>[] =
      boxed && end === "rear"
        ? [
            { x: aft, y: l.floor },
            { x: aft, y: crown },
            { x: nose, y: crown },
            { x: nose, y: l.floor },
          ]
        : outlineCarArch(l, end, liner);
    const inside = l.arch.inside[end];
    const skin = end === "front" ? CAR_SHEETS.skin : thickenCarFlank(l);
    return (
      [
        ["left", 1],
        ["right", -1],
      ] as const
    ).flatMap(([side, sign]) => [
      declareCarPanel({
        id: `wheelhouse-${end}-${side}`,
        sign,
        inside,
        thickness: difference(difference(l.half, inside), skin),
        outer: [
          ...outside,
          { x: sum(l.arch[end], l.arch.radius), y: l.floor },
          {
            center: { x: l.arch[end], y: l.arch.height },
            radii: { x: l.arch.radius, y: l.arch.radius },
            from: 0,
            to: 180,
            segments: CAR_SHEETS.segments,
          },
          { x: difference(l.arch[end], l.arch.radius), y: l.floor },
        ],
        ...CAR_LOOKS.dark,
      }),
      declareCarPanel({
        id: `wheelhouse-wall-${end}-${side}`,
        sign,
        inside,
        thickness: liner,
        outer: inner,
        ...CAR_LOOKS.dark,
      }),
    ]);
  });
  return {
    parts: sheets.map(({ part }) => part),
    connections: sheets.map(({ connection }) => connection),
  };
}
