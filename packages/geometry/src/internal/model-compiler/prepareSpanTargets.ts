import type { IAutoMoviePhysicalShape, IAutoMovieTransform } from "@automovie/interface";

import { prepareCompose } from "../rigid-transforms/rigidTransform/prepareCompose";

interface IPart {
  readonly occurrence: readonly string[];
  readonly link: string;
  readonly solids: readonly IAutoMoviePhysicalShape[];
}

/** Index only a requested sibling. Move only the selected solids into the enclosing assembly, once per path. */
export function prepareSpanTargets(
  parts: readonly IPart[], depth: number, frame: (link: string) => IAutoMovieTransform,
): (path: string) => readonly IAutoMoviePhysicalShape[] {
  const byPath = new Map<string, IPart[]>();
  for (const part of parts) {
    if (!part.solids.length) continue;
    const name: string = part.occurrence.slice(depth).join("/");
    const list = byPath.get(name);
    if (list) list.push(part);
    else byPath.set(name, [part]);
  }
  const positioned = new Map<string, readonly IAutoMoviePhysicalShape[]>();
  const placements = new Map<string, ReturnType<typeof prepareCompose>>();
  return (path) => {
    const retained = positioned.get(path);
    if (retained) return retained;
    const rows = byPath.get(path);
    if (!rows) throw new RangeError("The stopping surface needs a placed solid at that path.");
    const solids: IAutoMoviePhysicalShape[] = [];
    for (const row of rows) {
      let move = placements.get(row.link);
      if (!move) {
        const { translation, rotation } = frame(row.link);
        move = prepareCompose({ position: translation, rotation });
        placements.set(row.link, move);
      }
      for (const solid of row.solids) solids.push({ ...solid, transform: move(solid.transform) });
    }
    positioned.set(path, solids);
    return solids;
  };
}
