import { AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieArchetypeFrame } from "../../core/AutoMovieArchetypeFrame";
import { UP } from "../world-axes/UP";
import { DINGHY_EXTENSION } from "./DINGHY_EXTENSION";
import { DINGHY_SPARS } from "./DINGHY_SPARS";
import type { DinghyBuilder } from "./DinghyBuilder";

/**
 * The stern pivot carries the below-water blade and the tiller. At the tiller's
 * end a universal joint carries the extension: it swings about the end's
 * vertical (`extensionSwing`) and lifts about its horizontal (`extensionLift`),
 * so the helm's hand carries the extension's grip where it holds it, as a real
 * hinged tiller extension does.
 *
 * @param builder The dinghy's builder, which receives the rudder, tiller and
 *   extension parts and their affordances.
 * @param length The hull's overall length, metres, whose stern holds the
 *   rudder's pivot.
 */
export function helmDinghy(builder: DinghyBuilder, length: number): void {
  const pivot: IAutoMovieVector3 = AutoMovieEngineVector3.create(
    0,
    0.32,
    -length / 2,
  );
  const end: IAutoMovieVector3 = AutoMovieEngineVector3.create(0, 0.42, -0.95);
  const tip: IAutoMovieVector3 = AutoMovieEngineVector3.create(
    0,
    end.y,
    end.z + DINGHY_EXTENSION,
  );
  const grip: IAutoMovieVector3 = AutoMovieEngineVector3.prepareLerp(end, tip)(
    0.6,
  );
  builder.box(
    "rudder-blade",
    AutoMovieEngineVector3.create(0.049, 0.72, 0.29),
    AutoMovieEngineVector3.create(0, -0.21, pivot.z - 0.08),
    {
      color: DINGHY_SPARS,
    },
  );
  builder.rod("tiller", 0.021, pivot, end, { color: DINGHY_SPARS });
  builder.rod("tiller-extension", 0.017, end, tip, { color: "#30353b" });
  builder.affordance({
    id: "rudder",
    kind: "hinge",
    frame: AutoMovieArchetypeFrame.facing(
      pivot,
      UP,
      AutoMovieEngineVector3.create(0, 0, 1),
    ),
    extent: null,
    reverse: 40,
    travel: 40,
    parts: ["rudder-blade", "tiller"],
  });
  builder.affordance({
    id: "tillerEnd",
    kind: "socket",
    frame: AutoMovieArchetypeFrame.upright(end),
    extent: null,
    rides: "rudder",
  });
  builder.affordance({
    id: "extensionSwing",
    kind: "wheel",
    frame: AutoMovieArchetypeFrame.facing(
      end,
      UP,
      AutoMovieEngineVector3.create(0, 0, 1),
    ),
    extent: null,
    travel: 120,
    rides: "rudder",
  });
  builder.affordance({
    id: "extensionLift",
    kind: "hinge",
    frame: AutoMovieArchetypeFrame.facing(
      end,
      AutoMovieEngineVector3.create(-1, 0, 0),
      AutoMovieEngineVector3.create(0, 0, 1),
    ),
    extent: null,
    reverse: 20,
    travel: 90,
    parts: ["tiller-extension"],
    rides: "extensionSwing",
  });
  builder.affordance({
    id: "tiller",
    kind: "handle",
    symmetry: "round",
    frame: AutoMovieArchetypeFrame.facing(
      grip,
      UP,
      AutoMovieEngineVector3.create(0, 0, 1),
    ),
    extent: null,
    grip: "power",
    aperture: 0.025,
    length: 0.5,
    rides: "extensionLift",
  });
}
