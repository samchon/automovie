import { AutoMovieEngineEnvelope, AutoMovieEngineSolidVector, AutoMovieEngineVector3 } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieHumanLegAxis } from "@automovie/interface";
import { AutoMovieHumanLegVector } from "../../../generation/AutoMovieHumanLegVector";

import { interpolated } from "./interpolated";
import { PAD } from "./PAD";

export function of(
  bones: IAutoMovieHumanLegAxis.IJoints,
  s0: number,
  s1: number,
  knee: number,
  ankle: number,
  crotch: number,
): IAutoMovieHumanLegAxis.IFrames {
  const Y: AutoMovieVector3Tuple = [0, 1, 0];
  const shank: AutoMovieVector3Tuple = AutoMovieEngineVector3.normalizeTuple(
    AutoMovieHumanLegVector.sub(bones.knee, bones.ankle),
  );
  const thigh: AutoMovieVector3Tuple = AutoMovieEngineVector3.normalizeTuple(
    AutoMovieHumanLegVector.sub(bones.hip, bones.knee),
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
      angle: Math.atan2(sine, AutoMovieHumanLegVector.dot(a, b)),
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
      out = AutoMovieHumanLegVector.rotate(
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
        ? AutoMovieHumanLegVector.rotate(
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
  const count: number = Math.ceil(s1 - s0 + 2 * PAD);
  const origins: AutoMovieVector3Tuple[] = [[0, s0 - PAD, 0]];
  for (let i: number = 0; i < count; i++) {
    const a: number = s0 - PAD + i;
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
  const anchor: AutoMovieVector3Tuple = interpolated(
    origins,
    n,
    s0 - PAD,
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
