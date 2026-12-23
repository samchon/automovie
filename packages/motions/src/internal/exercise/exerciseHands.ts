import type {
  AutoMovieHumanSide,
  AutoMovieHumanoidRegion,
  IAutoMovieMotionFrameTarget,
} from "@automovie/interface";

import { AutoMovieMotionHumanSide } from "../../primitives/human/body/AutoMovieMotionHumanSide";
import { handPlace } from "../gesture/handPlace";
import type { IHandPlace } from "../gesture/IHandPlace";
import { laidPlace } from "../gesture/laidPlace";
import { sided } from "../social-act/sided";
import type { IExerciseMove } from "./IExerciseMove";

/** Both hands at mirrored places, such as on one bar. */
function pair(
  surface: IExerciseMove.IHand["surface"],
  place: (side: AutoMovieHumanSide) => IHandPlace,
): IExerciseMove.Places {
  const hand = (side: AutoMovieHumanSide): IExerciseMove.IHand =>
    ({ surface, at: handPlace(side, place(side), surface) });
  return () => ({ left: hand("left"), right: hand("right") });
}

/** Hands round a bar that lies on the shoulders behind the neck. */
export const ON_YOKE: IExerciseMove.Places = pair("grip", () => ({
  from: { region: "yoke" }, out: 1.35,
  fingers: { x: 0, y: 1, z: 0 }, palm: { x: 0, y: 0, z: 1 },
}));

/** Hands under a bar that lies across the front of the shoulders, the elbows ahead. */
export const ON_COLLAR: IExerciseMove.Places = pair("grip", () => ({
  from: { side: "shoulder" }, out: 0.1, up: 0.15, ahead: 0.35,
  fingers: { x: 0, y: 0.3, z: -1 }, palm: { x: 0, y: 1, z: 0.3 },
}));

/** Both hands round one weight held upright before the breastbone. */
export const AT_CHEST: IExerciseMove.Places = pair("grip", () => ({
  from: { region: "sternum" }, out: 0.3, up: 0.1, ahead: 0.5,
  fingers: { x: -0.3, y: 1, z: 0.3 }, palm: { x: -1, y: 0, z: 0 },
}));

/** One place for the working fist and one for the fist drawn back to the hip. */
function fists(
  working: (side: AutoMovieHumanSide) => IHandPlace,
  other: IHandPlace,
): IExerciseMove.Places {
  return (side) => {
    const opposite: AutoMovieHumanSide = AutoMovieMotionHumanSide.other(side);
    return {
      [side]: { surface: "fist", at: handPlace(side, working(side), "fist") },
      [opposite]: { surface: "fist", at: handPlace(opposite, other, "fist") },
    };
  };
}

function region(name: AutoMovieHumanoidRegion): IHandPlace["from"] {
  return { region: name };
}

/** A fist drawn back beside the hip, the palm up. */
const DRAWN: IHandPlace = {
  from: { side: "hip" }, out: 0.15, up: 0.35,
  fingers: { x: 0, y: 0, z: 1 }, palm: { x: 0, y: 1, z: 0 },
};

/** The low block's gather: the working fist at the other shoulder, the other arm low ahead. */
export const LOW_BLOCK_GATHERED: IExerciseMove.Places = fists((side) => ({
  from: region(sided("shoulder", AutoMovieMotionHumanSide.other(side))), ahead: 0.35, up: 0.15,
  fingers: { x: -0.4, y: 0.9, z: 0 }, palm: { x: 0, y: 0.2, z: -1 },
}), {
  from: { side: "hip" }, out: -0.6, ahead: 1.1, up: 0.1,
  fingers: { x: 0, y: -0.6, z: 0.8 }, palm: { x: 0, y: -0.8, z: -0.6 },
});

/** The low block: the forearm swept down over the front thigh, the other fist at the hip. */
export const LOW_BLOCK: IExerciseMove.Places = fists(() => ({
  from: { side: "hip" }, out: 0.1, ahead: 1.1, up: -0.1,
  fingers: { x: 0, y: -0.7, z: 0.7 }, palm: { x: 0, y: -0.7, z: -0.7 },
}), DRAWN);

/** The rising block's gather: the working fist at the hip, the other arm up ahead. */
export const RISING_BLOCK_GATHERED: IExerciseMove.Places = fists(() => DRAWN, {
  from: region("forehead"), out: -0.2, ahead: 0.7, up: 0.2,
  fingers: { x: -0.6, y: 0.8, z: 0 }, palm: { x: 0, y: 0, z: 1 },
});

/** The rising block: the forearm slants over and ahead of the forehead, the palm outward. */
export const RISING_BLOCK: IExerciseMove.Places = fists(() => ({
  from: region("forehead"), out: -0.35, ahead: 0.55, up: 0.45,
  fingers: { x: -0.8, y: 0.6, z: 0 }, palm: { x: 0, y: 0, z: 1 },
}), DRAWN);

/**
 * A couple's closed hold with no partner in it: the working hand lies round a back an
 * arm's length ahead, the other is offered out at the height of the shoulder.
 */
export const CLOSED_HOLD: IExerciseMove.Places = (side) => {
  const offered: AutoMovieHumanSide = AutoMovieMotionHumanSide.other(side);
  return {
    [side]: { surface: "palm", at: handPlace(side, {
      from: region("sternum"), out: 0.3, up: 0.1, ahead: 1.2,
      fingers: { x: -1, y: 0, z: 0 }, palm: { x: 0, y: 0, z: -1 },
    }) },
    [offered]: { surface: "palm", at: handPlace(offered, {
      from: { side: "shoulder" }, out: 1.1, up: 0.1, ahead: 1,
      fingers: { x: 0.5, y: 0.7, z: 0.3 }, palm: { x: -0.6, y: 0, z: 0.8 },
    }) },
  };
};

/** The working palm lies down the back behind the neck; the other hand draws its elbow in. */
export const BEHIND_NECK: IExerciseMove.Places = (side) => {
  const other: AutoMovieHumanSide = AutoMovieMotionHumanSide.other(side);
  const elbow: IAutoMovieMotionFrameTarget = laidPlace(other, {
    region: sided("elbow", side), link: "chest",
    normal: { x: 0, y: 1, z: 0 }, fingers: { x: -1, y: 0, z: 0 },
  });
  return {
    [side]: { surface: "palm", touch: true, at: laidPlace(side, {
      region: "upperBack", link: "chest",
      normal: { x: 0, y: 0, z: -1 }, fingers: { x: 0, y: -1, z: 0 },
    }) },
    [other]: { surface: "palm", touch: true, at: elbow },
  };
};
