import { AutoMovieCoreVector3 } from "@automovie/core";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IHumanBendChain } from "./IHumanBendChain";
import type { IHumanBendFixed as IFixed } from "./IHumanBendFixed";
import type { IHumanBendMoment as IMoment } from "./IHumanBendMoment";
import { prepareHumanBendChain } from "./prepareHumanBendChain";
import { prepareHumanBendTrunk } from "./prepareHumanBendTrunk";

/**
 * Turn an elbow point around the world shoulder-to-wrist line.
 *
 * Read the rotation in degrees. Keep the point if no usable axis exists or the
 * elbow lies on it.
 */
export function prepareHumanBendTurn(
  props: Omit<IFixed, "fallback">,
): (
  moment: IMoment,
) => (elbow: IAutoMovieVector3, degrees: number) => IAutoMovieVector3 {
  const trunked: ReturnType<typeof prepareHumanBendTrunk> =
    prepareHumanBendTrunk(props.body);
  const chained: ReturnType<typeof prepareHumanBendChain> =
    prepareHumanBendChain(props.body, props.side);
  return (moment: IMoment) => {
    const chain: IHumanBendChain | null = chained(
      moment.trunk ?? trunked(moment.posture),
    );
    if (chain === null)
      return (elbow: IAutoMovieVector3): IAutoMovieVector3 => elbow;
    const axis: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
      moment.point,
      chain.shoulder,
    );
    if (AutoMovieCoreVector3.length(axis) <= 1e-9)
      return (elbow: IAutoMovieVector3): IAutoMovieVector3 => elbow;
    // Rodrigues' rotation of the elbow's radial offset about the unit line
    // from the shoulder to the wrist; the foot of the perpendicular stays.
    const line: IAutoMovieVector3 = AutoMovieCoreVector3.normalize(axis);
    return (elbow: IAutoMovieVector3, degrees: number): IAutoMovieVector3 => {
      const foot: IAutoMovieVector3 = AutoMovieCoreVector3.add(
        chain.shoulder,
        AutoMovieCoreVector3.scale(
          line,
          AutoMovieCoreVector3.dot(
            AutoMovieCoreVector3.subtract(elbow, chain.shoulder),
            line,
          ),
        ),
      );
      const radial: IAutoMovieVector3 = AutoMovieCoreVector3.subtract(
        elbow,
        foot,
      );
      if (AutoMovieCoreVector3.length(radial) <= 1e-9) return elbow;
      const angle: number = (degrees * Math.PI) / 180;
      return AutoMovieCoreVector3.add(
        foot,
        AutoMovieCoreVector3.add(
          AutoMovieCoreVector3.scale(radial, Math.cos(angle)),
          AutoMovieCoreVector3.scale(
            AutoMovieCoreVector3.cross(line, radial),
            Math.sin(angle),
          ),
        ),
      );
    };
  };
}
