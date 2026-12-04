import { AutoMovieEngineVector3 } from "@automovie/engine";
import { AutoMovieArchetypeFrame } from "../../../core/AutoMovieArchetypeFrame";

import type { Builder } from "./Builder";
import type { Drawn } from "./Drawn";
import { WHITE } from "./WHITE";
import { DARK } from "./DARK";
import { sideHinge } from "./sideHinge";
import { rectangle } from "./rectangle";

/**
 * A countertop microwave: walls round the maker's cavity, the cavity on the
 * `-X` side behind a door hinged on that edge, and the control panel on the
 * `+X` side.
 *
 * The side wall is as thick as the top and the bottom, half the height the
 * cavity leaves; the door and the back share equally what the depth leaves in
 * front of and behind the cavity. The door's hinge states no travel, since
 * the maker gives no opening angle: it stays shut until one is read.
 * Parameter builder: The builder to fill.
 * Parameter d: The drawn dimensions.
 */
export function microwave(builder: Builder, d: Drawn): void {
  const height: number = d.height!;
  const width: number = d.width!;
  const depth: number = d.depth!;
  const ch: number = d.cavityHeight!;
  const cw: number = d.cavityWidth!;
  const cd: number = d.cavityDepth!;
  const wall: number = (height - ch) / 2;
  const door: number = (depth - cd) / 2;
  const back: number = door;
  const left: number = -width / 2;
  const centre: number = left + wall + cw / 2;
  const shell: number = depth - door;
  for (const [id, y] of [
    ["bottom", wall / 2],
    ["roof", height - wall / 2],
  ] as const)
    builder.box(
      id,
      AutoMovieEngineVector3.create(wall + cw, wall, shell),
      AutoMovieEngineVector3.create(left + (wall + cw) / 2, y, shell / 2),
      { color: WHITE },
    );
  builder.box(
    "side",
    AutoMovieEngineVector3.create(wall, ch, shell),
    AutoMovieEngineVector3.create(left + wall / 2, height / 2, shell / 2),
    { color: WHITE },
  );
  builder.box(
    "back",
    AutoMovieEngineVector3.create(cw, ch, back),
    AutoMovieEngineVector3.create(centre, height / 2, back / 2),
    {
      color: WHITE,
    },
  );
  const panel: number = width - wall - cw;
  builder.box(
    "panel",
    AutoMovieEngineVector3.create(panel, height, depth),
    AutoMovieEngineVector3.create(
      width / 2 - panel / 2,
      height / 2,
      depth / 2,
    ),
    { color: DARK },
  );
  builder.box(
    "door-leaf",
    AutoMovieEngineVector3.create(wall + cw, height, door),
    AutoMovieEngineVector3.create(
      left + (wall + cw) / 2,
      height / 2,
      shell + door / 2,
    ),
    { color: DARK },
  );
  builder.affordance({
    id: "door",
    kind: "hinge",
    frame: sideHinge(
      AutoMovieEngineVector3.create(left, height / 2, depth),
      -1,
    ),
    extent: null,
    parts: ["door-leaf"],
  });
  builder.affordance({
    id: "floor",
    kind: "stack-top",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(centre, wall, back + cd / 2),
    ),
    extent: rectangle(cw, cd),
  });
  builder.affordance({
    id: "top",
    kind: "stack-top",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieEngineVector3.create(0, height, depth / 2),
    ),
    extent: rectangle(width, depth),
  });
}
