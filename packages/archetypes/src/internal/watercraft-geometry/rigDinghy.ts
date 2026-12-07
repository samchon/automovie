import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { UP } from "../world-axes/UP";
import { DINGHY_FLOOR } from "./DINGHY_FLOOR";
import { DINGHY_MAIN_AREA } from "./DINGHY_MAIN_AREA";
import { DINGHY_SPARS } from "./DINGHY_SPARS";
import type { DinghyBuilder } from "./DinghyBuilder";

/**
 * Main sail, boom and sheet, sharing the mast pivot and a posed hand end.
 */
export function rigDinghy(builder: DinghyBuilder, length: number): void {
  const tack: IAutoMovieVector3 = AutoMovieEngineVector3.create(
    0,
    1.18,
    length * 0.25,
  );
  const boomLength: number = length * 0.64;
  const clew: IAutoMovieVector3 = { ...tack, z: tack.z - boomLength };
  const head: IAutoMovieVector3 = {
    ...tack,
    y: tack.y + (2 * DINGHY_MAIN_AREA) / boomLength,
  };
  const band: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(clew, head)(
    0.29,
  );
  const luff: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(tack, head)(
    0.29,
  );
  builder.rod(
    "mast",
    0.045,
    AutoMovieEngineVector3.create(0, DINGHY_FLOOR, tack.z),
    { ...head, y: head.y + 0.08 },
    { color: DINGHY_SPARS },
  );
  builder.rod("boom-beam", 0.036, tack, clew, { color: DINGHY_SPARS });
  for (const [id, face, color] of [
    ["sail-lower", [tack, clew, band, luff], "#f8f5ec"],
    ["sail-upper", [luff, band, head], "#cc3d44"],
  ] as const)
    builder.convex(
      id,
      face.flatMap((point) => [
        AutoMovieEngineVector3.create(-0.006, point.y, point.z),
        AutoMovieEngineVector3.create(0.006, point.y, point.z),
      ]),
      undefined,
      { color },
    );
  builder.affordance({
    id: "boom",
    kind: "hinge",
    frame: AutoMovieArchetypeFrame.facing(
      tack,
      UP,
      AutoMovieEngineVector3.create(0, 0, -1),
    ),
    extent: null,
    reverse: 65,
    travel: 65,
    parts: ["boom-beam", "sail-lower", "sail-upper"],
  });
  builder.affordance({
    id: "clew",
    kind: "socket",
    frame: AutoMovieArchetypeFrame.upright(clew),
    extent: null,
    rides: "boom",
  });
  // Centre mainsheet: the sheet runs from the clew down to a floor block,
  // and its tail leads up from the block to the helm's forward hand.
  const block: IAutoMovieVector3 = AutoMovieEngineVector3.create(
    0,
    DINGHY_FLOOR + 0.11,
    -0.05,
  );
  const take: IAutoMovieVector3 = AutoMovieEngineVector3.create(0, 0.7, 0.45);
  builder.ball("sheet-block", 0.049, block, { color: DINGHY_SPARS });
  builder.affordance({
    id: "sheetBlock",
    kind: "socket",
    frame: AutoMovieArchetypeFrame.upright(block),
    extent: null,
  });
  // The tail leaves the block wherever the hand leads it: it swings and
  // lifts about the block.
  builder.affordance({
    id: "sheetSwing",
    kind: "wheel",
    frame: AutoMovieArchetypeFrame.facing(
      block,
      UP,
      AutoMovieEngineVector3.create(0, 0, 1),
    ),
    extent: null,
    travel: 180,
  });
  builder.affordance({
    id: "sheetLift",
    kind: "hinge",
    frame: AutoMovieArchetypeFrame.facing(
      block,
      AutoMovieEngineVector3.create(-1, 0, 0),
      AutoMovieEngineVector3.create(0, 0, 1),
    ),
    extent: null,
    reverse: 60,
    travel: 40,
    rides: "sheetSwing",
  });
  builder.affordance({
    id: "mainSheet",
    kind: "handle",
    symmetry: "round",
    frame: AutoMovieArchetypeFrame.facing(
      take,
      AutoMovieEngineVector3.create(0, 0, -1),
      AutoMovieEngineVector3.subtract(take, block),
    ),
    extent: null,
    grip: "power",
    aperture: 0.018,
    // A hand takes the rope tail anywhere along its free run.
    length: 0.6,
    rides: "sheetLift",
  });
  builder.span(
    "main-sheet-return",
    { type: "affordance", affordance: "clew" },
    { type: "affordance", affordance: "sheetBlock" },
    0.008,
    {
      color: "#d7be77",
    },
  );
  builder.span(
    "main-sheet-tail",
    { type: "affordance", affordance: "sheetBlock" },
    { type: "affordance", affordance: "mainSheet", overhang: 0.08 },
    0.008,
    {
      color: "#d7be77",
    },
  );
}
