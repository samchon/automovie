import { AutoMovieEngineEnvelope } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieHumanLegCrotchFillet, IAutoMovieHumanLegCrotchRoot, IAutoMovieHumanLimbRootStrip } from "@automovie/interface";
import { AutoMovieHumanEventJoinRing } from "../../../generation/AutoMovieHumanEventJoinRing";

export function start(
  root: IAutoMovieHumanLegCrotchRoot.IRoot,
): IAutoMovieHumanLimbRootStrip.IJet[] {
  const loop: IAutoMovieHumanLegCrotchFillet.ILoop = root.ring;

  const smoother = AutoMovieEngineEnvelope.prepareSmoother();
  return loop.points.map(
    (
      p: AutoMovieVector3Tuple,
      m: number,
    ): IAutoMovieHumanLimbRootStrip.IJet => {
      const w: number = smoother(
        loop.edges[m]! / AutoMovieHumanEventJoinRing.TAPER,
      );
      const r: AutoMovieVector3Tuple = loop.rates[m]!;
      const e: AutoMovieVector3Tuple = loop.seconds[m]!;

      return {
        point: p,
        first: [-w * r[0], -1 - w * (r[1] - 1), -w * r[2]],
        second: [w * e[0], w * e[1], w * e[2]],
      };
    },
  );
}
