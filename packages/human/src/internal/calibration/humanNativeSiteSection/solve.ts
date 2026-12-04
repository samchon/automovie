import type { AutoMovieVector2Tuple, IAutoMovieHumanConicSection } from "@automovie/interface";
import { AutoMovieHumanConicSection } from "../../../generation/AutoMovieHumanConicSection";
import { AutoMovieHumanNativeGirthClosure } from "../../../generation/AutoMovieHumanNativeGirthClosure";
import { AutoMovieHumanNativeSiteReaches } from "../../../generation/AutoMovieHumanNativeSiteReaches";
import type { AutoMovieHumanNativeSiteSection } from "../../../generation/AutoMovieHumanNativeSiteSection";

type ISite = AutoMovieHumanNativeSiteSection.ISite;

type ISolved = AutoMovieHumanNativeSiteSection.ISolved;

export function solve(values: readonly number[], layout: IAutoMovieHumanConicSection.ILayout, site: ISite): ISolved {
  const odd: IAutoMovieHumanConicSection.IAnchor | undefined = layout.anchors.find(
    (anchor: IAutoMovieHumanConicSection.IAnchor): boolean => anchor.kind === "i" || anchor.kind === "f",
  );
  if (odd !== undefined) throw new Error("site section: a layout with an anchor of kind " + odd.kind + " has no site law yet");
  const median: boolean = layout.mirror || layout.anchors.some((anchor: IAutoMovieHumanConicSection.IAnchor): boolean => anchor.mid === true);
  if (median && site.centre[1] !== 0) throw new Error("site section: a section on its median line takes a centre on that line");

  // A reflected section has one side: its two side reaches must change alike, or the reflection would not be the person's other side.
  if (layout.mirror && site.to.lateral * site.from.medial !== site.to.medial * site.from.lateral)
    throw new Error("site section: a reflected section takes one ratio for both side reaches");

  // The extremes, each carried about the centre; an unchanged site keeps the given numbers.
  const names: readonly (keyof AutoMovieHumanNativeSiteReaches.IReaches)[] = [
    "front",
    "back",
    "lateral",
    "medial",
  ];
  const same: boolean = names.every(
    (name: keyof AutoMovieHumanNativeSiteReaches.IReaches): boolean => site.from[name] === site.to[name],
  );
  let moved: readonly number[] = values;
  if (!same) {
    const { at }: { at: number[] } = AutoMovieHumanConicSection.offsets(
      layout,
    );
    const out: number[] = [...values];
    layout.anchors.forEach(
      (anchor: IAutoMovieHumanConicSection.IAnchor, k: number): void => {
        if (anchor.kind !== "u" && anchor.kind !== "v") return;
        const point: AutoMovieVector2Tuple = anchor.mid === true
          ? [values[at[k]!]!, 0]
          : [values[at[k]!]!, values[at[k]! + 1]!];
        const carried: AutoMovieVector2Tuple = AutoMovieHumanNativeSiteReaches.extreme(
          point,
          anchor.kind,
          site.centre,
          site.from,
          site.to,
        );
        out[at[k]!] = carried[0];
        if (anchor.mid !== true) out[at[k]! + 1] = carried[1];
      },
    );
    moved = out;
  }
  if (site.girth === undefined) return { values: moved, fullness: 0 };
  const closed: AutoMovieHumanNativeGirthClosure.IClosed = AutoMovieHumanNativeGirthClosure.solve(
    moved,
    layout,
    site.girth,
  );
  return { values: closed.values, fullness: closed.fullness };
}
