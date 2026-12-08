import {
  AutoMovieEngineSeamStation,
  AutoMovieEngineSolidVector,
} from "@automovie/engine";
import type {
  AutoMovieVector2Tuple,
  AutoMovieVector3Tuple,
  IAutoMovieHumanFootToeSpan,
  IAutoMovieHumanLimbFrame,
  IAutoMovieLoftChain,
  IAutoMovieLoftSectionFrame,
} from "@automovie/interface";

import { humanFootReflectionSample } from "../../foot/foot-reflection/humanFootReflectionSample";
import { humanLimbFrame } from "../../kinematics/limb-frame/humanLimbFrame";
import { humanLimbFrameLayer } from "../../kinematics/limb-frame/humanLimbFrameLayer";
import { humanLimbFrameUnit } from "../../kinematics/limb-frame/humanLimbFrameUnit";
import { humanFootToeSectionOf } from "../foot-toe-section/humanFootToeSectionOf";
import { humanFootToeStationsOf } from "../foot-toe-stations/humanFootToeStationsOf";

/** A toe's chain for a side. */
export function humanFootToeChainOf(
  t: IAutoMovieHumanFootToeSpan.IToe,
  name: string,
  sign: 1 | -1,
): IAutoMovieLoftChain {
  // The section's axes: along the line, the foot's lateral made square to it,
  // up from the two, and across from up and the line.
  const lateral: AutoMovieVector3Tuple = humanLimbFrameUnit(
    AutoMovieEngineSolidVector.sub(
      t.lateral,
      AutoMovieEngineSolidVector.scale(
        t.tangent,
        AutoMovieEngineSolidVector.dot(t.lateral, t.tangent),
      ),
    ),
  );
  const dorsal: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.cross(
    t.tangent,
    lateral,
  );
  const up: AutoMovieVector3Tuple = dorsal[1] >= 0
    ? dorsal
    : AutoMovieEngineSolidVector.scale(dorsal, -1);
  const across: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.cross(
    up,
    t.tangent,
  );
  const side: AutoMovieVector3Tuple =
    AutoMovieEngineSolidVector.dot(across, lateral) >= 0
      ? across
      : AutoMovieEngineSolidVector.scale(across, -1);
  function ringAt(s: number): AutoMovieVector3Tuple[] {
    const c: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.add(
      t.head,
      AutoMovieEngineSolidVector.scale(t.tangent, s),
    );
    const size: [number, number, number] = t.size(s);

    return humanFootToeSectionOf(
      size[0],
      size[1],
      size[2],
      t.order,
    ).map(
      (q: AutoMovieVector2Tuple): AutoMovieVector3Tuple =>
        AutoMovieEngineSolidVector.add(c, AutoMovieEngineSolidVector.add(AutoMovieEngineSolidVector.scale(side, q[0]), AutoMovieEngineSolidVector.scale(up, q[1]))),
    );
  }
  const normal: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.scale(
    t.tangent,
    -1,
  );
  function frameAt(s: number): IAutoMovieLoftSectionFrame {
    return humanLimbFrame(
      AutoMovieEngineSolidVector.add(
        t.head,
        AutoMovieEngineSolidVector.scale(t.tangent, s),
      ),
      normal,
      up,
    );
  }
  function sample(
    s: number,
    station: number,
  ): IAutoMovieHumanLimbFrame.ISample {
    return humanFootReflectionSample(
      { station, frame: frameAt(s), ring: ringAt(s) },
      sign,
    );
  }

  // Layers from the tip up; each one's slopes by a central difference of
  // the section's own construction over a short step along the line.
  const kept: number[] = humanFootToeStationsOf(t, t.sections);
  const layers: IAutoMovieLoftChain.ILayer[] = [...kept]
    .reverse()
    .map((s: number): IAutoMovieLoftChain.ILayer => {
      const station: number = t.cap - s;
      const here: IAutoMovieHumanLimbFrame.ISample = sample(s, station);
      const before: IAutoMovieHumanLimbFrame.ISample =
        s + SLOPE_STEP <= t.cap
          ? sample(s + SLOPE_STEP, station - SLOPE_STEP)
          : here;
      const after: IAutoMovieHumanLimbFrame.ISample = sample(
        s - SLOPE_STEP,
        station + SLOPE_STEP,
      );

      return humanLimbFrameLayer(here, before, after, t.order);
    });

  return AutoMovieEngineSeamStation.continuous({
    name,
    basis: "spline",
    order: t.order,
    samples: t.order,
    rule: "polar",
    layers,
  });
}

/**
 * Length step of a toe's layers' slopes, mm.
 */
const SLOPE_STEP: number = 0.05;
