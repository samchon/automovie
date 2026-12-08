import { AutoMovieEngineVector3 } from "@automovie/engine";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { buildTennisNet } from "../racquet-geometry/buildTennisNet";
import type { ITennisNet } from "./ITennisNet";
import { TENNIS_NET_CORD } from "./TENNIS_NET_CORD";
import { TENNIS_NET_POST_ABOVE } from "./TENNIS_NET_POST_ABOVE";
import { TENNIS_NET_STRAP } from "./TENNIS_NET_STRAP";
import { TENNIS_NET_THICKNESS } from "./TENNIS_NET_THICKNESS";
import type { TennisNetBuilder } from "./TennisNetBuilder";
import type { TennisNetDrawn } from "./TennisNetDrawn";
import { postsGoalBuild } from "./postsGoalBuild";

/**
 * Build a tennis net: square posts outside the doubles court, the cord sagging
 * from the posts' height to the centre's, and the net under it; `top` is the
 * net's lowest point at the centre strap, a ledge along `X`, and the posts are
 * bars.
 *
 * @param builder The builder to fill.
 * @param d The drawn dimensions.
 */
export function buildTennisCourtNet(builder: TennisNetBuilder, d: TennisNetDrawn): void {
  const x: number = d.width! / 2 + d.offset!;
  const bar: number = d.bar!;
  const tall: number = d.post! + TENNIS_NET_POST_ABOVE;
  const centre: number = d.height!;
  const post: number = d.post!;
  for (const [id, sign] of [
    ["post-left", 1],
    ["post-right", -1],
  ] as const) {
    builder.box(
      id,
      AutoMovieEngineVector3.create(bar, tall, bar),
      AutoMovieEngineVector3.create(sign * x, tall / 2, 0),
      {
        color: "#2e5d3a",
      },
    );
    builder.rod(
      `cord-${id === "post-left" ? "left" : "right"}`,
      TENNIS_NET_CORD / 2,
      AutoMovieEngineVector3.create(sign * x, post, 0),
      AutoMovieEngineVector3.create(0, centre, 0),
      { color: "#f7f7f7" },
    );
    // These original solid panels retain ball collision and mass behind the open lattice.
    builder.box(
      `net-${id === "post-left" ? "left" : "right"}`,
      AutoMovieEngineVector3.create(x, centre, TENNIS_NET_THICKNESS),
      AutoMovieEngineVector3.create((sign * x) / 2, centre / 2, 0),
      { color: "#1d1d1d", density: 0.05, opacity: 0 },
    );
  }
  const net: ITennisNet = buildTennisNet(
    x,
    centre,
    post,
    TENNIS_NET_CORD,
    TENNIS_NET_STRAP,
  );
  const origin: ReturnType<typeof AutoMovieEngineVector3.create> =
    AutoMovieEngineVector3.create(0, 0, 0);
  builder.visualMesh("net-twine", net.twine, origin, { color: "#1d1d1d" });
  builder.visualMesh("net-tape", net.tape, origin, { color: "#f7f7f7" });
  builder.affordance({
    id: "top",
    kind: "ledge",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieEngineVector3.create(0, centre, 0),
      AutoMovieEngineVector3.create(0, 1, 0),
      AutoMovieEngineVector3.create(1, 0, 0),
    ),
    extent: null,
    length: TENNIS_NET_STRAP,
  });
  postsGoalBuild(builder, x, tall, bar);
}
