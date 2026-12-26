import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelDrawing,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetypeDetail as Detail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";

/** Round the neck behind its flat fingerboard and turn the end fittings. */
export function carveInstrument<Id extends string, D extends string>(
  model: IAutoMovieModelDeclaration<Id, D>,
  detail?: Detail.TMode,
): IAutoMovieModelDeclaration<Id, D> {
  model.parts = model.parts.map((part) => ({ roughness: 0.8, ...part }));
  if (detail !== "high") return model;
  const drawings: IAutoMovieModelDeclaration.INode<IAutoMovieModelDrawing, D>[] = [];
  for (const { id, shape } of model.parts) {
    if (id === "neck" && shape.type === "loft") {
      // Both neck builders use the eight XZ corners of chamferedSection.
      const sections = shape.outer.map((row) => {
        const ring = row as readonly IAutoMovieModelDeclaration.IBind<IAutoMovieVector3, D>[];
        const right = ring[2]!.x;
        const left = ring[7]!.x;
        const face = ring[4]!.z;
        const back = ring[0]!.z;
        const middle = scaled(0.5, sum(face, back));
        const shoulder = sum(scaled(0.85, back), scaled(0.15, face));
        return Sketch.section<D>(ring[0]!.y, [
          { point: [right, face], corner: true },
          { point: [left, face], corner: true },
          { point: [left, middle] },
          { point: [scaled(0.7, left), shoulder] },
          { point: [0, back] },
          { point: [scaled(0.7, right), shoulder] },
          { point: [right, middle] },
        ]);
      });
      drawings.push({ part: id, form: Sketch.loft(sections) });
    }
    if (shape.type !== "tube" ||
      (id !== "scroll" && id !== "heelButton" && id !== "tailButton" && id !== "screw")) continue;
    const { outer, y } = shape.stations[1]!;
    const ring = (at: number, radius: number) => {
      const extent = scaled(radius, outer);
      const opposite = scaled(-1, extent);
      return Sketch.section<D>(scaled(at, y), [
        { point: [extent, 0] }, { point: [0, extent] },
        { point: [opposite, 0] }, { point: [0, opposite] },
      ]);
    };
    // Leave full-width collars on either side of the bow button's recessed grip.
    const form = id === "screw"
      ? Sketch.loft([ring(0, 0.8), ring(0.1, 1), ring(0.2, 1), ring(0.3, 0.82),
          ring(0.75, 0.82), ring(0.85, 1), ring(1, 1)])
      : id === "scroll"
        ? Sketch.loft([ring(0, 0.72), ring(0.25, 0.94), ring(0.5, 1), ring(0.75, 0.94), ring(1, 0.72)])
        : Sketch.loft([ring(0, 0.85), ring(0.45, 0.55), ring(0.85, 1), ring(1, 0.9)]);
    drawings.push({ part: id, form });
  }
  return Detail.apply(model, { detail, drawings });
}
