import { AutoMovieCoreVector3 } from "@automovie/core";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { SANITARY_CONSTRUCTION_CHINA } from "./SANITARY_CONSTRUCTION_CHINA";
import { SANITARY_CONSTRUCTION_CHROME } from "./SANITARY_CONSTRUCTION_CHROME";
import { SANITARY_CONSTRUCTION_MIXER } from "./SANITARY_CONSTRUCTION_MIXER";
import type { SanitaryConstructionBuilder } from "./SanitaryConstructionBuilder";
import type { SanitaryConstructionDrawn } from "./SanitaryConstructionDrawn";
import { TAP_SPOUT } from "./TAP_SPOUT";

/**
 * A pedestal washbasin: the basin block at its rim height, a pedestal under
 * its middle, and a single-lever mixer on the deck behind the opening, built
 * as `createTap` builds one.
 *
 * The mixer's lever turns about its body as a `knob`, `tap`, by the maker's
 * 50 degrees toward `+X` and, as its `reverse`, as far the other way, and
 * lifts about a level axis across it as a `hinge`, `lift`, by the maker's 39
 * degrees, the lever's part bound to the lift, which rides the turn, so a
 * turned lever turns with it and a lifted one lifts in its turned plane.
 *
 * @param builder The builder to fill.
 * @param d The drawn dimensions.
 */
export function washbasinSanitaryConstruction(builder: SanitaryConstructionBuilder, d: SanitaryConstructionDrawn): void {
  const rim: number = d.rim!;
  const width: number = d.width!;
  const depth: number = d.depth!;
  const basin: number = d.basinDepth!;
  builder.box(
    "basin",
    AutoMovieCoreVector3.create(width, basin, depth),
    AutoMovieCoreVector3.create(0, rim - basin / 2, depth / 2),
    { color: SANITARY_CONSTRUCTION_CHINA },
  );
  builder.rod(
    "pedestal",
    width / 6,
    AutoMovieCoreVector3.create(0, 0, depth / 2),
    AutoMovieCoreVector3.create(0, rim - basin, depth / 2),
    { color: SANITARY_CONSTRUCTION_CHINA },
  );

  // The mixer stands in the middle of the deck strip between the wall and the opening's back edge, its spout reaching out over the opening.
  const deck: number = (depth - d.bowlDepth!) / 4;
  const outlet: number = rim + d.tapOutlet!;
  const top: number = rim + d.tapHeight!;
  builder.rod(
    "tap-body",
    0.02,
    AutoMovieCoreVector3.create(0, rim, deck),
    AutoMovieCoreVector3.create(0, top, deck),
    {
      color: SANITARY_CONSTRUCTION_CHROME,
    },
  );
  builder.rod(
    "tap-spout",
    TAP_SPOUT / 2,
    AutoMovieCoreVector3.create(
      0,
      outlet + TAP_SPOUT / 2,
      deck,
    ),
    AutoMovieCoreVector3.create(
      0,
      outlet + TAP_SPOUT / 2,
      deck + d.tapReach!,
    ),
    { color: SANITARY_CONSTRUCTION_CHROME },
  );
  builder.box(
    "tap-lever",
    AutoMovieCoreVector3.create(0.015, 0.012, 0.09),
    AutoMovieCoreVector3.create(0, top + 0.006, deck),
    {
      color: "#b9bcc0",
    },
  );
  builder.affordance({
    id: "rim",
    kind: "ledge",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieCoreVector3.create(0, rim, depth),
      AutoMovieCoreVector3.create(0, 1, 0),
      AutoMovieCoreVector3.create(1, 0, 0),
    ),
    extent: null,
    length: width,
  });
  builder.affordance({
    id: "bowl",
    kind: "surface",
    frame: AutoMovieArchetypeFrame.upright(
      AutoMovieCoreVector3.create(0, rim, depth / 2),
    ),
    extent: null,
    width: d.bowlWidth!,
    depth: d.bowlDepth!,
  });
  builder.affordance({
    id: "tap",
    kind: "knob",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieCoreVector3.create(0, top, deck),
      AutoMovieCoreVector3.create(0, 1, 0),
      AutoMovieCoreVector3.create(1, 0, 0),
    ),
    extent: null,
    grip: "precision",
    travel: SANITARY_CONSTRUCTION_MIXER.turn,
    reverse: SANITARY_CONSTRUCTION_MIXER.turn,
  });
  builder.affordance({
    id: "lift",
    kind: "hinge",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieCoreVector3.create(0, top, deck),
      AutoMovieCoreVector3.create(-1, 0, 0),
      AutoMovieCoreVector3.create(0, 0, 1),
    ),
    extent: null,
    travel: SANITARY_CONSTRUCTION_MIXER.lift,
    parts: ["tap-lever"],
    rides: "tap",
  });
  builder.affordance({
    id: "spout",
    kind: "socket",
    frame: AutoMovieArchetypeFrame.facing(
      AutoMovieCoreVector3.create(0, outlet, deck + d.tapReach!),
      AutoMovieCoreVector3.create(0, -1, 0),
      AutoMovieCoreVector3.create(1, 0, 0),
    ),
    extent: null,
  });
}
