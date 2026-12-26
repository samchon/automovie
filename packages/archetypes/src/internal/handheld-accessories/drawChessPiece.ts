import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeDetail } from "../../models/core/AutoMovieArchetypeDetail";
import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import type { AutoMovieArchetypeChessPiece } from "../../models/props/equipment/AutoMovieArchetypeChessPiece";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { roundSection } from "../container-geometry/roundSection";
import { turnedForm } from "../detail-forms/turnedForm";
import { easedOutlines } from "../prop-detail/easedOutlines";

type Dimension = AutoMovieArchetypeChessPiece.Dimension;
type Drawings = AutoMovieArchetypeDetail.ISelection<Dimension>["drawings"];

/** The hollow of a stem: shares of the way up to its waist, and of what its flare still adds. */
const HOLLOW = [[0, 1], [0.12, 0.6], [0.3, 0.32], [0.55, 0.12], [1, 0]] as const;

/** The rolled rim of the collar: shares of its height, and of its radius. */
const COLLAR = [[0, 0.92], [0.25, 1], [0.75, 1], [1, 0.9]] as const;

/** A tower that leaves its collar straight and flares out under its merlons. */
const TOWER = turnedForm([[0.8, 0], [0.8, 0.5], [0.86, 0.62], [0.97, 0.7], [1, 0.76], [1, 1]]);

/** The stem and the head of a piece by the stations and outlines that its declaration states. */
export function drawChessPiece(
  parts: IAutoMovieModelDeclaration<string, Dimension>["parts"],
): Drawings {
  return [
    ...parts.flatMap(({ id, shape }): Drawings => {
      if (shape.type !== "tube") return [];
      if (id === "body") {
        const [flare, waist, neck, ring, top] = shape.stations;
        return [{ part: id, form: Sketch.revolve<Dimension>([
          ...HOLLOW.map(([up, share]) => ({
            x: sum(scaled<Dimension>(share, flare!.outer), scaled<Dimension>(1 - share, waist!.outer)),
            y: scaled<Dimension>(up, waist!.y),
          })),
          { x: neck!.outer, y: neck!.y },
          ...COLLAR.map(([up, share]) => ({
            x: scaled<Dimension>(share, top!.outer),
            y: sum(scaled<Dimension>(1 - up, ring!.y), scaled<Dimension>(up, top!.y)),
          })),
        ]) }];
      }
      if (id !== "head") return [];
      const { outer, y } = shape.stations.at(-1)!;
      const across = scaled<Dimension>(2, outer);
      return [{
        part: id,
        form: shape.stations.length > 2
          // A lathe leaves a head curved from one of its stations to the next.
          ? Sketch.loft<Dimension>(shape.stations.map((station) => roundSection<Dimension>(station.y, station.outer)))
          : TOWER<Dimension>({ size: { x: across, y, z: across }, middle: scaled(0.5, y) }),
      }];
    }),
    // A horse's head and a cross are carved round at both of their faces.
    ...easedOutlines<Dimension>(parts, /^head$/, [[0, 0.78], [0.08, 0.88], [0.22, 0.97], [0.35, 1], [0.65, 1], [0.78, 0.97], [0.92, 0.88], [1, 0.78]]),
    ...easedOutlines<Dimension>(parts, /^cross$/, [[0, 0.92], [0.2, 1], [0.8, 1], [1, 0.92]]),
  ];
}
