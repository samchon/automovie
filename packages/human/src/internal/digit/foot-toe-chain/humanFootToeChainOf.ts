import {
  AutoMovieGeometrySeamStation,
  AutoMovieGeometrySolidVector,
} from "@automovie/geometry";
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
import { humanFootToeSectionOf } from "../foot-toe-section/humanFootToeSectionOf";
import { humanFootToeStationsOf } from "../foot-toe-stations/humanFootToeStationsOf";
import { humanFootToeAxes } from "./humanFootToeAxes";

/** A toe's chain for a side. */
export function humanFootToeChainOf(
  t: IAutoMovieHumanFootToeSpan.IToe,
  name: string,
  sign: 1 | -1,
  axes: [AutoMovieVector3Tuple, AutoMovieVector3Tuple] = humanFootToeAxes(t),
): IAutoMovieLoftChain {
  const [up, side]: [AutoMovieVector3Tuple, AutoMovieVector3Tuple] = axes;
  function ringAt(s: number): AutoMovieVector3Tuple[] {
    const c: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.add(
      t.head,
      AutoMovieGeometrySolidVector.scale(t.tangent, s),
    );
    const size: [number, number, number] = t.size(s);

    return humanFootToeSectionOf(
      size[0],
      size[1],
      size[2],
      t.order,
    ).map(
      (q: AutoMovieVector2Tuple): AutoMovieVector3Tuple =>
        AutoMovieGeometrySolidVector.add(c, AutoMovieGeometrySolidVector.add(AutoMovieGeometrySolidVector.scale(side, q[0]), AutoMovieGeometrySolidVector.scale(up, q[1]))),
    );
  }
  const normal: AutoMovieVector3Tuple = AutoMovieGeometrySolidVector.scale(
    t.tangent,
    -1,
  );
  function frameAt(s: number): IAutoMovieLoftSectionFrame {
    return humanLimbFrame(
      AutoMovieGeometrySolidVector.add(
        t.head,
        AutoMovieGeometrySolidVector.scale(t.tangent, s),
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

  return AutoMovieGeometrySeamStation.continuous({
    name,
    basis: "spline",
    order: t.order,
    samples: t.order,
    rule: "polar",
    layers,
  });
}
