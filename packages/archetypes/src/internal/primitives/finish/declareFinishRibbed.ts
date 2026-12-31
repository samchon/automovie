import { AutoMovieArchetypeMeasure } from "../../../primitives/assembly/AutoMovieArchetypeMeasure";
import type { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";

/** A form with equal ribs or flutes round an axis. */
export function declareFinishRibbed(input: AutoMovieArchetypeFinish.IRibbed): AutoMovieArchetypeFinish.Drawing {
  const { count, pitch, stations } = input;
  const axis = input.axis ?? "y";
  return {
    type: "finish",
    bodies: [{
      form: {
        type: "drawn",
        axis,
        ...(axis === "y" && { bored: true as const }),
        stations: stations.map(([at, body, raised]) => ({
          at,
          section: {
            type: "ribs" as const,
            count,
            pitch: pitch.map(([turn, rib]) => [
              turn,
              AutoMovieArchetypeMeasure.sum([
                body,
                AutoMovieArchetypeMeasure.product([rib, AutoMovieArchetypeMeasure.difference(raised, body)] as const),
              ] as const),
            ] as const),
          },
        })),
      },
    }],
  };
}
