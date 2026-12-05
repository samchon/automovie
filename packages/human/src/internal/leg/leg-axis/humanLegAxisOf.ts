import { AutoMovieEngineEnvelope, AutoMovieEngineSolidVector, AutoMovieEngineVector3 } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieHumanLegAxis } from "@automovie/interface";
import { HUMAN_LEG_AXIS_PAD } from "./HUMAN_LEG_AXIS_PAD";
import { humanLegAxisInterpolated } from "./humanLegAxisInterpolated";
import { humanLegVectorRotate } from "../leg-vector/humanLegVectorRotate";


/**
 * The frames: vertical at the ankle ring, square to the shank, turned to the
 * thigh across the knee, and vertical again at the crotch ring.
 *
 * @param bones The side's joints, canonical.
 * @param s0 Station of the ankle ring.
 * @param s1 Station of the crotch ring.
 * @param knee Half of the knee's turn.
 * @param ankle Reach of the turn off the ankle ring.
 * @param crotch Reach of the turn onto the crotch ring.
 */
export function humanLegAxisOf(
  bones: IAutoMovieHumanLegAxis.IJoints,
  s0: number,
  s1: number,
  knee: number,
  ankle: number,
  crotch: number,
): IAutoMovieHumanLegAxis.IFrames {
  const Y: AutoMovieVector3Tuple = [0, 1, 0];
  const shank: AutoMovieVector3Tuple = AutoMovieEngineVector3.normalizeTuple(
    AutoMovieEngineSolidVector.sub(bones.knee, bones.ankle),
  );
  const thigh: AutoMovieVector3Tuple = AutoMovieEngineVector3.normalizeTuple(
    AutoMovieEngineSolidVector.sub(bones.hip, bones.knee),
  );
  function turn(
    a: AutoMovieVector3Tuple,
    b: AutoMovieVector3Tuple,
    from: number,
    span: number,
  ): IAutoMovieHumanLegAxis.ITurn {
    const axis: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.cross(
      a,
      b,
    );
    const sine: number = AutoMovieEngineSolidVector.norm(axis);
    return {
      from,
      span,
      axis:
        sine > 1e-12
          ? AutoMovieEngineSolidVector.scale(axis, 1 / sine)
          : [1, 0, 0],
      angle: Math.atan2(sine, AutoMovieEngineSolidVector.dot(a, b)),
    };
  }
  const turns: IAutoMovieHumanLegAxis.ITurn[] = [
    turn(Y, shank, s0, ankle),
    turn(shank, thigh, bones.knee[1] - knee, 2 * knee),
    turn(thigh, Y, s1 - crotch, crotch),
  ];
  const smoother: (ratio: number) => number =
    AutoMovieEngineEnvelope.prepareSmoother();
  function carry(s: number, vector: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
    let out: AutoMovieVector3Tuple = vector;
    for (const t of turns)
      out = humanLegVectorRotate(
        out,
        t.axis,
        t.angle * smoother((s - t.from) / t.span),
      );
    return out;
  }

  // The three turns leave a twist about the vertical, which runs out evenly.
  const end: AutoMovieVector3Tuple = carry(s1, [1, 0, 0]);
  const twist: number = Math.atan2(-end[2], end[0]);
  const span: number = s1 - s0;
  function rotate(
    s: number,
    vector: AutoMovieVector3Tuple,
    twisted: boolean = true,
  ): AutoMovieVector3Tuple {
    return carry(
      s,
      twisted
        ? humanLegVectorRotate(
            vector,
            Y,
            -twist * smoother((s - s0) / span),
          )
        : vector,
    );
  }

  // The origin runs along the section normal, through the knee: integrate
  // the normal's slope (Simpson over a millimetre) from below the ankle ring.
  function n(s: number): AutoMovieVector3Tuple {
    const d: AutoMovieVector3Tuple = carry(s, Y);
    return AutoMovieEngineSolidVector.scale(d, 1 / d[1]);
  }
  const count: number = Math.ceil(s1 - s0 + 2 * HUMAN_LEG_AXIS_PAD);
  const origins: AutoMovieVector3Tuple[] = [[0, s0 - HUMAN_LEG_AXIS_PAD, 0]];
  for (let i: number = 0; i < count; i++) {
    const a: number = s0 - HUMAN_LEG_AXIS_PAD + i;
    const p: AutoMovieVector3Tuple = origins[i]!;
    const q: AutoMovieVector3Tuple = AutoMovieEngineSolidVector.add(
      p,
      AutoMovieEngineSolidVector.scale(
        AutoMovieEngineSolidVector.add(
          AutoMovieEngineSolidVector.add(
            n(a),
            AutoMovieEngineSolidVector.scale(n(a + 0.5), 4),
          ),
          n(a + 1),
        ),
        1 / 6,
      ),
    );
    origins.push([q[0], a + 1, q[2]]);
  }
  const anchor: AutoMovieVector3Tuple = humanLegAxisInterpolated(
    origins,
    n,
    s0 - HUMAN_LEG_AXIS_PAD,
    bones.knee[1],
  );
  return {
    s0,
    s1,
    turns,
    twist,
    knee: bones.knee,
    origins: origins.map(
      (p: AutoMovieVector3Tuple): AutoMovieVector3Tuple => [
        p[0] - anchor[0] + bones.knee[0],
        p[1],
        p[2] - anchor[2] + bones.knee[2],
      ],
    ),
    rotate,
  };
}
