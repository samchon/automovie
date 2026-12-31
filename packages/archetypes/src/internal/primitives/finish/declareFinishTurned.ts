import type { AutoMovieArchetypeFinish } from "../../../primitives/shapes/AutoMovieArchetypeFinish";

/** A solid turned about an axis, told from its lower end up. */
export function declareFinishTurned(input: AutoMovieArchetypeFinish.ITurned): AutoMovieArchetypeFinish.Drawing {
  const axis = input.axis ?? "y";
  const unit = axis === "x" ? "z" : axis === "y" ? "x" : "y";
  return {
    type: "finish",
    unit,
    bodies: [{
      form: {
        type: "turned",
        axis,
        meridian: input.meridian.map((point) => {
          if ("center" in point) return point;
          const [radius, height, rise] = point;
          return [radius, rise === undefined || rise === 0 ? height : [height, rise]] as const;
        }),
      },
    }],
  };
}
