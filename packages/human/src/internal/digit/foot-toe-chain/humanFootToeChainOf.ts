import {
  AutoMovieCoreSeamStation,
  AutoMovieCoreSolidVector,
} from "@automovie/core";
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
    AutoMovieCoreSolidVector.sub(
      t.lateral,
      AutoMovieCoreSolidVector.scale(
        t.tangent,
        AutoMovieCoreSolidVector.dot(t.lateral, t.tangent),
      ),
    ),
  );
  const dorsal: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.cross(
    t.tangent,
    lateral,
  );
  const up: AutoMovieVector3Tuple = dorsal[1] >= 0
    ? dorsal
    : AutoMovieCoreSolidVector.scale(dorsal, -1);
  const across: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.cross(
    up,
    t.tangent,
  );
  const side: AutoMovieVector3Tuple =
    AutoMovieCoreSolidVector.dot(across, lateral) >= 0
      ? across
      : AutoMovieCoreSolidVector.scale(across, -1);
  function ringAt(s: number): AutoMovieVector3Tuple[] {
    const c: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.add(
      t.head,
      AutoMovieCoreSolidVector.scale(t.tangent, s),
    );
    const size: [number, number, number] = t.size(s);

    return humanFootToeSectionOf(
      size[0],
      size[1],
      size[2],
      t.order,
    ).map(
      (q: AutoMovieVector2Tuple): AutoMovieVector3Tuple =>
        AutoMovieCoreSolidVector.add(c, AutoMovieCoreSolidVector.add(AutoMovieCoreSolidVector.scale(side, q[0]), AutoMovieCoreSolidVector.scale(up, q[1]))),
    );
  }
  const normal: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.scale(
    t.tangent,
    -1,
  );
  function frameAt(s: number): IAutoMovieLoftSectionFrame {
    return humanLimbFrame(
      AutoMovieCoreSolidVector.add(
        t.head,
        AutoMovieCoreSolidVector.scale(t.tangent, s),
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
  // The truncation error of a centred difference is quadratic in its
  // step and its roundoff grows inversely. Balance them in local length
  // units and stay within the sampled domain even on compact shafts.
  // The closest binary power to the cube root of double epsilon is 2^-17.
  const step: number = (t.cap - t.first) / 131072;
  const layers: IAutoMovieLoftChain.ILayer[] = kept.reverse().map(
    (s: number): IAutoMovieLoftChain.ILayer => {
      const hi: number = Math.min(t.cap, s + step);
      const lo: number = Math.max(t.first, s - step);
      if (!(hi > lo))
        throw new Error("Toe differential step is not representable");
      const here: IAutoMovieHumanLimbFrame.ISample = sample(s, t.cap - s);
      const before: IAutoMovieHumanLimbFrame.ISample =
        hi === s ? here : sample(hi, t.cap - hi);
      const after: IAutoMovieHumanLimbFrame.ISample =
        lo === s ? here : sample(lo, t.cap - lo);
      return humanLimbFrameLayer(here, before, after, t.order);
    },
  );

  return AutoMovieCoreSeamStation.continuous({
    name,
    basis: "spline",
    order: t.order,
    samples: t.order,
    rule: "polar",
    layers,
  });
}
