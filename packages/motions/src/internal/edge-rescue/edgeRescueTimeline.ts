import {
  AutoMovieEngineGravity,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IEdgeRescueScene } from "./IEdgeRescueScene";
import type { IEdgeRescueTimeline } from "./IEdgeRescueTimeline";

/** Read the grip trajectory at film seconds from release through the haul. */
export function edgeRescueTimeline(props: IEdgeRescueTimeline): IEdgeRescueScene {
  const { lip, reach, out, along, hold: release, holds, grip } = props;
  const fall: number = Math.sqrt(
    (2 * Math.max(0, lip.y - grip.y)) / AutoMovieEngineGravity.STANDARD,
  );
  const caught: number = release + fall;
  const haul: number = caught + ARREST;
  const kneel: number = haul + HAUL;
  const end: number = holds ? kneel + KNEEL : haul;
  const raised: IAutoMovieVector3 = AutoMovieEngineVector3.add(lip, {
    ...AutoMovieEngineVector3.scale(out, reach),
    y: LIFT,
  });
  const over: IAutoMovieVector3 = AutoMovieEngineVector3.add(lip, {
    ...AutoMovieEngineVector3.scale(out, -BACK),
    y: LIFT,
  });
  const rise: number = AutoMovieEngineVector3.distance(grip, raised);
  const retreat: number = AutoMovieEngineVector3.distance(raised, over);
  const span: number = rise + retreat;
  const climb: (u: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(grip, raised);
  const back: (u: number) => IAutoMovieVector3 =
    AutoMovieEngineVector3.prepareLerp(raised, over);
  function gripAt(t: number): IAutoMovieVector3 {
    if (t < haul) return grip;
    const u: number = Math.min(1, (t - haul) / HAUL);
    // Minimum jerk along the two stretches by length: up past the lip, then back.
    const s: number = (10 * u ** 3 - 15 * u ** 4 + 6 * u ** 5) * span;
    if (s < rise) return climb(s / rise);
    if (retreat === 0) return over;
    return back((s - rise) / retreat);
  }
  return {
    lip,
    reach,
    out,
    along,
    release,
    caught,
    haul,
    kneel,
    end,
    holds,
    grip,
    gripAt,
  };
}

/** Seconds for the grip to arrest the fall. */
const ARREST: number = 0.3;

/** Seconds to haul the grip above and back from the lip. */
const HAUL: number = 2;

/** Seconds to take a knee over the ledge. */
const KNEEL: number = 1.2;

/** Haul clearance above the lip in metres. */
const LIFT: number = 0.35;

/** Distance behind the lip at the end of the haul, in metres. */
const BACK: number = 0.5;
