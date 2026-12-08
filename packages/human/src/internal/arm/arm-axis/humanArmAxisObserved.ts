import {
  AutoMovieEngineNaturalSpline,
  AutoMovieEngineViewParameter,
} from "@automovie/engine";
import type {
  AutoMovieScalarJet2,
  AutoMovieVector3Jet2,
  AutoMovieVector3Tuple,
  IAutoMovieHumanArmAxis,
  IAutoMovieNaturalCubicSpline,
  IAutoMovieViewAxis,
} from "@automovie/interface";

import { humanArmJetCross } from "../arm-jet/humanArmJetCross";
import { humanArmJetFirst } from "../arm-jet/humanArmJetFirst";
import { humanArmJetSecond } from "../arm-jet/humanArmJetSecond";
import { humanArmJetUnit } from "../arm-jet/humanArmJetUnit";
import { humanArmJetValue } from "../arm-jet/humanArmJetValue";

/**
 * Keep the original section planes at their archived stations. Natural
 * splines continue their origins and directions between measurements; the
 * analytic jet differentiates the orthonormalized chart actually used.
 */
export function humanArmAxisObserved(
  planes: readonly IAutoMovieHumanArmAxis.IFixedChart[],
): IAutoMovieViewAxis.IAxis {
  const stations: number[] = planes.map(
    (plane: IAutoMovieHumanArmAxis.IFixedChart): number => plane.stationMm,
  );

  /**
   * Reflect the native chart once into capture-world millimetres.
   */
  function world([x, y, z]: AutoMovieVector3Tuple): AutoMovieVector3Tuple {
    return [x, y, -z];
  }

  /**
   * Preserve the observed station parameter when continuing one chart vector.
   */
  function vector(
    read: (p: IAutoMovieHumanArmAxis.IFixedChart) => AutoMovieVector3Tuple,
  ): (s: number) => AutoMovieVector3Jet2 {
    const components: AutoMovieVector3Tuple[] = planes.map(read);
    const splines: IAutoMovieNaturalCubicSpline[] = [0, 1, 2].map(
      (k: number): IAutoMovieNaturalCubicSpline =>
        AutoMovieEngineNaturalSpline.create(
          stations,
          components.map((p: AutoMovieVector3Tuple): number => p[k]!),
        ),
    );
    return (s: number): AutoMovieVector3Jet2 => [
      AutoMovieEngineNaturalSpline.read(splines[0]!, s),
      AutoMovieEngineNaturalSpline.read(splines[1]!, s),
      AutoMovieEngineNaturalSpline.read(splines[2]!, s),
    ];
  }
  const origin: (s: number) => AutoMovieVector3Jet2 = vector(
    (p: IAutoMovieHumanArmAxis.IFixedChart): AutoMovieVector3Tuple =>
      world(p.originMm),
  );
  const across: (s: number) => AutoMovieVector3Jet2 = vector(
    (p: IAutoMovieHumanArmAxis.IFixedChart): AutoMovieVector3Tuple =>
      world(p.u),
  );
  const up: (s: number) => AutoMovieVector3Jet2 = vector(
    (p: IAutoMovieHumanArmAxis.IFixedChart): AutoMovieVector3Tuple => {
      const [x, y, z]: AutoMovieVector3Tuple = world(p.v);
      return [-x, -y, -z];
    },
  );

  /**
   * Orthonormalize the continued frame and retain its analytic derivatives.
   */
  function frame(s: number): IObservedFrameResult {
    const u: AutoMovieVector3Jet2 = humanArmJetUnit(across(s));
    const normal: AutoMovieVector3Jet2 = humanArmJetUnit(
      humanArmJetCross(up(s), u),
    );
    return { origin: origin(s), u, v: humanArmJetCross(u, normal) };
  }
  return {
    at: (s: number): ReturnType<IAutoMovieViewAxis.IAxis["at"]> => {
      const f: ReturnType<typeof frame> = frame(s);
      return {
        origin: humanArmJetValue(f.origin),
        u: humanArmJetValue(f.u),
        v: humanArmJetValue(f.v),
      };
    },
    jet: (
      s: number,
      parameter?: Parameters<NonNullable<IAutoMovieViewAxis.IAxis["jet"]>>[1],
    ): ReturnType<NonNullable<IAutoMovieViewAxis.IAxis["jet"]>> => {
      const f: ReturnType<typeof frame> = frame(s);
      const inverse: [number, number] | null =
        parameter === undefined
          ? [1, 0]
          : AutoMovieEngineViewParameter.inverseJet(parameter, s);
      if (inverse === null) return null;
      const [sx, sxx]: [number, number] = inverse;

      /**
       * Apply the caller's parameter jet without changing the physical frame.
       */
      function derivatives(
        vector: AutoMovieVector3Jet2,
      ): AutoMovieVector3Jet2 {
        return vector.map(
          ([
            value,
            first,
            second,
          ]: AutoMovieScalarJet2): AutoMovieScalarJet2 => [
            value,
            first * sx,
            second * sx * sx + first * sxx,
          ],
        ) as AutoMovieVector3Jet2;
      }
      const origin: AutoMovieVector3Jet2 = derivatives(f.origin);
      const u: AutoMovieVector3Jet2 = derivatives(f.u);
      const v: AutoMovieVector3Jet2 = derivatives(f.v);
      return {
        value: {
          origin: humanArmJetValue(origin),
          u: humanArmJetValue(u),
          v: humanArmJetValue(v),
        },
        first: {
          origin: humanArmJetFirst(origin),
          u: humanArmJetFirst(u),
          v: humanArmJetFirst(v),
        },
        second: {
          origin: humanArmJetSecond(origin),
          u: humanArmJetSecond(u),
          v: humanArmJetSecond(v),
        },
      };
    },
  };
}

interface IObservedFrameResult {
  origin: AutoMovieVector3Jet2;
  u: AutoMovieVector3Jet2;
  v: AutoMovieVector3Jet2;
}
