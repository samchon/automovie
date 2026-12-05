import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";

import type { StringedConstructionBuilder } from "./StringedConstructionBuilder";

/**
 * Lay the strings from the nut to the bridge, each a `bar` named `string<n>`,
 * `string1` on the `-Z` edge.
 * Parameter builder: The builder to fill.
 * Parameter count: How many strings.
 * Parameter nut: The nut's middle, where the strings leave it, metres.
 * Parameter bridge: The bridge's middle, where the strings meet it, metres.
 * Parameter atNut: The outer strings' span at the nut, metres.
 * Parameter atBridge: Their span at the bridge, metres.
 */
export function stringsStringedConstruction(
  builder: StringedConstructionBuilder,
  count: number,
  nut: IAutoMovieVector3,
  bridge: IAutoMovieVector3,
  atNut: number,
  atBridge: number,
): void {
  for (let k: number = 1; k <= count; k++) {
    const share: number = (k - 1) / (count - 1) - 0.5;
    const from: IAutoMovieVector3 = AutoMovieEngineVector3.create(
      nut.x,
      nut.y,
      nut.z + share * atNut,
    );
    const to: IAutoMovieVector3 = AutoMovieEngineVector3.create(
      bridge.x,
      bridge.y,
      bridge.z + share * atBridge,
    );
    const along: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(from, to);
    builder.affordance({
      id: `string${k}`,
      kind: "bar",
      symmetry: "round",
      frame: AutoMovieArchetypeFrame.facing(
        AutoMovieEngineVector3.scale(AutoMovieEngineVector3.add(from, to), 0.5),
        AutoMovieEngineVector3.create(0, 1, 0),
        along,
      ),
      extent: null,
      length: AutoMovieEngineVector3.length(along),
    });
  }
}
