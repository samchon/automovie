import type { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";

/** A plate of any outline, cut to edges lying at the stated stations. */
export function declareFinishPlate(input: AutoMovieArchetypeFinish.IPlate): AutoMovieArchetypeFinish.Drawing {
  const { axis, outline, holes, stations } = input;
  return {
    type: "finish",
    bodies: [{
      form: {
        type: "drawn",
        axis,
        stations: stations.map(([at, u, v], index) => ({
          at,
          ...(index === 0 && {
            section: "type" in outline ? outline : { type: "polygon" as const, points: outline },
          }),
          scale: [u, v ?? u] as const,
        })),
        ...(holes === undefined ? {} : {
          hollows: holes.map((hole) => ({
            section: "type" in hole ? hole : { type: "polygon" as const, points: hole },
          })),
        }),
      },
    }],
  };
}
