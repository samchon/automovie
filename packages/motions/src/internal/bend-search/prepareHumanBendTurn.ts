import { AutoMovieEngineVector3 } from "@automovie/engine";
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
    const axis: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      moment.point,
      chain.shoulder,
    );
    if (AutoMovieEngineVector3.length(axis) <= 1e-9)
      return (elbow: IAutoMovieVector3): IAutoMovieVector3 => elbow;
    // Rodrigues' rotation of the elbow's radial offset about the unit line
    // from the shoulder to the wrist; the foot of the perpendicular stays.
    const line: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(axis);
    return (elbow: IAutoMovieVector3, degrees: number): IAutoMovieVector3 => {
      const foot: IAutoMovieVector3 = AutoMovieEngineVector3.add(
        chain.shoulder,
        AutoMovieEngineVector3.scale(
          line,
          AutoMovieEngineVector3.dot(
            AutoMovieEngineVector3.subtract(elbow, chain.shoulder),
            line,
          ),
        ),
      );
      const radial: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
        elbow,
        foot,
      );
      if (AutoMovieEngineVector3.length(radial) <= 1e-9) return elbow;
      const angle: number = (degrees * Math.PI) / 180;
      return AutoMovieEngineVector3.add(
        foot,
        AutoMovieEngineVector3.add(
          AutoMovieEngineVector3.scale(radial, Math.cos(angle)),
          AutoMovieEngineVector3.scale(
            AutoMovieEngineVector3.cross(line, radial),
            Math.sin(angle),
          ),
        ),
      );
    };
  };
}
