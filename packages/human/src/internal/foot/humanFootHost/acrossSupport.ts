import { AutoMovieEngineViewOutline, AutoMovieEngineViewOutlineRead } from "@automovie/engine";
import type { IAutoMovieHumanFootFrame, IAutoMovieHumanFootHost, IAutoMovieViewOutline, IAutoMovieViewPart } from "@automovie/interface";
import { AutoMovieHumanReferenceOutlines } from "../../../generation/AutoMovieHumanReferenceOutlines";

export function acrossSupport(
  d: IAutoMovieHumanFootFrame.IDimensions,
  plan: IAutoMovieHumanFootHost.IPlan,
): IAutoMovieHumanFootHost.ITransverse {
  function supportOf(column: string): number {
    const knots: IAutoMovieViewPart.IKnot[] = [
      { site: "bottom pole", station: 0, value: 0 },
      ...plan.named.map(
        ([site, share]: [string, number]): IAutoMovieViewPart.IKnot => ({
          site,
          station: share * d.length,
          value: AutoMovieHumanReferenceOutlines.at(
            AutoMovieHumanReferenceOutlines.FOOT,
            column,
            share,
          ),
        }),
      ),
      { site: "top pole", station: plan.end * d.length, value: 0 },
    ];
    const sourceResult: IAutoMovieViewOutline.IResult =
      AutoMovieEngineViewOutline.create(
        { knots },
        { bottom: 0, top: plan.end * d.length },
      );
    if (!sourceResult.success)
      throw new Error(
        `The foot's ${column} source failed: ${sourceResult.detail}`,
      );
    const source: IAutoMovieViewOutline.IOutline = sourceResult.value;
    const from: number = plan.fifth * d.length;
    const to: number = plan.first * d.length;
    const stations: number[] = [
      from,
      to,
      ...AutoMovieEngineViewOutline.criticalStations(source).filter(
        (station: number): boolean => station > from && station < to,
      ),
    ];
    return Math.max(
      ...stations.map((station: number): number => {
        const valueResult = AutoMovieEngineViewOutlineRead.value(source, station);
        if (!valueResult.success)
          throw new Error(
            `The foot's ${column} source support failed: ${valueResult.reason}`,
          );
        return valueResult.value;
      }),
    );
  }
  const lateral: number = supportOf("lateral");
  const medial: number = supportOf("medial");
  const support: number = lateral + medial;
  if (support <= 0)
    throw new Error(
      "The foot's metatarsal source supports must span positive breadth",
    );
  return { lateral, medial };
}
