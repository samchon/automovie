import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { VOLLEYBALL_NET_ANTENNA_ABOVE } from "./VOLLEYBALL_NET_ANTENNA_ABOVE";
import { VOLLEYBALL_NET_ESTIMATES } from "./VOLLEYBALL_NET_ESTIMATES";
import { VOLLEYBALL_NET_SIDE } from "./VOLLEYBALL_NET_SIDE";
import type { VolleyballNetBuilder } from "./VolleyballNetBuilder";
import type { VolleyballNetDrawn } from "./VolleyballNetDrawn";
import { postsGoalBuild } from "./postsGoalBuild";

/**
 * Build a volleyball net: the posts outside the side lines, the net hung from
 * its top at the drawn height with its top band, and an antenna over each side
 * line; `top` is the net's top, a ledge along `X`, and the posts are bars.
 *
 * @param builder The builder to fill.
 * @param d The drawn dimensions.
 */
export function buildVolleyballCourtNet(builder: VolleyballNetBuilder, d: VolleyballNetDrawn): void {
  const top: number = d.height!;
  const depth: number = d.board!;
  const x: number = VOLLEYBALL_NET_SIDE + d.offset!;
  for (const [id, sign] of [
    ["post-left", 1],
    ["post-right", -1],
  ] as const)
    builder.rod(
      id,
      VOLLEYBALL_NET_ESTIMATES.post / 2,
      AutoMovieEngineVector3.create(sign * x, 0, 0),
      AutoMovieEngineVector3.create(sign * x, d.post!, 0),
      {
        color: "#d0d4d8",
      },
    );
  builder.box(
    "net",
    AutoMovieEngineVector3.create(
      d.width!,
      depth,
      VOLLEYBALL_NET_ESTIMATES.mesh,
    ),
    AutoMovieEngineVector3.create(0, top - depth / 2, 0),
    {
      color: "#1d1d1d",
      density: 0.05,
    },
  );
  for (const [id, sign] of [
    ["antenna-left", 1],
    ["antenna-right", -1],
  ] as const)
    builder.rod(
      id,
      VOLLEYBALL_NET_ESTIMATES.antenna,
      AutoMovieEngineVector3.create(sign * VOLLEYBALL_NET_SIDE, top - depth, 0),
      AutoMovieEngineVector3.create(
        sign * VOLLEYBALL_NET_SIDE,
        top + VOLLEYBALL_NET_ANTENNA_ABOVE,
        0,
      ),
      { color: "#e53935" },
    );
  builder.affordance({
    id: "top",
    kind: "ledge",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, top, 0),
      AutoMovieEngineVector3.create(0, 1, 0),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    length: d.width!,
  });
  postsGoalBuild(builder, x, d.post!);
}
